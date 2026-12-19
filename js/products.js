// Lọc và gom danh mục cho trang khách.

export const ALL = 'Tất cả';

export function visibleProducts(list) {
  return (list ?? []).filter((item) => item.is_visible !== false);
}

export function categoriesOf(list) {
  const seen = new Set();
  const result = [];
  for (const item of list ?? []) {
    const category = String(item.category ?? '').trim();
    if (!category || seen.has(category)) continue;
    seen.add(category);
    result.push(category);
  }
  return result;
}

export function filterProducts(list, category) {
  if (category === ALL || !category) return list ?? [];
  const wanted = String(category).trim();
  return (list ?? []).filter((item) => String(item.category ?? '').trim() === wanted);
}

export function paginate(list, page, perPage) {
  const items = list ?? [];
  const size = Number.isInteger(perPage) && perPage > 0 ? perPage : items.length || 1;
  const totalPages = Math.max(1, Math.ceil(items.length / size));
  const safePage = Math.min(Math.max(1, Number(page) || 1), totalPages);
  const start = (safePage - 1) * size;
  return {
    items: items.slice(start, start + size),
    totalPages,
    page: safePage,
  };
}
