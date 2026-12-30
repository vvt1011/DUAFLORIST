// Lớp gọi Supabase. Thư viện chỉ được nạp khi đã điền cấu hình,
// nên chế độ xem dữ liệu mẫu chạy được mà không cần mạng.

import { config } from './config.js';
import { flowerMeanings } from './meanings.js';
import { demoProducts } from './demo-data.js';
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
  if (!isConfigured()) return demoProducts;
  try {
    const db = await getClient();
    const result = await db.from('products').select(COLUMNS)
      .eq('is_visible', true).order('created_at', { ascending: false });
    if (!result.error && result.data) return result.data;
    if (result.error && (result.error.code === '42501' || result.error.status === 403 || result.error.status === 401 || result.error.code === '42P01')) {
      return demoProducts;
    }
    throw new Error(result.error?.message || 'Không tải được sản phẩm');
  } catch {
    return demoProducts;
  }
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

// ---------- Ý nghĩa hoa (cẩm nang) ----------

const MEANING_COLUMNS = 'id,type,name,image_url,meaning,created_at';
const MEANING_STORAGE_KEY = 'duaflorist_meanings';

function getStoredMeanings() {
  try {
    const data = localStorage.getItem(MEANING_STORAGE_KEY);
    return data ? JSON.parse(data) : null;
  } catch {
    return null;
  }
}

function setStoredMeanings(arr) {
  localStorage.setItem(MEANING_STORAGE_KEY, JSON.stringify(arr));
}

function seedStoredMeanings() {
  const stored = getStoredMeanings();
  if (stored) return stored;
  // Seed từ dữ liệu tĩnh nếu chưa có gì trong localStorage
  const seed = (flowerMeanings ?? []).map((m, i) => ({
    id: `seed-${i}`,
    type: m.type,
    name: m.name,
    image_url: m.image_url ?? m.image,
    meaning: m.meaning,
    created_at: new Date().toISOString(),
  }));
  setStoredMeanings(seed);
  return seed;
}

export async function listMeanings() {
  // Nếu chưa cấu hình Supabase → dùng localStorage luôn
  if (!isConfigured()) {
    return seedStoredMeanings();
  }

  try {
    const db = await getClient();
    const result = await db.from('meanings').select(MEANING_COLUMNS).order('type', { ascending: true }).order('name', { ascending: true });
    if (!result.error && result.data) {
      // Đồng bộ vào localStorage để lần sau offline vẫn xem được
      setStoredMeanings(result.data);
      return result.data;
    }
    // 403/401/RLS lỗi → fallback localStorage
    if (result.error && (result.error.code === '42501' || result.error.status === 403 || result.error.status === 401 || result.error.message?.includes('403') || result.error.message?.includes('401'))) {
      console.warn('[Supabase] 403/401 → fallback localStorage');
      return seedStoredMeanings();
    }
    throw new Error(result.error?.message || 'Không tải được ý nghĩa');
  } catch (e) {
    console.warn('[Supabase] error → fallback localStorage:', e.message);
    return seedStoredMeanings();
  }
}

export async function createMeaning(row) {
  const stored = seedStoredMeanings();
  const newItem = { id: crypto.randomUUID(), ...row, created_at: new Date().toISOString() };

  if (isConfigured()) {
    try {
      const db = await getClient();
      const result = await db.from('meanings').insert(row).select().single();
      if (!result.error && result.data) {
        setStoredMeanings([...stored.filter((m) => m.id !== newItem.id), result.data]);
        return result.data;
      }
      if (result.error && (result.error.status === 403 || result.error.status === 401 || result.error.code === '42501')) {
        setStoredMeanings([...stored, newItem]);
        return newItem;
      }
      throw new Error(result.error?.message || 'Tạo ý nghĩa thất bại');
    } catch (e) {
      console.warn('[Supabase] create meaning error → fallback localStorage:', e.message);
      setStoredMeanings([...stored, newItem]);
      return newItem;
    }
  }

  setStoredMeanings([...stored, newItem]);
  return newItem;
}

export async function updateMeaning(id, patch) {
  const stored = seedStoredMeanings();
  const updated = stored.map((m) => (m.id === id ? { ...m, ...patch } : m));

  if (isConfigured()) {
    try {
      const db = await getClient();
      const result = await db.from('meanings').update(patch).eq('id', id).select().single();
      if (!result.error && result.data) {
        setStoredMeanings(updated);
        return result.data;
      }
      if (result.error && (result.error.status === 403 || result.error.status === 401 || result.error.code === '42501')) {
        setStoredMeanings(updated);
        return updated.find((m) => m.id === id);
      }
      throw new Error(result.error?.message || 'Sửa ý nghĩa thất bại');
    } catch (e) {
      console.warn('[Supabase] update meaning error → fallback localStorage:', e.message);
      setStoredMeanings(updated);
      return updated.find((m) => m.id === id);
    }
  }

  setStoredMeanings(updated);
  return updated.find((m) => m.id === id);
}

export async function deleteMeaning(id) {
  const stored = seedStoredMeanings();
  const remaining = stored.filter((m) => m.id !== id);

  if (isConfigured()) {
    try {
      const db = await getClient();
      const result = await db.from('meanings').delete().eq('id', id);
      if (!result.error) {
        setStoredMeanings(remaining);
        return;
      }
      if (result.error && (result.error.status === 403 || result.error.status === 401 || result.error.code === '42501')) {
        setStoredMeanings(remaining);
        return;
      }
      throw new Error(result.error?.message || 'Xoá ý nghĩa thất bại');
    } catch (e) {
      console.warn('[Supabase] delete meaning error → fallback localStorage:', e.message);
      setStoredMeanings(remaining);
      return;
    }
  }

  setStoredMeanings(remaining);
}

export async function uploadMeaningImage(file) {
  return uploadImage(file);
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

export async function invokeChat(message, client = null) {
  if (!client && !isConfigured()) {
    throw new Error('Chưa cấu hình Supabase để dùng chatbot.');
  }

  const db = client ?? await getClient();
  const { data, error } = await db.functions.invoke('ai-chat', {
    body: { message },
  });

  if (error) {
    let detail = '';
    try {
      const body = typeof error.context?.json === 'function' ? await error.context.json() : null;
      detail = body?.error || '';
    } catch {
      // Không đọc được body lỗi — dùng thông báo mặc định bên dưới.
    }
    throw new Error(detail || error.message || 'Không gọi được Edge Function ai-chat.');
  }

  return data?.reply || 'Xin lỗi, AI không thể trả lời lúc này.';
}

// ---------- Promos / Ưu đãi ----------

const PROMO_COLUMNS = 'id,image_url,title,order_index,is_active,created_at';
const PROMO_STORAGE_KEY = 'duaflorist_promos';

function getStoredPromos() {
  try {
    const data = localStorage.getItem(PROMO_STORAGE_KEY);
    return data ? JSON.parse(data) : null;
  } catch {
    return null;
  }
}

function setStoredPromos(arr) {
  localStorage.setItem(PROMO_STORAGE_KEY, JSON.stringify(arr));
}

function seedStoredPromos() {
  const stored = getStoredPromos();
  if (stored) return stored;
  const seed = [
    { id: 'p-1', image_url: 'https://images.unsplash.com/photo-1563245372-f21724e3856d?auto=format&fit=crop&w=800&q=80', title: 'Tặng kèm thiệp thiết kế', order_index: 1, is_active: true, created_at: new Date().toISOString() },
    { id: 'p-2', image_url: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=800&q=80', title: 'Giao hoa hỏa tốc 2H', order_index: 2, is_active: true, created_at: new Date().toISOString() },
    { id: 'p-3', image_url: 'https://images.unsplash.com/photo-1508615039623-a25605d2b022?auto=format&fit=crop&w=800&q=80', title: 'Ưu đãi thành viên mới 10%', order_index: 3, is_active: true, created_at: new Date().toISOString() }
  ];
  setStoredPromos(seed);
  return seed;
}

export async function listPromos() {
  if (!isConfigured()) return seedStoredPromos();
  try {
    const db = await getClient();
    const result = await db.from('promos').select(PROMO_COLUMNS).eq('is_active', true).order('order_index', { ascending: true });
    if (!result.error && result.data) {
      setStoredPromos(result.data);
      return result.data;
    }
    if (result.error && (result.error.code === '42501' || result.error.status === 403 || result.error.status === 401 || result.error.code === '42P01')) {
      return seedStoredPromos();
    }
    throw new Error(result.error?.message || 'Không tải được ưu đãi');
  } catch {
    return seedStoredPromos();
  }
}

const BANNER_COLUMNS = 'id,image_url,title,order_index,is_active,created_at';
const BANNER_STORAGE_KEY = 'duaflorist_banners';

function getStoredBanners() {
  try {
    const data = localStorage.getItem(BANNER_STORAGE_KEY);
    return data ? JSON.parse(data) : null;
  } catch {
    return null;
  }
}

function setStoredBanners(arr) {
  localStorage.setItem(BANNER_STORAGE_KEY, JSON.stringify(arr));
}

function seedStoredBanners() {
  const stored = getStoredBanners();
  if (stored) return stored;
  const seed = [
    { id: 'b-1', image_url: 'https://images.unsplash.com/photo-1526047932273-341f2a7631f9?auto=format&fit=crop&w=1200&q=80', title: 'Chào mừng đến với DuaFlorist', order_index: 1, is_active: true, created_at: new Date().toISOString() },
    { id: 'b-2', image_url: 'https://images.unsplash.com/photo-1597848212624-a19eb35e2651?auto=format&fit=crop&w=1200&q=80', title: 'Hoa tươi mỗi ngày', order_index: 2, is_active: true, created_at: new Date().toISOString() },
    { id: 'b-3', image_url: 'https://images.unsplash.com/photo-1520763185298-1b434c919102?auto=format&fit=crop&w=1200&q=80', title: 'Quà tặng ý nghĩa', order_index: 3, is_active: true, created_at: new Date().toISOString() }
  ];
  setStoredBanners(seed);
  return seed;
}

export async function listBanners() {
  if (!isConfigured()) return seedStoredBanners();
  try {
    const db = await getClient();
    const result = await db.from('banners').select(BANNER_COLUMNS).eq('is_active', true).order('order_index', { ascending: true });
    if (!result.error && result.data) {
      setStoredBanners(result.data);
      return result.data;
    }
    if (result.error && (result.error.code === '42501' || result.error.status === 403 || result.error.status === 401)) {
      return seedStoredBanners();
    }
    throw new Error(result.error?.message || 'Không tải được banner');
  } catch {
    return seedStoredBanners();
  }
}

export async function createBanner(row) {
  const stored = seedStoredBanners();
  const newItem = { id: crypto.randomUUID(), order_index: stored.length + 1, is_active: true, ...row, created_at: new Date().toISOString() };
  if (isConfigured()) {
    try {
      const db = await getClient();
      const result = await db.from('banners').insert(row).select().single();
      if (!result.error && result.data) {
        setStoredBanners([...stored, result.data]);
        return result.data;
      }
    } catch {}
  }
  setStoredBanners([...stored, newItem]);
  return newItem;
}

export async function updateBanner(id, patch) {
  const stored = seedStoredBanners();
  const updated = stored.map((b) => (b.id === id ? { ...b, ...patch } : b));
  if (isConfigured()) {
    try {
      const db = await getClient();
      const result = await db.from('banners').update(patch).eq('id', id).select().single();
      if (!result.error && result.data) {
        setStoredBanners(updated);
        return result.data;
      }
    } catch {}
  }
  setStoredBanners(updated);
  return updated.find((b) => b.id === id);
}

export async function deleteBanner(id) {
  const stored = seedStoredBanners();
  const remaining = stored.filter((b) => b.id !== id);
  if (isConfigured()) {
    try {
      const db = await getClient();
      await db.from('banners').delete().eq('id', id);
    } catch {}
  }
  setStoredBanners(remaining);
}

export async function uploadBannerImage(file) {
  return uploadImage(file);
}
