import { createClient } from '@supabase/supabase-js';
import { config } from '../js/config.js';
import { demoProducts } from '../js/demo-data.js';
import { flowerMeanings } from '../js/meanings.js';

// Đọc biến môi trường
const openaiApiKey = process.env.OPENAI_API_KEY;
const supabaseUrl = process.env.SUPABASE_URL || config.supabaseUrl;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!openaiApiKey) {
  console.error('❌ Lỗi: Cần truyền biến môi trường OPENAI_API_KEY');
  process.exit(1);
}

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Lỗi: Cần truyền biến môi trường SUPABASE_SERVICE_ROLE_KEY (và SUPABASE_URL nếu chưa cấu hình)');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function getEmbedding(text) {
  const res = await fetch('https://api.openai.com/v1/embeddings', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${openaiApiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      input: text,
      model: 'text-embedding-3-small',
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`OpenAI Error (${res.status}): ${errText}`);
  }

  const json = await res.json();
  return json.data[0].embedding;
}

async function syncRAGData() {
  console.log('🔄 Đang khởi tạo đồng bộ dữ liệu RAG vào Supabase...');

  // 1. Lấy danh sách sản phẩm từ DB (nếu không có thì dùng demoProducts)
  let products = [];
  try {
    const { data, error } = await supabase.from('products').select('*');
    if (!error && data && data.length > 0) {
      products = data;
      console.log(`📦 Đã lấy ${products.length} sản phẩm từ Supabase.`);
    } else {
      console.log('⚠️ Không lấy được sản phẩm từ DB hoặc DB trống, dùng sản phẩm mẫu...');
      products = demoProducts;
    }
  } catch (e) {
    console.log('⚠️ Lỗi đọc bảng products, dùng sản phẩm mẫu...', e.message);
    products = demoProducts;
  }

  // 2. Lấy danh sách ý nghĩa hoa từ DB (nếu không có thì dùng flowerMeanings)
  let meanings = [];
  try {
    const { data, error } = await supabase.from('meanings').select('*');
    if (!error && data && data.length > 0) {
      meanings = data;
      console.log(`🌸 Đã lấy ${meanings.length} ý nghĩa hoa từ Supabase.`);
    } else {
      console.log('⚠️ Không lấy được ý nghĩa hoa từ DB, dùng dữ liệu tĩnh...');
      meanings = flowerMeanings;
    }
  } catch (e) {
    console.log('⚠️ Lỗi đọc bảng meanings, dùng dữ liệu tĩnh...', e.message);
    meanings = flowerMeanings;
  }

  // 3. Xoá dữ liệu cũ trong bảng documents
  console.log('🧹 Đang làm sạch bảng documents...');
  const { error: deleteErr } = await supabase.from('documents').delete().neq('id', 0);
  if (deleteErr) {
    console.warn('⚠️ Cảnh báo xoá bảng documents:', deleteErr.message);
  }

  const docsToInsert = [];

  // 4. Đóng gói sản phẩm thành các câu mô tả
  for (const item of products) {
    const priceText = item.price ? `${item.price.toLocaleString('vi-VN')}₫` : 'Liên hệ';
    const content = `Sản phẩm mẫu hoa: ${item.name}. Danh mục: ${item.category || 'Hoa tươi'}. Giá: ${priceText}.${item.description ? ` Mô tả: ${item.description}` : ''}${item.material ? ` Chất liệu: ${item.material}` : ''}${item.occasion ? ` Dịp tặng phù hợp: ${item.occasion}` : ''}`;
    
    console.log(`⚡ Đang tạo embedding cho sản phẩm: "${item.name}"...`);
    const embedding = await getEmbedding(content);

    docsToInsert.push({
      content,
      metadata: { type: 'product', id: item.id, name: item.name, category: item.category },
      embedding,
    });
  }

  // 5. Đóng gói ý nghĩa hoa thành câu mô tả
  for (const item of meanings) {
    const content = `Ý nghĩa loài hoa ${item.name} (${item.type || 'hoa-tuoi'}): ${item.meaning}`;

    console.log(`⚡ Đang tạo embedding cho ý nghĩa hoa: "${item.name}"...`);
    const embedding = await getEmbedding(content);

    docsToInsert.push({
      content,
      metadata: { type: 'meaning', id: item.id, name: item.name },
      embedding,
    });
  }

  // 6. Lưu vào Supabase documents
  console.log(`🚀 Đang đẩy ${docsToInsert.length} bản ghi vào bảng documents...`);
  const { data: inserted, error: insertErr } = await supabase.from('documents').insert(docsToInsert).select('id');

  if (insertErr) {
    console.error('❌ Lỗi khi chèn dữ liệu vào bảng documents:', insertErr.message);
    process.exit(1);
  }

  console.log(`✅ Đồng bộ thành công ${inserted?.length || docsToInsert.length} bản ghi RAG vào Supabase!`);
}

syncRAGData().catch((err) => {
  console.error('❌ Thất bại:', err);
  process.exit(1);
});
