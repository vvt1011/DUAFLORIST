// Hiệu ứng Giáng sinh: logic thuần, tách biệt hoàn toàn với data/filter/đơn hàng.
// Các hàm ở đây không đụng DOM, không đụng state của app.

const DEFAULT_BUILDUP = 6;
const MAX_PARTICLES = 24;
const PARTICLES_PER_CLICK = 3;
const PARTICLES_PER_BURST = 10;
const MAX_LAYER_CHILDREN = 60;
const STORAGE_KEY = 'duaflorist:christmas-clicks';
const LAYER_ID = 'christmas-effects';
const OFFSETS = [
  [0, 0],
  [16, -10],
  [-14, -8],
  [8, -18],
  [-6, -16]
];

export function trackClick(current, buildUp = DEFAULT_BUILDUP) {
  const safeCount = Number.isFinite(current) && current > 0 ? current : 0;
  const threshold = Number.isFinite(buildUp) && buildUp > 0 ? buildUp : Infinity;
  const next = safeCount + 1;

  return next >= threshold ? { count: 0, burst: true } : { count: next, burst: false };
}

export function burstPoints(x, y, amount) {
  const total = Number.isFinite(amount) && amount > 0 ? Math.min(Math.floor(amount), MAX_PARTICLES) : 0;

  return Array.from({ length: total }, (_, index) => {
    const step = index % OFFSETS.length;
    const [dx, dy] = OFFSETS[step];
    return {
      x: x + dx,
      y: y + dy,
      delay: step * 45,
      size: 12 + (index % 3) * 3
    };
  });
}

function readCount(storage) {
  try {
    return Number(storage?.getItem(STORAGE_KEY)) || 0;
  } catch {
    return 0;
  }
}

function writeCount(storage, value) {
  try {
    storage?.setItem(STORAGE_KEY, String(value));
  } catch {
    // Bộ nhớ bị chặn không ảnh hưởng đến hiệu ứng.
  }
}

function ensureLayer(doc) {
  const existing = doc.getElementById(LAYER_ID);
  if (existing || !doc.body) return existing;

  const layer = doc.createElement('div');
  layer.id = LAYER_ID;
  layer.setAttribute?.('aria-hidden', 'true');
  doc.body.append(layer);
  return layer;
}

function spawnParticles(doc, points) {
  const layer = ensureLayer(doc);
  if (!layer) return;
  if (layer.childElementCount > MAX_LAYER_CHILDREN) layer.replaceChildren();

  points.forEach((point, index) => {
    const node = doc.createElement('span');
    const variant = index % 3;
    node.className = 'christmas-sparkle';
    node.textContent = variant === 0 ? '❄' : variant === 1 ? '✦' : '❅';
    node.style.setProperty('--sparkle-x', `${point.x}px`);
    node.style.setProperty('--sparkle-y', `${point.y}px`);
    node.style.setProperty('--sparkle-delay', `${point.delay}ms`);
    node.style.setProperty('--sparkle-size', `${point.size}px`);
    layer.append(node);
    node.addEventListener('animationend', () => node.remove(), { once: true });
  });
}

function injectStaticDecorations(doc) {
  if (!doc || typeof doc.querySelector !== 'function') return;

  // Ông già Noel trên Hero
  const hero = doc.querySelector('.hero');
  if (hero && !doc.querySelector('.christmas-santa')) {
    const santa = doc.createElement('div');
    santa.className = 'christmas-santa';
    santa.textContent = '🎅';
    santa.setAttribute?.('aria-hidden', 'true');
    hero.append(santa);
  }

  // Cây thông ở hai bên lề trang (fixed)
  if (!doc.querySelector('.christmas-decor-left')) {
    const leftTree = doc.createElement('div');
    leftTree.className = 'christmas-decor-side christmas-decor-left';
    leftTree.textContent = '🎄';
    leftTree.setAttribute?.('aria-hidden', 'true');
    doc.body?.append(leftTree);
  }

  if (!doc.querySelector('.christmas-decor-right')) {
    const rightTree = doc.createElement('div');
    rightTree.className = 'christmas-decor-side christmas-decor-right';
    rightTree.textContent = '🎄';
    rightTree.setAttribute?.('aria-hidden', 'true');
    doc.body?.append(rightTree);
  }
}

function injectGreetingCard(doc) {
  if (!doc || !doc.body) return;
  const greeting = doc.createElement('div');
  greeting.className = 'christmas-greeting';
  greeting.innerHTML = `
    <div class="greeting-content">
      <h3>Giáng sinh an lành! 🎄</h3>
      <p>Chúc bạn một mùa Giáng sinh ấm áp và hạnh phúc!</p>
    </div>
  `;
  doc.body.append(greeting);
  setTimeout(() => greeting.remove(), 2500);
}

// Chỉ lắng nghe click trên card. Không preventDefault/stopPropagation,
// không sửa DOM của app, không đụng filter/phân trang/đơn hàng.
export function initChristmasEffects({ doc = globalThis.document, storage = globalThis.sessionStorage } = {}) {
  if (!doc || typeof doc.addEventListener !== 'function') return;
  ensureLayer(doc);
  injectStaticDecorations(doc);
  injectGreetingCard(doc);

  let count = readCount(storage);
  doc.addEventListener('click', (event) => {
    const grid = doc.getElementById('grid');
    const target = event.target;
    if (!grid || !target || typeof target.closest !== 'function') return;
    if (!target.closest('.card')) return;

    const result = trackClick(count);
    count = result.count;
    writeCount(storage, count);

    spawnParticles(
      doc,
      burstPoints(
        event.clientX || 0,
        event.clientY || 0,
        result.burst ? PARTICLES_PER_BURST : PARTICLES_PER_CLICK
      )
    );
  });
}

if (typeof document !== 'undefined') initChristmasEffects();
