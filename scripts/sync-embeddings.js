// Script tự động đồng bộ sản phẩm và ý nghĩa hoa từ ứng dụng lên bảng documents của Supabase kèm OpenAI Embeddings
// Cách chạy:
// 1. Cài đặt các thư viện cần thiết: npm install @supabase/supabase-js node-fetch
// 2. Chạy lệnh: node scripts/sync-embeddings.js

import { createClient } from '@supabase/supabase-js';
import fetch from 'node-fetch';

// Cấu hình qua biến môi trường (không hard-code khoá vào source):
// SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, OPENAI_API_KEY
const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const OPENAI_API_KEY = process.env.OPENAI_API_KEY;

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY || !OPENAI_API_KEY) {
  console.error('⚠️ Vui lòng cấu hình SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY và OPENAI_API_KEY trước khi chạy script.');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

async function getEmbedding(text) {
  try {
    const res = await fetch('https://api.openai.com/v1/embeddings', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${OPENAI_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        input: text,
        model: 'text-embedding-3-small',
      }),
    });
    const data = await res.json();
    return data.data?.[0]?.embedding || null;
  } catch (e) {
    console.error('Lỗi khi tạo embedding:', e.message);
    return null;
  }
}

async function syncData() {
  console.log('🔄 Đang lấy danh sách sản phẩm từ Supabase...');
  const { data: products, error: prodError } = await supabase.from('products').select('*');
  
  if (prodError) {
    console.error('Không thể lấy sản phẩm:', prodError.message);
    return;
  }

  console.log(`📦 Tìm thấy ${products?.length || 0} sản phẩm. Đang xử lý và tạo embedding...`);

  for (const p of (products || [])) {
    const content = `Sản phẩm: ${p.name}. Danh mục: ${p.category || 'Hoa tươi'}. Giá: ${p.price} VNĐ. Mô tả: ${p.description || 'Không có mô tả'}`;
    console.log(`- Đang xử lý: ${p.name}`);
    
    const embedding = await getEmbedding(content);

    // Xóa bản ghi cũ nếu có
    await supabase.from('documents').delete().eq('metadata->>product_id', p.id);

    // Chèn vào bảng documents
    const { error: insertError } = await supabase.from('documents').insert({
      content,
      metadata: { source: 'product', product_id: p.id, name: p.name },
      embedding: embedding
    });

    if (insertError) {
      console.error(`  ❌ Lỗi khi lưu vào documents:`, insertError.message);
    } else {
      console.log(`  ✅ Đã đồng bộ thành công.`);
    }
  }

  console.log('✨ Hoàn tất đồng bộ dữ liệu chatbot RAG!');
}

syncData();
