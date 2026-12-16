// Nén ảnh ở trình duyệt trước khi upload để không đầy kho Supabase.
// Ảnh HEIC của iPhone đọc được trên Safari; các trình duyệt không giải mã được sẽ báo lỗi rõ.

export async function compressImage(file, options = {}) {
  const maxSide = options.maxSide ?? 1280;
  const quality = options.quality ?? 0.82;
  let bitmap;

  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error('Trình duyệt không đọc được ảnh này. Bạn thử đổi sang ảnh JPG hoặc chụp lại nhé.');
  }

  try {
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(bitmap, 0, 0, width, height);

    let blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/webp', quality));
    if (!blob) blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
    if (!blob) throw new Error('Không thể nén ảnh này. Bạn thử ảnh khác nhé.');

    return { blob, width, height };
  } finally {
    bitmap.close?.();
  }
}
