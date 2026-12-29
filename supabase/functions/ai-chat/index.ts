// Supabase Edge Function: ai-chat (Gemini + dữ liệu thật từ Supabase)
// Deploy bằng Supabase Dashboard → Edge Functions → Deploy a new function → Via Editor
// (tên function: ai-chat), hoặc CLI: npx supabase functions deploy ai-chat
//
// Secrets cần thiết trong Supabase Dashboard → Edge Functions → Secrets:
//   - GEMINI_API_KEY  (bắt buộc, lấy miễn phí tại https://aistudio.google.com/apikey)
//     (cũng chấp nhận tên GOOGLE_API_KEY nếu bạn đặt theo cách đó)
//   - GEMINI_MODEL    (tùy chọn, mặc định: gemini-3.8-flash)
// SUPABASE_URL và SUPABASE_ANON_KEY được Supabase tự động cung cấp.
//
// Nếu model chính đang quá tải (503) hoặc không khả dụng (404/429), function sẽ
// tự thử các model dự phòng bên dưới để chatbot vẫn trả lời được.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const MAX_MESSAGE_LENGTH = 1000;
const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash-lite';
const FALLBACK_GEMINI_MODELS = ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite', 'gemini-2.5-flash-lite'];
const GEMINI_TIMEOUT_MS = 25000;
const RETRYABLE_GEMINI_STATUSES = new Set([404, 429, 500, 502, 503, 504]);

interface ProductRow {
  name: string;
  category: string | null;
  price: number | null;
  old_price: number | null;
  description: string | null;
}

interface MeaningRow {
  type: string | null;
  name: string;
  meaning: string;
}

function jsonResponse(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json; charset=utf-8' },
  });
}

function formatPrice(value: number | null): string {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) return 'Liên hệ';
  return `${value.toLocaleString('vi-VN')}₫`;
}

function buildContext(products: ProductRow[], meanings: MeaningRow[]): string {
  const productLines = products.length > 0
    ? products.map((p) => {
      const category = p.category ? ` | Danh mục: ${p.category}` : '';
      const price = formatPrice(p.price);
      const oldPrice = typeof p.old_price === 'number' && p.old_price > (p.price ?? 0)
        ? ` (giá cũ: ${formatPrice(p.old_price)})`
        : '';
      const desc = p.description?.trim() ? ` | Mô tả: ${p.description.trim()}` : '';
      return `- ${p.name}${category} | Giá: ${price}${oldPrice}${desc}`;
    }).join('\n')
    : '(Hiện chưa có sản phẩm nào trong cửa hàng.)';

  const meaningLines = meanings.length > 0
    ? meanings.map((m) => `- ${m.name}${m.type ? ` (${m.type})` : ''}: ${m.meaning}`).join('\n')
    : '(Hiện chưa có dữ liệu ý nghĩa hoa.)';

  return `DANH SÁCH SẢN PHẨM HIỆN CÓ:\n${productLines}\n\nÝ NGHĨA CÁC LOÀI HOA:\n${meaningLines}`;
}

function extractGeminiReply(data: {
  candidates?: Array<{
    content?: {
      parts?: Array<{ text?: string; thought?: boolean }>;
    };
  }>;
}): string {
  const parts = data?.candidates?.[0]?.content?.parts ?? [];
  return parts
    .filter((part) => !part.thought && typeof part.text === 'string')
    .map((part) => part.text)
    .join('')
    .trim();
}

function extractGeminiError(errText: string): string {
  try {
    const parsed = JSON.parse(errText) as { error?: { message?: string } };
    const detail = parsed?.error?.message?.trim();
    if (detail) return detail.slice(0, 300);
  } catch {
    // Không phải JSON — trả về đoạn text thô bên dưới.
  }
  return errText.trim().slice(0, 300);
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Chỉ hỗ trợ phương thức POST.' }, 405);
  }

  let body: { message?: unknown };
  try {
    body = await req.json();
  } catch {
    return jsonResponse({ error: 'Dữ liệu gửi lên không phải JSON hợp lệ.' }, 400);
  }

  const message = typeof body?.message === 'string' ? body.message.trim() : '';
  if (!message) {
    return jsonResponse({ error: 'Vui lòng nhập câu hỏi.' }, 400);
  }
  if (message.length > MAX_MESSAGE_LENGTH) {
    return jsonResponse({ error: `Câu hỏi quá dài (tối đa ${MAX_MESSAGE_LENGTH} ký tự).` }, 400);
  }

  const geminiApiKey =
    (Deno.env.get('GEMINI_API_KEY') ?? Deno.env.get('GOOGLE_API_KEY') ?? '').trim();
  if (!geminiApiKey) {
    // Ghi tên các biến môi trường hiện có vào log của function để dễ đối chiếu
    // khi secret chưa được thêm đúng tên / đúng project.
    console.error(
      '[ai-chat] Missing GEMINI_API_KEY. Available env keys:',
      Object.keys(Deno.env.toObject()).join(', '),
    );
    return jsonResponse(
      {
        error:
          'Chưa cấu hình secret GEMINI_API_KEY trên Supabase. ' +
          'Hãy thêm secret tên GEMINI_API_KEY (hoặc GOOGLE_API_KEY) trong ' +
          'Edge Functions → Secrets của đúng project rồi thử lại.',
      },
      500,
    );
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')?.trim() ?? '';
  const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')?.trim() ?? '';
  if (!supabaseUrl || !supabaseAnonKey) {
    return jsonResponse({ error: 'Thiếu cấu hình SUPABASE_URL hoặc SUPABASE_ANON_KEY.' }, 500);
  }

  const supabase = createClient(supabaseUrl, supabaseAnonKey);

  const [productsRes, meaningsRes] = await Promise.all([
    supabase
      .from('products')
      .select('name,category,price,old_price,description')
      .eq('is_visible', true)
      .order('created_at', { ascending: false })
      .limit(100),
    supabase
      .from('meanings')
      .select('type,name,meaning')
      .order('type', { ascending: true })
      .order('name', { ascending: true })
      .limit(100),
  ]);

  if (productsRes.error) {
    console.error('[ai-chat] products query error:', productsRes.error.message);
  }
  if (meaningsRes.error) {
    console.error('[ai-chat] meanings query error:', meaningsRes.error.message);
  }

  const context = buildContext(
    (productsRes.data ?? []) as ProductRow[],
    (meaningsRes.data ?? []) as MeaningRow[],
  );

  const systemInstruction = [
    'Bạn là trợ lý tư vấn hoa thân thiện của cửa hàng Dứa Florist.',
    'Trả lời bằng tiếng Việt tự nhiên, ngắn gọn, lịch sự.',
    'Chỉ giới thiệu tên sản phẩm, giá bán và mô tả có trong dữ liệu cửa hàng bên dưới; tuyệt đối không tự bịa thêm mẫu hoa hay mức giá.',
    'Nếu khách hỏi thông tin chưa có (giao hàng, địa chỉ chi tiết, tồn kho, đặt riêng), hãy hướng dẫn khách nhắn Zalo của tiệm để được hỗ trợ trực tiếp.',
    '',
    context,
  ].join('\n');

  const requestedModel = Deno.env.get('GEMINI_MODEL')?.trim() || DEFAULT_GEMINI_MODEL;
  const models = [requestedModel, ...FALLBACK_GEMINI_MODELS]
    .filter((model, index, list) => list.indexOf(model) === index);

  let lastStatus = 502;
  let lastDetail = '';

  for (const model of models) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;

    try {
      const geminiRes = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'x-goog-api-key': geminiApiKey,
          'Content-Type': 'application/json',
        },
        signal: AbortSignal.timeout(GEMINI_TIMEOUT_MS),
        body: JSON.stringify({
          system_instruction: {
            parts: [{ text: systemInstruction }],
          },
          contents: [
            {
              role: 'user',
              parts: [{ text: message }],
            },
          ],
          generationConfig: {
            temperature: 0.6,
            maxOutputTokens: 2048,
          },
        }),
      });

      if (!geminiRes.ok) {
        const errText = await geminiRes.text();
        console.error(`[ai-chat] Gemini error (${model}):`, geminiRes.status, errText.slice(0, 500));
        lastStatus = geminiRes.status;
        lastDetail = extractGeminiError(errText);
        if (RETRYABLE_GEMINI_STATUSES.has(geminiRes.status)) continue;
        break;
      }

      const geminiData = await geminiRes.json();
      const reply = extractGeminiReply(geminiData);

      if (!reply) {
        return jsonResponse(
          { reply: 'Xin lỗi, mình chưa thể trả lời câu hỏi này lúc này. Bạn thử hỏi lại nhé!' },
          200,
        );
      }

      return jsonResponse({ reply }, 200);
    } catch (error) {
      console.error(
        `[ai-chat] Gemini request failed (${model}):`,
        error instanceof Error ? error.message : String(error),
      );
      lastStatus = 502;
      lastDetail = 'Không thể kết nối tới Gemini API.';
    }
  }

  return jsonResponse(
    {
      error: `Gemini API trả về lỗi (${lastStatus})${lastDetail ? `: ${lastDetail}` : '.'}`,
    },
    502,
  );
});
