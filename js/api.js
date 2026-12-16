// Lớp gọi Supabase. Thư viện chỉ được nạp khi đã điền cấu hình,
// nên chế độ xem dữ liệu mẫu chạy được mà không cần mạng.

import { config } from './config.js';
import { compressImage } from './image.js';

const CDN = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
let clientPromise = null;

export function isConfigured() {
  return Boolean(config.supabaseUrl.trim() && config.supabaseAnonKey.trim());
}

async function getClient() {
  if (!isConfigured()) throw new Error('Chưa nối Supabase. Xem SETUP.md để cấu hình.');
  if (!clientPromise) {
    clientPromise = import(CDN).then(({ createClient }) =>
      createClient(config.supabaseUrl.trim(), config.supabaseAnonKey.trim()),
    );
  }
  return clientPromise;
}

function unwrap(result) {
  if (result.error) throw new Error(result.error.message);
  return result.data;
}

const COLUMNS = 'id,name,category,price,old_price,description,image_url,is_visible,created_at';

export async function listProducts() {
  const db = await getClient();
  const result = await db.from('products').select(COLUMNS)
    .eq('is_visible', true).order('created_at', { ascending: false });
  return unwrap(result) ?? [];
}

export async function signIn(email, password) {
  const db = await getClient();
  return unwrap(await db.auth.signInWithPassword({ email, password }));
}

export async function signOut() {
  const db = await getClient();
  const result = await db.auth.signOut();
  if (result.error) throw new Error(result.error.message);
}

export async function getSession() {
  const db = await getClient();
  return unwrap(await db.auth.getSession()).session;
}

export async function listAllProducts() {
  const db = await getClient();
  const result = await db.from('products').select(`${COLUMNS},image_path`)
    .order('created_at', { ascending: false });
  return unwrap(result) ?? [];
}

export async function createProduct(row) {
  const db = await getClient();
  return unwrap(await db.from('products').insert(row).select().single());
}

export async function updateProduct(id, patch) {
  const db = await getClient();
  return unwrap(await db.from('products').update(patch).eq('id', id).select().single());
}

export async function deleteProduct(row) {
  const db = await getClient();
  if (row.image_path) {
    try {
      await db.storage.from('products').remove([row.image_path]);
    } catch {
      // Ảnh lỗi vẫn phải xoá được dòng dữ liệu.
    }
  }
  unwrap(await db.from('products').delete().eq('id', row.id));
}

export async function uploadImage(file) {
  const db = await getClient();
  const { blob } = await compressImage(file);
  const ext = blob.type === 'image/webp' ? 'webp' : 'jpg';
  const path = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const upload = await db.storage.from('products').upload(path, blob, {
    contentType: blob.type,
    upsert: false,
  });
  if (upload.error) throw new Error(upload.error.message);
  const url = db.storage.from('products').getPublicUrl(path).data.publicUrl;
  return { url, path };
}
