/* ==========================================================
   The Allergen Aisle (design-system edition)  -  app.js
   Libraries: Chart.js (+ chartjs-chart-matrix for the heatmap), GSAP (motion).
   Data: data/products.json, loaded with fetch + async/await.
   Story: intro -> walk the aisle -> read a label -> compare two -> decide.
   ========================================================== */
'use strict';

const DATA_URL = 'data/products.json';
const css = getComputedStyle(document.documentElement);
const INK = '#1f2140';
const PAPER = '#fbf7f0';

if (window.Chart) {
  Chart.defaults.font.family = 'Raleway, "Helvetica Neue", Arial, sans-serif';
  Chart.defaults.font.size = 12;
  Chart.defaults.color = INK;
  // riso-style tooltip: an HTML card on paper, with an ink border and an offset print plate
  Chart.defaults.plugins.tooltip.enabled = false;
  Chart.defaults.plugins.tooltip.external = risoTooltip;
}

function risoTooltip({ chart, tooltip }) {
  const host = chart.canvas.closest('dialog') || document.body;
  let el = host.querySelector(':scope > .riso-tip');
  if (!el) {
    el = document.createElement('div');
    el.className = 'riso-tip';
    el.setAttribute('aria-hidden', 'true');
    host.append(el);
  }
  if (tooltip.opacity === 0) { el.style.opacity = '0'; return; }
  const title = (tooltip.title || []).join(' ');
  const lines = (tooltip.body || []).flatMap((b) => b.lines).map((t) => String(t).trim());
  el.textContent = '';
  el.classList.remove('riso-tip--rich');
  const richFn = chart.$rich;
  const idx = tooltip.dataPoints && tooltip.dataPoints[0] ? tooltip.dataPoints[0].dataIndex : -1;
  if (richFn && idx >= 0) { renderRichTip(el, richFn(idx)); placeTip(chart, tooltip, el); return; }
  if (title) { const t = document.createElement('p'); t.className = 'riso-tip-title'; t.textContent = title; el.append(t); }
  lines.forEach((l) => { const p = document.createElement('p'); p.className = 'riso-tip-line'; p.textContent = l; el.append(p); });
  placeTip(chart, tooltip, el);
}

function placeTip(chart, tooltip, el) {
  const r = chart.canvas.getBoundingClientRect();
  el.style.opacity = '1';
  const w = el.offsetWidth, hgt = el.offsetHeight;
  let x = r.left + tooltip.caretX - w / 2;
  let y = r.top + tooltip.caretY - hgt - 16;
  if (y < 8) y = r.top + tooltip.caretY + 16;
  x = Math.max(8, Math.min(x, window.innerWidth - w - 16));
  el.style.left = `${Math.round(x)}px`;
  el.style.top = `${Math.round(y)}px`;
}

/* Ring tooltip: a small card. Group name with its swatch, a one-line meaning,
   one summary line, then one row per food with a bar and its share. */
function renderRichTip(el, d) {
  const add = (tag, cls, text) => { const n = document.createElement(tag); n.className = cls; if (text != null) n.textContent = text; return n; };
  el.classList.add('riso-tip--rich');
  const head = add('div', 'rt-head');
  const sw = add('span', 'rt-swatch'); sw.setAttribute('aria-hidden', 'true'); sw.innerHTML = d.swatch;
  head.append(sw, add('p', 'rt-title', d.title));
  el.append(head, add('p', 'rt-why', d.why), add('p', 'rt-sum', d.summary));
  const list = add('ul', 'rt-rows');
  d.rows.forEach((r) => {
    const li = add('li', 'rt-row' + (r.hot ? ' rt-hot' : ''));
    const bar = add('span', 'rt-bar'); bar.style.setProperty('--w', `${Math.max(4, Math.min(100, r.pct * 100 / d.max))}%`);
    li.append(add('span', 'rt-name', r.name), add('span', 'rt-pct', `${r.pct}%`), bar);
    list.append(li);
  });
  el.append(list);
}

/* ---------- Domain rules ---------- */

const ALLERGEN_GROUPS = {
  'Dairy': ['Dairy', 'Milk', 'Ghee'],
  'Wheat': ['Wheat'],
  'Eggs': ['Eggs'],
  'Fish': ['Fish', 'Anchovies'],
  'Shellfish': ['Shellfish'],
  'Peanuts': ['Peanuts'],
  'Tree nuts': ['Almonds', 'Nuts', 'Pine nuts'],
  'Soybeans': ['Soybeans'],
};
const FILTER_KEYS = Object.keys(ALLERGEN_GROUPS);

const DIET_LABELS = {
  vegetarian: ['Vegetarian', 'Not vegetarian'],
  vegan: ['Vegan', 'Not vegan'],
  dairyFree: ['Dairy-free', 'Contains dairy'],
  glutenFree: ['No gluten source listed', 'May contain gluten'],
};

/* Ingredient quality groups. Estimated from the ingredient NAME; the dataset has no weights or additives list. */
const TIERS = [
  { key: 'whole',     label: 'Whole food',          why: 'Close to how it grows or is caught.' },
  { key: 'staple',    label: 'Cooking staple',      why: 'Oils, butter, flour, cream and similar kitchen basics.' },
  { key: 'processed', label: 'Processed',           why: 'Made from other foods: cheese, sauces, pastes, spreads.' },
  { key: 'sweet',     label: 'Added sugar or salt', why: 'Sugar, syrups, honey and salt added for taste.' },
  { key: 'vague',     label: 'Not specified',       why: 'The label only says something general, so what is inside is unknown.' },
];
const TIER_INDEX = Object.fromEntries(TIERS.map((t, i) => [t.key, i]));

function classify(name) {
  const n = name.toLowerCase().trim();
  if (/^(spices?|herbs?|seasonings?|vegetables?|oil|nuts?|toppings?|fruits?)$/.test(n)) return 'vague';
  if (/sugar|honey|syrup|caramel|marshmallow|molasses|jaggery|\bsalt\b/.test(n)) return 'sweet';
  if (/peanut butter|cheese|sauce|miso|tofu|mayonnaise|dressing|emulsifier|broth|ladyfinger|masala|milk solids|paste|yogurt|bread|noodle/.test(n)) return 'processed';
  if (/butter|ghee|\boil\b|flour|cream|vinegar/.test(n)) return 'staple';
  return 'whole';
}

/* Rough share by role: the main ingredient dominates, the rest split what is left. */
const ROLES = [
  { key: 'main',      label: 'Main ingredient',    weight: 55 },
  { key: 'sweetener', label: 'Sweetener',          weight: 15 },
  { key: 'fatOil',    label: 'Fat or oil',         weight: 15 },
  { key: 'seasoning', label: 'Seasoning & extras', weight: 15 },
];

function ingredientsOf(p) {
  const rows = [];
  ROLES.forEach((role) => {
    const names = role.key === 'main' ? (p.main ? [p.main] : []) : p[role.key];
    names.forEach((name) => rows.push({ name, role: role.label, w: role.weight / names.length }));
  });
  const total = rows.reduce((s, r) => s + r.w, 0) || 1;
  rows.forEach((r) => { r.raw = (r.w / total) * 100; r.share = Math.floor(r.raw); r.tier = classify(r.name); });
  let left = 100 - rows.reduce((s, r) => s + r.share, 0);
  [...rows].sort((a, b) => (b.raw - b.share) - (a.raw - a.share)).forEach((r) => { if (left > 0) { r.share += 1; left -= 1; } });
  return rows;
}

function tierShares(rows) {
  const out = TIERS.map(() => 0);
  rows.forEach((r) => { out[TIER_INDEX[r.tier]] += r.share; });
  return out;
}

const state = {
  all: [], aisle: [], items: [], view: 'grid', query: '', stats: null,
  avoid: new Set(),
  index: 0, opener: null,
  slots: [null, null],   // compare picks (indexes into state.aisle)
  pending: null,         // a third product ticked while two are picked: waiting for the person to say which one it replaces
  trayOn: false,         // the sticky tray shows only once a product is ticked on the main page
  charts: {},
  reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
};
const $ = (id) => document.getElementById(id);
const hasGsap = () => typeof window.gsap !== 'undefined';
const canAnimate = () => hasGsap() && !state.reducedMotion;
const slug = (p) => (p.category || 'fresh').toLowerCase();
const catColor = (p) => css.getPropertyValue(`--cat-${slug(p)}`).trim() || '#3846b5';
const list = (items) => items.join(', ');

/* ---------- Data ---------- */

/* Loads a classic script and resolves when it has run (a promise wrapper around the load event). */
const loadScript = (src) => new Promise((resolve, reject) => {
  const el = document.createElement('script');
  el.src = src; el.onload = resolve; el.onerror = () => reject(new Error(`Could not load ${src}.`));
  document.head.append(el);
});

/* The data request: fetch the JSON asynchronously, wait for it with await, and parse it as JSON.
   Only if that request fails (for example when index.html is opened straight from a folder, where browsers
   block fetch) is the same data loaded from data/products.js as a fallback. */
async function loadData() {
  try {
    const response = await fetch(DATA_URL);
    if (!response.ok) throw new Error(`The data request failed (${response.status} ${response.statusText}).`);
    return await response.json();
  } catch (err) {
    try {
      await loadScript('data/products.js');
      if (window.__PRODUCTS__) return window.__PRODUCTS__;
    } catch { /* fall through to the original error */ }
    throw err;
  }
}

function allergenKey(name) {
  const lower = name.toLowerCase();
  for (const [group, members] of Object.entries(ALLERGEN_GROUPS)) {
    if (members.some((m) => m.toLowerCase() === lower)) return group;
  }
  return name;
}
const allergenKeys = (p) => [...new Set(p.allergens.map(allergenKey))];

function computeStats(records) {
  const counts = {};
  let withAllergen = 0;
  records.forEach((r) => {
    const keys = allergenKeys(r);
    if (keys.length) withAllergen += 1;
    keys.forEach((k) => { counts[k] = (counts[k] || 0) + 1; });
  });
  return { n: records.length, counts, withAllergen };
}
const pct = (count) => Math.round((count / state.stats.n) * 100);

function announce(message) {
  const el = $('status');
  el.textContent = '';
  setTimeout(() => { el.textContent = message; }, 30);
}

/* ---------- Start up, with the intro ---------- */

async function init() {
  const intro = runIntro();
  try {
    const data = await loadData();
    state.all = data.products;
    state.aisle = data.products.filter((p) => p.featured);
    state.stats = computeStats(state.all);

    renderFilters();
    renderCatKey();
    renderAisle();
    bindOverlays();
    bindCompare();

    $('loading').hidden = true;
    $('aisle-section').hidden = false;
    state.ready = true;
    $('intro-line').textContent = 'Doors opening…';
    intro.ready();
  } catch (err) {
    console.error(err);
    $('loading').hidden = true;
    const box = $('error');
    box.hidden = false;
    box.textContent = `Sorry, the aisle could not be loaded. ${err.message} If you opened index.html straight from a folder, serve it over http instead (for example: python3 -m http.server).`;
    intro.ready();
  }
}

/* The storefront is shown first. When the data is in and the doors have had a moment, they slide open,
   the view moves through them, and the shelves come in row by row. */
function runIntro() {
  const intro = $('intro');
  let isReady = false, started = false, finished = false;

  const finish = () => {
    if (finished) return;
    finished = true;
    intro.hidden = true;
    document.body.classList.remove('is-intro');
    document.querySelectorAll('[inert]').forEach((el) => { el.inert = false; });
    const h = document.querySelector('h1');
    if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
    if (state.ready) {
      announce(`${state.aisle.length} products on the shelves.`);
      if (canAnimate()) {
        gsap.from('.tile-item', { opacity: 0, y: 56, rotate: -2, duration: 0.55, ease: 'power3.out', stagger: { each: 0.04, from: 'start' }, clearProps: 'all' });
        gsap.from('.topbar > *', { opacity: 0, y: 16, duration: 0.4, stagger: 0.06, clearProps: 'all' });
      }
    }
  };

  const open = () => {
    if (started) return;
    started = true;
    if (!canAnimate()) { finish(); return; }
    const tl = gsap.timeline({ onComplete: finish });
    tl.to('#doorL', { xPercent: -17.2, duration: 0.9, ease: 'power2.inOut' }, 0)
    .to('#doorR', { xPercent: 17.2, duration: 0.9, ease: 'power2.inOut' }, 0)
    .to('#intro-stage', { scale: 3.1, transformOrigin: '50% 72%', duration: 1.3, ease: 'power2.in' }, 0.7)
    .to('.intro-bar', { opacity: 0, duration: 0.3 }, 0.7)
    .to('#intro', { opacity: 0, duration: 0.5, ease: 'power1.in' }, 1.5);
  };

  if (canAnimate()) {
    gsap.to('#clouds', { xPercent: 3.3, duration: 5, ease: 'sine.inOut', yoyo: true, repeat: -1 });
  }

  const minWait = new Promise((r) => setTimeout(r, state.reducedMotion ? 600 : 1800));
  $('intro-skip').addEventListener('click', () => {
    if (!isReady) { $('intro-line').textContent = 'Almost there…'; return; }
    if (canAnimate()) { gsap.killTweensOf('#intro-stage'); open(); } else finish();
  });
  $('intro-skip').focus();

  return { ready() { isReady = true; minWait.then(open); } };
}

/* ---------- Sketches (two-plate threshold print; one ink per category) ---------- */

/* Stippled pastel prints: three inks per product (dark, mid, light), chosen by shelf.
   Only the title and the shelf label use the category colour; the illustration has its own palette. */
// Item colours: each product is painted in the colours of the real food, with a second ingredient colour as the accent patch.
// [deep, patch A, base, patch B]
const PALETTES = {
  'Almond Cookies': ['#7a3a12', '#d98a2e', '#f0b658', '#e8d2a0'],
  'Chicken Noodle Soup': ['#9a4a0e', '#f08a1e', '#f7d25a', '#9ccf6a'],
  'Soy Milk': ['#2a6a4a', '#4aa97a', '#f3ead2', '#8ed09a'],
  'Peanut Butter': ['#6a3410', '#c47a2a', '#e0a050', '#e8c080'],
  'Fish Sticks': ['#8a4210', '#e08a22', '#f2b84a', '#f7e27a'],
  'Lemonade': ['#a08a0a', '#f0c828', '#fbe85a', '#a4d94a'],
  'Cheddar Cheese': ['#9a5a08', '#f0a020', '#f8cf3a', '#fbe27a'],
  'Tiramisu': ['#4a2a14', '#8a5a3a', '#e8d2a8', '#c8a070'],
  'Miso Soup': ['#6a4a2a', '#c8854a', '#e8c27a', '#7ab35a'],
  'Vanilla Ice Cream': ['#8a6a30', '#f1d58a', '#fbf0cc', '#d8a860'],
  'Orange Juice': ['#b4420a', '#f2741a', '#fb9a2a', '#fdc15a'],
  'Egg Salad Sandwich': ['#8a5a1a', '#f3c63a', '#f6e8b8', '#8cc860'],
  'Shrimp Scampi': ['#9a2e1a', '#f06a3a', '#f8a47a', '#f5e0a0'],
  'Apple': ['#7a1414', '#d42a2a', '#ee4a3a', '#8ccc5a'],
  'Chocolate Cake': ['#2e1408', '#5a2a14', '#7a3e22', '#d8405a'],
  'Quinoa Salad': ['#3a5a1a', '#6ab04a', '#e8c870', '#e8503a'],
  'Banana Bread': ['#6a3a10', '#c8862a', '#f0c050', '#f7e07a'],
  'Tuna Salad': ['#2a4a78', '#5a8cc0', '#aac8e0', '#e8d8b0'],
  'Gulab Jamun': ['#5a1a10', '#a83a1a', '#c8602a', '#f0b050'],
  'Pesto Chicken': ['#2a5a1a', '#5aa030', '#e8b878', '#8ccc50'],
  'Masala Dosa': ['#6a3a08', '#e0891a', '#f6c850', '#fbd878'],
  'Chicken Satay': ['#5a2a0a', '#c0601e', '#e49a4a', '#f5c860'],
  'Oatmeal': ['#6a4a24', '#c8a068', '#ecd2a0', '#d8405a'],
  'Lobster Roll': ['#8a1010', '#e03a24', '#f26a4a', '#f6d9a0'],
};
const THEMES = {   // [deep, patch A, base, patch B]
  warm:  ['#8a3a1a', '#e2702a', '#f0b640', '#c9462b'],
  peach: ['#9a2c3c', '#e04848', '#f08a72', '#f7b79c'],
  berry: ['#7e2352', '#d6456f', '#ec7aa0', '#f5b5c4'],
  plum:  ['#4a2562', '#7a4aa0', '#a97ac4', '#e7a0b8'],
  blue:  ['#1f3f78', '#2f63a8', '#6fa3d8', '#9bd0c8'],
  green: ['#2a5a3a', '#3f9a7a', '#9ccf9a', '#d9c860'],
};
const SHELF_THEME = { bakery: 'warm', soup: 'peach', drinks: 'blue', pantry: 'warm', seafood: 'blue', dairy: 'warm', dessert: 'berry', deli: 'peach', fresh: 'green', mains: 'plum', breakfast: 'warm' };
const NAME_THEME = { 'Soy Milk': 'green', 'Lemonade': 'warm', 'Tiramisu': 'warm', 'Orange Juice': 'warm', 'Egg Salad Sandwich': 'warm', 'Shrimp Scampi': 'peach', 'Chocolate Cake': 'plum', 'Tuna Salad': 'blue', 'Pesto Chicken': 'green', 'Chicken Satay': 'warm', 'Oatmeal': 'warm', 'Lobster Roll': 'peach', 'Gulab Jamun': 'peach', 'Quinoa Salad': 'green', 'Apple': 'green', 'Masala Dosa': 'warm', 'Fish Sticks': 'warm', 'Miso Soup': 'warm', 'Chicken Noodle Soup': 'warm', 'Vanilla Ice Cream': 'berry' };
const ACCENT_OF = { warm: 'peach', peach: 'berry', berry: 'plum', plum: 'berry', blue: 'plum', green: 'plum' };
const themeKey = (p) => NAME_THEME[p.name] || SHELF_THEME[String(p.category || '').toLowerCase()] || 'berry';
const themeOf = (p) => PALETTES[p.name] || THEMES[themeKey(p)];
function artInks(p) { const t = themeOf(p || {}); return [t[0], t[1]]; }

const lum = (hex) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const darkInk = (p) => { const [x, y] = artInks(p); return lum(x) <= lum(y) ? x : y; };
const otherInk = (p, not) => { const [x, y] = artInks(p); return x === not ? y : x; };

/* Illustrations are drawn once, ahead of time (see sketches.js and the README), and shipped as small WebP images.
   The page no longer builds or filters any SVG art at run time. */
const artSlug = (p) => String(p.name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
function artImg(product, eager) {
  return `<img class="art-img" src="art/${artSlug(product)}.webp" alt="" width="752" height="852" decoding="async"${eager ? '' : ' loading="lazy"'}>`;
}

/* ---------- Chart helpers: patterns, rings, heatmaps, bars ---------- */

function tierFill(color, tier) {
  if (tier === 'whole') return color;
  if (tier === 'vague') return `${color}3d`;
  const c = document.createElement('canvas');
  c.width = c.height = 8;
  const x = c.getContext('2d');
  x.fillStyle = PAPER; x.fillRect(0, 0, 8, 8);
  x.strokeStyle = color; x.fillStyle = color; x.lineWidth = 2;
  if (tier === 'sweet') {
    x.beginPath(); x.arc(2, 2, 1.6, 0, 7); x.fill();
    x.beginPath(); x.arc(6, 6, 1.6, 0, 7); x.fill();
  } else {
    x.beginPath(); x.moveTo(-2, 10); x.lineTo(10, -2); x.moveTo(-2, 2); x.lineTo(2, -2); x.moveTo(6, 10); x.lineTo(10, 6); x.stroke();
    if (tier === 'processed') { x.beginPath(); x.moveTo(-2, -2); x.lineTo(10, 10); x.moveTo(6, -2); x.lineTo(10, 2); x.moveTo(-2, 6); x.lineTo(2, 10); x.stroke(); }
  }
  return x.createPattern(c, 'repeat');
}
const hatch = (color) => tierFill(color, 'staple');

function destroyChart(name) {
  if (state.charts[name]) { state.charts[name].destroy(); delete state.charts[name]; }
}

const centerText = (lines) => ({
  id: 'centerText',
  afterDraw(chart) {
    if (!lines || !lines[0]) return;
    const { ctx, chartArea: a } = chart;
    const cx = (a.left + a.right) / 2, cy = (a.top + a.bottom) / 2;
    ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = INK;
    ctx.font = '400 32px Anton, Impact, sans-serif'; ctx.fillText(lines[0], cx, lines[1] ? cy - 8 : cy);
    if (lines[1]) { ctx.font = '700 11px Raleway, sans-serif'; ctx.fillText(lines[1].toUpperCase(), cx, cy + 16); }
    ctx.restore();
  },
});

function ring(name, canvasId, { labels, datasets, center, cutout = '58%', tooltip, tooltipTitle, rich }) {
  destroyChart(name);
  if (typeof Chart === 'undefined') return;
  state.charts[name] = new Chart($(canvasId), {
    type: 'doughnut',
    data: { labels, datasets },
    options: {
      responsive: true, maintainAspectRatio: false, cutout,
      animation: state.reducedMotion ? false : { duration: 700 },
      plugins: { legend: { display: false }, tooltip: { callbacks: tooltipTitle ? { title: tooltipTitle, label: tooltip } : { label: tooltip } } },
    },
    plugins: [centerText(center)],
  });
  state.charts[name].$rich = rich || null;
}

/* Hand-drawn heatmap cells: a wobbly crayon outline, a colour wash with dark and light strokes, and the blue/yellow rims used on the illustrations. */
const sketchCells = {
  id: 'sketchCells',
  afterDatasetsDraw(chart) {
    const meta = chart.getDatasetMeta(0);
    const data = chart.data.datasets[0].data;
    const { ctx } = chart;
    meta.data.forEach((el, i) => {
      const d = data[i];
      const pt = el.getCenterPoint();
      const w = el.width, h = el.height;
      if (!(w > 4 && h > 4)) return;
      let s = (i + 1) * 9301 + 49297;
      const rnd = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
      const j = (n) => (rnd() - 0.5) * n;
      const x0 = pt.x - w / 2, y0 = pt.y - h / 2;
      const outline = () => {
        const steps = Math.max(3, Math.round(Math.max(w, h) / 14));
        ctx.beginPath();
        const edge = (ax, ay, bx, by) => { for (let k = 0; k < steps; k++) { const t = k / steps; ctx.lineTo(ax + (bx - ax) * t + j(2.2), ay + (by - ay) * t + j(2.2)); } };
        ctx.moveTo(x0 + j(2), y0 + j(2));
        edge(x0, y0, x0 + w, y0); edge(x0 + w, y0, x0 + w, y0 + h); edge(x0 + w, y0 + h, x0, y0 + h); edge(x0, y0 + h, x0, y0);
        ctx.closePath();
      };
      const off = typeof d.fill === 'string' && d.fill.startsWith('rgba(251');
      ctx.save();
      ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      if (off) {
        outline(); ctx.fillStyle = 'rgba(251,247,240,0.7)'; ctx.fill();
        ctx.setLineDash([5, 4]); ctx.strokeStyle = 'rgba(31,33,64,0.35)'; ctx.lineWidth = 1.4; ctx.stroke();
      } else {
        // blue and yellow rims, slightly off-register, as on the product art
        [[-1.6, 1.4, '#3f76b8'], [1.6, -1.4, '#f2c63c']].forEach(([dx, dy, col]) => {
          ctx.save(); ctx.translate(dx, dy); outline(); ctx.strokeStyle = col; ctx.lineWidth = 1.6; ctx.stroke(); ctx.restore();
        });
        outline(); ctx.fillStyle = d.fill; ctx.fill();
        ctx.save(); outline(); ctx.clip();
        const gap = 5;
        for (let k = -h; k < w + h; k += gap) {
          ctx.beginPath(); ctx.moveTo(x0 + k + j(2), y0 + h + 2); ctx.lineTo(x0 + k + h + j(2), y0 - 2);
          ctx.strokeStyle = rnd() > 0.45 ? 'rgba(20,16,18,0.2)' : 'rgba(255,255,255,0.22)';
          ctx.lineWidth = 1.2 + rnd() * 1.4; ctx.stroke();
        }
        ctx.restore();
        outline(); ctx.strokeStyle = INK; ctx.lineWidth = 1.7; ctx.stroke();
      }
      ctx.restore();
    });
  },
};

const cellText = {
  id: 'cellText',
  afterDatasetsDraw(chart) {
    const meta = chart.getDatasetMeta(0);
    const data = chart.data.datasets[0].data;
    const { ctx } = chart;
    ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = '700 11px Raleway, sans-serif';
    meta.data.forEach((el, i) => {
      const d = data[i];
      if (!d.t) return;
      ctx.fillStyle = d.dark ? '#fff' : INK;
      const pt = el.getCenterPoint();
      ctx.fillText(d.t, pt.x, pt.y);
    });
    ctx.restore();
  },
};

function heat(name, canvasId, { cols, rows, cells, rotate = 0, rowSize = 12 }) {
  destroyChart(name);
  if (typeof Chart === 'undefined' || !Chart.registry.controllers.get('matrix')) return;
  state.charts[name] = new Chart($(canvasId), {
    type: 'matrix',
    data: {
      datasets: [{
        data: cells,
        backgroundColor: 'rgba(0,0,0,0)',
        borderColor: 'rgba(0,0,0,0)',
        borderWidth: 0,
        width: ({ chart }) => (chart.chartArea ? chart.chartArea.width / cols.length - 4 : 10),
        height: ({ chart }) => (chart.chartArea ? chart.chartArea.height / rows.length - 4 : 10),
      }],
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      animation: state.reducedMotion ? false : { duration: 500 },
      scales: {
        x: { type: 'category', labels: cols, position: 'top', offset: true, grid: { display: false }, border: { display: false },
             ticks: { autoSkip: false, minRotation: rotate, maxRotation: rotate, font: { weight: '700', size: 11 } } },
        y: { type: 'category', labels: rows, offset: true, grid: { display: false }, border: { display: false },
             ticks: { autoSkip: false, font: { size: rowSize } } },
      },
      plugins: {
        legend: { display: false },
        tooltip: { callbacks: { title: (i) => `${i[0].raw.y}: ${i[0].raw.x}`, label: (i) => i.raw.tip } },
      },
    },
    plugins: [sketchCells, cellText],
  });
}

function barChart(name, canvasId, labels, values, { color = INK } = {}) {
  destroyChart(name);
  if (typeof Chart === 'undefined') return;
  state.charts[name] = new Chart($(canvasId), {
    type: 'bar',
    data: { labels, datasets: [{ data: values, backgroundColor: hatch(color), borderColor: color, borderWidth: 2, borderRadius: 0, barThickness: 24 }] },
    options: {
      indexAxis: 'y', responsive: true, maintainAspectRatio: false,
      animation: state.reducedMotion ? false : { duration: 600 },
      scales: {
        x: { min: 0, max: 100, ticks: { callback: (v) => `${v}%` }, grid: { color: 'rgba(56,70,181,.22)' } },
        y: { grid: { display: false }, ticks: { font: { weight: '700' } } },
      },
      plugins: { legend: { display: false }, tooltip: { callbacks: { label: (c) => ` ${c.parsed.x}% of recipes` } } },
    },
  });
}


/* ---------- Sketch squares for the keys (same language as the heatmap cells) ---------- */

/* A small hand-drawn square: wobbly ink outline, blue and yellow rims printed slightly off-register,
   and a crayon fill. kind: solid | hatch | cross | dots | tint. The colour is currentColor. */
function sketchSwatch(kind, w = 24, h = 24, seed = 1) {
  let s = seed * 9301 + 49297;
  const rnd = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  const j = (n) => (rnd() - 0.5) * n;
  const pad = 3, x0 = pad, y0 = pad, x1 = w - pad, y1 = h - pad;
  const pts = [];
  const edge = (ax, ay, bx, by) => { for (let k = 0; k < 3; k++) { const t = k / 3; pts.push([ax + (bx - ax) * t + j(1.6), ay + (by - ay) * t + j(1.6)]); } };
  edge(x0, y0, x1, y0); edge(x1, y0, x1, y1); edge(x1, y1, x0, y1); edge(x0, y1, x0, y0);
  const d = `M${pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' L')}Z`;
  const ink = 'rgba(31,33,64,0.9)';
  let fill = '';
  const diag = (c, dir, col, sw) => {   // a crayon stroke across the square, clipped to it
    let xa, xb, ya, yb;
    if (dir > 0) { xa = Math.max(x0, c - y1); xb = Math.min(x1, c - y0); ya = c - xa; yb = c - xb; }
    else { xa = Math.max(x0, c + y0); xb = Math.min(x1, c + y1); ya = xa - c; yb = xb - c; }
    if (xa >= xb) return '';
    return `<path d="M${(xa + j(1)).toFixed(1)} ${(ya + j(1)).toFixed(1)} L${(xb + j(1)).toFixed(1)} ${(yb + j(1)).toFixed(1)}" stroke="${col}" stroke-width="${sw}" fill="none" stroke-linecap="round"/>`;
  };
  if (kind === 'solid') {
    fill = `<path d="${d}" fill="currentColor"/>`;
    for (let c = x0 + y0; c < x1 + y1; c += 4) fill += diag(c + j(1.5), 1, rnd() > 0.45 ? 'rgba(20,16,18,0.22)' : 'rgba(255,255,255,0.28)', (1 + rnd() * 1.1).toFixed(1));
  } else if (kind === 'tint') {
    fill = `<path d="${d}" fill="currentColor" fill-opacity="0.24"/>`;
  } else {
    fill = `<path d="${d}" fill="#fbf7f0"/>`;
    if (kind === 'hatch' || kind === 'cross') for (let c = x0 + y0 + 3; c < x1 + y1; c += 5) fill += diag(c, 1, 'currentColor', 1.6);
    if (kind === 'cross') for (let c = x0 - y1 + 3; c < x1 - y0; c += 5) fill += diag(c, -1, 'currentColor', 1.6);
    if (kind === 'dots') for (let yy = y0 + 4; yy < y1; yy += 6) for (let xx = x0 + 4 + ((yy / 6) % 2 ? 3 : 0); xx < x1; xx += 6) fill += `<circle cx="${(xx + j(1)).toFixed(1)}" cy="${(yy + j(1)).toFixed(1)}" r="1.5" fill="currentColor"/>`;
  }
  const rim = (dx, dy, col) => `<path d="${d}" transform="translate(${dx} ${dy})" fill="none" stroke="${col}" stroke-width="1.6" stroke-linejoin="round"/>`;
  return `<svg class="sk" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true" focusable="false">${rim(-1.3, 1.1, '#3f76b8')}${rim(1.3, -1.1, '#f2c63c')}${fill}<path d="${d}" fill="none" stroke="${ink}" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
}

/* Hand-drawn allergen and diet icons, in the same two-ink off-register style as the swatches.
   Each shape is a few wobbly outlines on a 24 x 24 sheet; the colour is currentColor. */
function sketchIcon(kind, size = 24, seed = 5) {
  let s = seed * 7919 + 1013;
  const rnd = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  const j = (n) => (rnd() - 0.5) * n;
  const ell = (cx, cy, rx, ry, rot = 0, n = 14) => Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2, x = Math.cos(a) * rx, y = Math.sin(a) * ry, r = rot * Math.PI / 180;
    return [cx + x * Math.cos(r) - y * Math.sin(r) + j(0.9), cy + x * Math.sin(r) + y * Math.cos(r) + j(0.9)];
  });
  const poly = (pts) => pts.map(([x, y]) => [x + j(0.9), y + j(0.9)]);
  const SHAPES = {
    dairy:     { fill: [poly([[9,3],[15,3],[15,7],[18,11],[18,21],[6,21],[6,11],[9,7]])], line: [[[7,13],[17,13]]] },
    wheat:     { fill: [ell(12,6,2.6,4,0),ell(8,10,2.4,3.6,-35),ell(16,10,2.4,3.6,35),ell(8.5,16,2.4,3.6,-35),ell(15.5,16,2.4,3.6,35)], line: [[[12,10],[12,22]]] },
    eggs:      { fill: [ell(12,13.5,6.5,8.5,0,18)], line: [] },
    fish:      { fill: [ell(10,12,7.5,5,0,16), poly([[16,12],[22,6],[22,18]])], line: [[[5,11],[5.1,11.2]]] },
    shellfish: { fill: [poly([[3,17],[4,11],[8,7],[12,5],[16,7],[20,11],[21,17],[12,20]])], line: [[[12,20],[12,6]],[[12,20],[7,8]],[[12,20],[17,8]]] },
    peanuts:   { fill: [ell(12,7.5,4.8,4.6), ell(12,16.5,5.6,5.2)], line: [[[10,16],[11,17]],[[13,15],[14,16]],[[10,7],[11,8]]] },
    nuts:      { fill: [poly([[12,3],[17,8],[18,15],[14,21],[10,21],[6,15],[7,8]])], line: [[[12,7],[12,17]]] },
    soy:       { fill: [ell(6.5,16.5,3.6,3.6), ell(12,11.5,3.6,3.6), ell(17.5,6.5,3.6,3.6)], line: [[[5,19.5],[19.5,4]]] },
    warn:      { fill: [poly([[12,3],[22,20],[2,20]])], line: [[[12,9],[12,14]],[[12,16.8],[12.1,17]]] },
    tick:      { fill: [], line: [[[4,13],[9.5,18.5],[20,5.5]]] },
    cross:     { fill: [], line: [[[5,5],[19,19]],[[19,5],[5,19]]] },
  };
  const sh = SHAPES[kind] || SHAPES.warn;
  const D = (pts, close) => `M${pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' L')}${close ? 'Z' : ''}`;
  const fills = sh.fill.map((p) => D(p, true)), lines = sh.line.map((p) => D(poly(p.length === 2 ? [p[0], [(p[0][0] + p[1][0]) / 2, (p[0][1] + p[1][1]) / 2], p[1]] : p), false));
  const stroke = (col, w, dx, dy) => `<g transform="translate(${dx} ${dy})" fill="none" stroke="${col}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round">${fills.concat(lines).map((d) => `<path d="${d}"/>`).join('')}</g>`;
  const fillLayer = fills.map((d) => `<path d="${d}" fill="currentColor" fill-opacity="0.32"/>`).join('');
  const heavy = kind === 'tick' || kind === 'cross';
  return `<svg class="sk-icon" viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true" focusable="false">${stroke('#3f76b8', 1.6, -0.8, 0.7)}${stroke('#f2c63c', 1.6, 0.8, -0.7)}${fillLayer}${stroke('rgba(31,33,64,0.92)', heavy ? 2.4 : 1.5, 0, 0)}</svg>`;
}
const ALLERGEN_ICON = { Dairy: 'dairy', Milk: 'dairy', Ghee: 'dairy', Wheat: 'wheat', Eggs: 'eggs', Fish: 'fish', Anchovies: 'fish', Shellfish: 'shellfish', Peanuts: 'peanuts', Almonds: 'nuts', Nuts: 'nuts', 'Pine nuts': 'nuts', Soybeans: 'soy' };
const TIER_KIND = { whole: 'solid', staple: 'hatch', processed: 'cross', sweet: 'dots', vague: 'tint' };

/* ---------- Aisle ---------- */

function renderCatKey() {
  const ul = $('cat-key');
  [...new Set(state.aisle.map((p) => p.category).filter(Boolean))].forEach((c, n) => {
    const li = document.createElement('li');
    li.dataset.cat = c.toLowerCase();
    li.innerHTML = `<span class="cat-dot" aria-hidden="true">${sketchSwatch('solid', 24, 24, n + 3)}</span>`;
    li.append(document.createTextNode(c));
    ul.append(li);
  });
}

function renderAisle() {
  const aisle = $('aisle');
  aisle.textContent = '';
  state.aisle.forEach((product, index) => {
    const li = document.createElement('li');
    li.className = 'tile-item';
    li.dataset.cat = slug(product);

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'tile';
    btn.dataset.index = String(index);
    btn.setAttribute('aria-haspopup', 'dialog');

    const art = document.createElement('span');
    art.className = 'tile-art';
    art.setAttribute('aria-hidden', 'true');
    art.innerHTML = artImg(product, index < 6);

    const flag = document.createElement('span');
    flag.className = 'tile-flag';
    flag.hidden = true;

    const name = document.createElement('span');
    name.className = 'tile-name';
    name.textContent = product.name;

    const note = document.createElement('span');
    note.className = 'tile-note';
    const keys = allergenKeys(product);
    note.textContent = keys.length ? keys.join(' · ') : 'No allergens listed';

    const num = document.createElement('span');
    num.className = 'tile-num';
    num.setAttribute('aria-hidden', 'true');
    num.textContent = String(index + 1).padStart(2, '0');

    const sr = document.createElement('span');
    sr.className = 'sr-only';
    sr.textContent = `, ${product.category} shelf. Open label.`;
    btn.append(num, art, name, note, flag, sr);
    btn.addEventListener('click', () => openProduct(index, btn));

    const pick = document.createElement('label');
    pick.className = 'pick';
    const box = document.createElement('input');
    box.type = 'checkbox';
    box.className = 'pick-box';
    box.dataset.index = String(index);
    box.setAttribute('aria-label', `Compare ${product.name}`);
    box.addEventListener('change', () => { state.trayOn = true; togglePick(index); });
    pick.append(box);

    li.append(pick, btn);
    aisle.append(li);
  });
}

function renderFilters() {
  const wrap = $('filter-chips');
  FILTER_KEYS.forEach((key) => {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'chip';
    chip.setAttribute('aria-pressed', 'false');
    chip.innerHTML = '<span class="chip-mark" aria-hidden="true">&#10003;</span>';
    chip.append(document.createTextNode(key));
    chip.addEventListener('click', () => {
      const on = !state.avoid.has(key);
      on ? state.avoid.add(key) : state.avoid.delete(key);
      chip.setAttribute('aria-pressed', String(on));
      applyFilters();
      syncCompare();
    });
    wrap.append(chip);
  });
}

function applyFilters() {
  let clear = 0;
  document.querySelectorAll('.tile').forEach((tile) => {
    const product = state.aisle[Number(tile.dataset.index)];
    const hits = allergenKeys(product).filter((k) => state.avoid.has(k));
    const flag = tile.querySelector('.tile-flag');
    tile.classList.toggle('is-flagged', hits.length > 0);
    flag.hidden = hits.length === 0;
    flag.textContent = hits.length ? `Contains ${list(hits)}` : '';
    if (!hits.length) clear += 1;
  });
  announce(state.avoid.size === 0
    ? 'Showing all products.'
    : `${clear} of ${state.aisle.length} products have none of the allergens you chose to avoid: ${list([...state.avoid])}.`);
}

/* ---------- Dialog plumbing ---------- */

function openDialog(dialog, panelId) {
  dialog.dataset.closing = '';
  dialog.showModal();
  syncTray();
  if (canAnimate()) {
    gsap.fromTo(`#${panelId}`, { opacity: 0, y: -48, rotate: -1.5 }, { opacity: 1, y: 0, rotate: 0, duration: 0.5, ease: 'back.out(1.4)', clearProps: 'all' });
  }
}

function closeDialog(dialog, panelId) {
  if (!dialog.open || dialog.dataset.closing === 'true') return;
  dialog.dataset.closing = 'true';
  const finish = () => dialog.close();
  if (canAnimate()) gsap.to(`#${panelId}`, { opacity: 0, y: 48, duration: 0.25, ease: 'power1.in', onComplete: finish });
  else finish();
}

function wireDialog(dialog, panelId, closeBtn, onClosed) {
  closeBtn.addEventListener('click', () => closeDialog(dialog, panelId));
  dialog.addEventListener('cancel', (e) => { e.preventDefault(); closeDialog(dialog, panelId); });
  dialog.addEventListener('click', (e) => { if (e.target === dialog) closeDialog(dialog, panelId); });
  dialog.addEventListener('close', () => {
    if (hasGsap()) gsap.set(`#${panelId}`, { clearProps: 'all' });
    syncTray();
    onClosed();
  });
}

function bindOverlays() {
  const dialog = $('product-dialog');
  wireDialog(dialog, 'pd-panel', $('pd-close'), () => {
    destroyChart('pdRing'); destroyChart('product');
    if (state.opener) state.opener.focus();
  });
  $('pd-prev').addEventListener('click', () => step(-1));
  $('pd-next').addEventListener('click', () => step(1));
  $('pd-compare').addEventListener('click', () => togglePick(state.index));
  dialog.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
  });

  $('in-view-heat').addEventListener('click', () => { setInsightsView('heat'); announce('Showing the heatmap.'); });
  $('in-view-table').addEventListener('click', () => { setInsightsView('table'); announce('Showing the table.'); });
  wireDialog($('insights-dialog'), 'in-panel', $('in-close'), () => {
    destroyChart('inHeat'); destroyChart('allergens'); destroyChart('split');
    $('insights-btn').focus();
  });
  $('insights-btn').addEventListener('click', openInsights);
}

/* ---------- Ingredient strip (the hierarchy) ---------- */

function buildStrip(product, rows, detailEl) {
  const ul = document.createElement('ul');
  ul.className = 'strip';
  ul.setAttribute('aria-label', `Ingredients of ${product.name}, from most to least`);
  rows.forEach((r) => {
    const li = document.createElement('li');
    li.style.flex = `${r.share} 1 0%`;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `seg t-${r.tier}`;
    b.setAttribute('aria-pressed', 'false');
    const tier = TIERS[TIER_INDEX[r.tier]];
    const text = `${r.name}. ${r.role}, about ${r.share} percent. ${tier.label}: ${tier.why}`;
    b.setAttribute('aria-label', text);
    b.innerHTML = '<span class="tip" aria-hidden="true">Click for more detail</span>';
    b.addEventListener('click', () => {
      ul.querySelectorAll('.seg').forEach((s) => s.setAttribute('aria-pressed', String(s === b)));
      detailEl.textContent = text;
    });
    li.append(b);
    ul.append(li);
  });
  if (canAnimate()) gsap.from(ul.children, { scaleX: 0, transformOrigin: 'left center', duration: 0.5, stagger: 0.07, ease: 'power2.out', clearProps: 'transform,transformOrigin' });
  return ul;
}

function stripHead(el, product, rows) {
  const whole = tierShares(rows)[0];
  el.innerHTML = '<span class="strip-pct"></span><span class="strip-name"></span><span class="strip-sub">whole food, estimated</span>';
  el.children[0].textContent = `${whole}%`;
  el.children[1].textContent = product.name;
}

function legend(ul, shares) {
  ul.textContent = '';
  TIERS.forEach((t, i) => {
    if (shares && !shares[i]) return;          // the product pop-up lists only the groups this product has
    const li = document.createElement('li');
    li.innerHTML = `<span class="swatch" aria-hidden="true">${sketchSwatch(TIER_KIND[t.key], 32, 24, i + 11)}</span>`;
    li.append(document.createTextNode(shares ? `${t.label} ${shares[i]}%` : t.label));
    ul.append(li);
  });
}

/* ---------- Product label (receipt) ---------- */

function openProduct(index, trigger) {
  state.index = index;
  state.opener = trigger;
  renderProduct(0);
  openDialog($('product-dialog'), 'pd-panel');
  $('pd-title').focus();
}

function step(direction) {
  const n = state.aisle.length;
  state.index = (state.index + direction + n) % n;
  renderProduct(direction);
  $('pd-live').textContent = `${state.aisle[state.index].name}, product ${state.index + 1} of ${n}.`;
}

function line(label, value, cls = '') {
  const d = document.createElement('div');
  d.className = `rc-line ${cls}`;
  d.innerHTML = '<dt></dt><dd class="lead" aria-hidden="true"></dd><dd></dd>';
  d.children[0].textContent = label;
  d.children[2].textContent = value;
  return d;
}

function renderProduct(direction) {
  const n = state.aisle.length;
  const i = state.index;
  const p = state.aisle[i];
  const color = catColor(p);
  const rows = ingredientsOf(p);

  $('pd-panel').dataset.cat = slug(p);
  $('pd-counter').textContent = `Product ${i + 1} of ${n}`;
  $('pd-no').textContent = `No. ${String(i + 1).padStart(3, '0')}`;
  $('pd-category').textContent = `${p.category || ''} shelf`;
  $('pd-title').textContent = p.name;
  $('pd-art').innerHTML = artImg(p, true);

  // receipt lines: role by role, with the estimated share on the right
  const lines = $('pd-lines');
  lines.textContent = '';
  ROLES.forEach((role) => {
    const group = rows.filter((r) => r.role === role.label);
    lines.append(line(role.label, '', 'rc-line--head'));
    if (!group.length) lines.append(line('None listed', '–'));
    group.forEach((r) => lines.append(line(r.name, `${r.share}%`)));
  });

  
  // ring: one slice per ingredient, pattern = quality group.
  // Hover (or tap) any slice to see its whole group: which foods, how many, and about how much of each.
  const whole = tierShares(rows)[0];
  const groupOf = (i) => rows.filter((r) => r.tier === rows[i].tier);
  ring('pdRing', 'pd-ring', {
    labels: rows.map((r) => r.name),
    datasets: [{ data: rows.map((r) => r.share), backgroundColor: rows.map((r) => tierFill(color, r.tier)), borderColor: color, borderWidth: 2 }],
    center: [`${whole}%`, 'whole food'],
    rich: (i) => {
      const group = groupOf(i);
      const total = group.reduce((t, r) => t + r.share, 0);
      const tier = TIERS[TIER_INDEX[rows[i].tier]];
      return {
        title: tier.label,
        why: tier.why,
        swatch: sketchSwatch(TIER_KIND[rows[i].tier], 32, 24, TIER_INDEX[rows[i].tier] + 11),
        summary: `${group.length} ${group.length === 1 ? 'ingredient' : 'ingredients'} · about ${total}% of this product`,
        max: Math.max(...group.map((r) => r.share)),
        rows: group.map((r) => ({ name: r.name, pct: r.share, hot: r === rows[i] })),
      };
    },
  });
  legend($('pd-tier-legend'), tierShares(rows));
  // the list beside the ring is gone from view; screen readers still get it
  const rl = $('pd-ring-list');
  rl.textContent = '';
  rows.forEach((r) => {
    const li = document.createElement('li');
    li.textContent = `${r.name}: about ${r.share}% (${TIERS[TIER_INDEX[r.tier]].label})`;
    rl.append(li);
  });

  // allergens and diet
  const al = $('pd-allergens');
  al.textContent = '';
  const keys = allergenKeys(p);
  const mk = (t, c, icon) => {
    const li = document.createElement('li'); li.className = c;
    if (icon) { const i = document.createElement('span'); i.className = 'badge-ico'; i.setAttribute('aria-hidden', 'true'); i.innerHTML = icon; li.append(i); }
    li.append(document.createTextNode(t)); return li;
  };
  if (!p.allergens.length) al.append(mk('No allergens listed in this dataset', 'badge'));
  else p.allergens.forEach((a, n) => al.append(mk(a, 'badge badge--warn', sketchIcon(ALLERGEN_ICON[a] || 'warn', 24, n + 2))));
  const diet = $('pd-diet');
  diet.textContent = '';
  Object.entries(DIET_LABELS).forEach(([key, [yes, no]]) => {
    const ok = p.dietary[key];
    diet.append(mk(ok ? yes : no, `badge ${ok ? 'badge--yes' : 'badge--no'}`, sketchIcon(ok ? 'tick' : 'cross', 24, ok ? 21 : 22)));
  });

  renderCommon(p, color);
  syncPickButtons();

  const prev = state.aisle[(i - 1 + n) % n].name, next = state.aisle[(i + 1) % n].name;
  $('pd-prev-name').textContent = prev;
  $('pd-next-name').textContent = next;
  $('pd-prev').setAttribute('aria-label', `Previous product: ${prev}`);
  $('pd-next').setAttribute('aria-label', `Next product: ${next}`);

  if (direction !== 0 && canAnimate()) {
    gsap.fromTo('#pd-content', { opacity: 0, x: direction * 40 }, { opacity: 1, x: 0, duration: 0.3, ease: 'power2.out', clearProps: 'all' });
    $('pd-scroll').scrollTop = 0;
  }
}

function renderCommon(product, color) {
  const keys = allergenKeys(product);
  const box = $('pd-chart-box');
  const listEl = $('pd-common-list');
  const intro = $('pd-common-intro');
  listEl.textContent = '';
  if (keys.length === 0) {
    intro.textContent = 'This product lists no allergens, so there is nothing to compare.';
    box.hidden = true;
    destroyChart('product');
    return;
  }
  const rows = keys.map((key) => ({ key, count: state.stats.counts[key] || 0 })).sort((a, b) => b.count - a.count);
  intro.textContent = `Share of the ${state.stats.n} recipes in the dataset that list each of this product's allergens.`;
  box.hidden = false;
  box.style.height = `${rows.length * 40 + 48}px`;
  barChart('product', 'pd-chart', rows.map((r) => r.key), rows.map((r) => pct(r.count)), { color });
  rows.forEach((r) => {
    const li = document.createElement('li');
    li.innerHTML = '<span></span><span class="num"></span>';
    li.children[0].textContent = r.key;
    li.children[1].textContent = `${pct(r.count)}% (${r.count} of ${state.stats.n})`;
    listEl.append(li);
  });
}

/* ---------- Aisle insights ---------- */

/* Heatmap or table of the same data, switched from the buttons at the top right of the heading. */
function setInsightsView(view) {
  const table = view === 'table';
  $('in-heat-box').hidden = table;
  $('in-table-box').hidden = !table;
  $('in-view-heat').setAttribute('aria-pressed', String(!table));
  $('in-view-table').setAttribute('aria-pressed', String(table));
  if (!table && state.charts.inHeat) state.charts.inHeat.resize();
}

function openInsights() {
  const { n, counts, withAllergen } = state.stats;
  $('in-intro').textContent = `${n} unique recipes after removing exact duplicates. ${state.aisle.length} are on the shelves.`;
  setInsightsView('heat');
  openDialog($('insights-dialog'), 'in-panel');

  // heatmap: every product on the shelves x every allergen group, in the product's own ink
  const rowsP = state.aisle;
  const cells = [];
  rowsP.forEach((p) => {
    const have = new Set(allergenKeys(p));
    const c = catColor(p);
    FILTER_KEYS.forEach((k) => {
      const on = have.has(k);
      cells.push({ x: k, y: p.name, fill: on ? c : 'rgba(251,247,240,0.9)', edge: on ? c : 'rgba(31,33,64,0.18)', t: '', tip: on ? `${p.name} lists ${k}` : `${p.name}: no ${k} listed` });
    });
  });
  heat('inHeat', 'in-heat', { cols: FILTER_KEYS, rows: rowsP.map((p) => p.name), cells, rotate: 50, rowSize: 11 });

  const t = $('in-heat-table');
  t.tHead.innerHTML = `<tr><th scope="col">Product</th>${FILTER_KEYS.map((k) => `<th scope="col">${k}</th>`).join('')}</tr>`;
  t.tBodies[0].innerHTML = rowsP.map((p) => {
    const have = new Set(allergenKeys(p));
    return `<tr><th scope="row">${p.name}</th>${FILTER_KEYS.map((k) => `<td>${have.has(k) ? 'Yes' : 'No'}</td>`).join('')}</tr>`;
  }).join('');

  const rows = FILTER_KEYS.map((key) => ({ key, count: counts[key] || 0 })).sort((a, b) => b.count - a.count);
  barChart('allergens', 'in-chart-allergens', rows.map((r) => r.key), rows.map((r) => pct(r.count)), { color: '#c42a5c' });
  const al = $('in-allergen-list');
  al.textContent = '';
  rows.forEach((r) => {
    const li = document.createElement('li');
    li.innerHTML = '<span></span><span class="num"></span>';
    li.children[0].textContent = r.key;
    li.children[1].textContent = `${pct(r.count)}% (${r.count})`;
    al.append(li);
  });

  const none = n - withAllergen;
  ring('split', 'in-chart-split', {
    labels: ['Lists at least one allergen', 'No allergens listed'],
    datasets: [{ data: [withAllergen, none], backgroundColor: [tierFill('#3846b5', 'staple'), tierFill('#c42a5c', 'sweet')], borderColor: INK, borderWidth: 2 }],
    center: [`${pct(withAllergen)}%`, 'list an allergen'],
    tooltip: (c) => ` ${c.label}: ${c.parsed} recipes`,
  });
  $('in-split-text').textContent = `${withAllergen} of ${n} recipes list at least one allergen; ${none} list none.`;
}

/* ---------- Compare: tick two tiles, then open the pop-up ---------- */

function bindCompare() {
  const dialog = $('compare-dialog');
  wireDialog(dialog, 'cmp-panel', $('cmp-close'), () => {
    destroyChart('cmpRing'); destroyChart('cmpHeat');
    state.lastCmp = null;
    ($('tray').hidden ? state.opener : $('tray-go'))?.focus();
  });
  $('cmp-swap').addEventListener('click', () => { state.slots.reverse(); state.lastCmp = null; renderCompare(); announce('Order swapped.'); });
  $('tray-clear').addEventListener('click', () => {
    if (state.pending !== null) { state.pending = null; syncCompare(); announce('Swap cancelled.'); $('tray-go').focus(); }
    else clearPicks();
  });
  [0, 1].forEach((s) => $(`swap-${s}`).addEventListener('click', () => { replaceSlot(s, state.pending); $('tray-go').focus(); }));
  $('tray-go').addEventListener('click', openCompare);
}

function openCompare() {
  if (state.slots.includes(null)) return;
  const dialog = $('compare-dialog');
  if (dialog.open) return;
  if ($('product-dialog').open) $('product-dialog').close();
  openDialog(dialog, 'cmp-panel');
  renderCompare();
  $('cmp-title').focus({ preventScroll: true });
}

function clearPicks() {
  state.slots = [null, null]; state.lastCmp = null;
  if ($('compare-dialog').open) closeDialog($('compare-dialog'), 'cmp-panel');
  syncCompare();
}

/* Two products at most. Once two are ticked, every other box is disabled until one is unticked. */
/* Two products at most: a third one replaces whichever of the two the person chooses. */
function replaceSlot(slot, index) {
  const was = state.aisle[state.slots[slot]].name;
  state.slots[slot] = index; state.pending = null; state.lastCmp = null;
  syncCompare();
  announce(`${state.aisle[index].name} now replaces ${was}.`);
}

function togglePick(index) {
  const at = state.slots.indexOf(index);
  if (at !== -1) state.slots[at] = null;
  else if (state.slots[0] === null) state.slots[0] = index;
  else if (state.slots[1] === null) state.slots[1] = index;
  else { state.pending = index; syncCompare(); return; }
  state.pending = null;
  // keep the first slot filled first
  if (state.slots[0] === null && state.slots[1] !== null) state.slots = [state.slots[1], null];
  syncCompare();
}

function syncPickButtons() {
  const full = state.slots[0] !== null && state.slots[1] !== null;
  document.querySelectorAll('.pick-box').forEach((box) => {
    const on = state.slots.includes(Number(box.dataset.index));
    box.checked = on;
    box.disabled = false;
    box.closest('.pick').classList.toggle('is-on', on);
    box.closest('.pick').classList.toggle('is-pending', state.pending === Number(box.dataset.index));
  });
  syncPdCompare(full);
}

/* Product pop-up: pick this one, and see (and open) the comparison with the one ticked before. */
function syncPdCompare(full) {
  const cmp = $('pd-compare'), go = $('pd-compare-go'), note = $('pd-cmp-note');
  if (!cmp) return;
  const cur = state.index;
  const on = state.slots.includes(cur);
  const others = state.slots.filter((v) => v !== null && v !== cur);
  const other = others.length ? state.aisle[others[0]] : null;
  cmp.setAttribute('aria-pressed', String(on));
  cmp.textContent = on ? '✓ Picked (undo)' : 'Pick to compare';
  cmp.disabled = false;
  cmp.hidden = full && !on;
  const r0 = $('pd-replace-0'), r1 = $('pd-replace-1');
  r0.hidden = r1.hidden = true;
  go.hidden = true; go.onclick = null;
  if (on && other) {
    note.textContent = `Also picked: ${other.name}`;
    go.textContent = `Compare with ${other.name}`; go.hidden = false;
    go.onclick = () => openCompare();
  } else if (on) {
    note.textContent = 'Pick one more product to compare it with this one.';
  } else if (other && !full) {
    note.textContent = `Picked before: ${other.name}`;
    go.textContent = `Compare with ${other.name}`; go.hidden = false;
    go.onclick = () => { togglePick(cur); openCompare(); };
  } else if (full) {
    const [x, y] = state.slots.map((v) => state.aisle[v].name);
    note.textContent = `Already picked: ${x} and ${y}. Replace one with this, or compare those two.`;
    [[r0, 0, x], [r1, 1, y]].forEach(([btn, slot, name]) => {
      btn.textContent = `Replace ${name}`; btn.hidden = false;
      btn.onclick = () => replaceSlot(slot, cur);
    });
    go.textContent = `Open ${x} vs ${y}`; go.hidden = false;
    go.onclick = () => openCompare();
  } else {
    note.textContent = 'Pick this, then pick another product.';
  }
}

/* The sticky tray belongs to the main page: it shows only after a tick on a tile, and never behind a pop-up. */
function syncTray() {
  const picked = state.slots.some((v) => v !== null);
  const popupOpen = ['product-dialog', 'compare-dialog', 'insights-dialog'].some((id) => $(id).open);
  const show = state.trayOn && picked && !popupOpen;
  $('tray').hidden = !show;
  document.body.classList.toggle('has-tray', show);
  if (!show) state.pending = null;
  const swapping = show && state.pending !== null;
  $('tray-swap').hidden = !swapping;
  $('tray-text').hidden = swapping;
  $('tray-go').hidden = swapping;
  $('tray-clear').textContent = swapping ? 'Cancel' : 'Clear';
  if (swapping) {
    $('tray-swap-q').textContent = `Replace which with ${state.aisle[state.pending].name}?`;
    [0, 1].forEach((s) => { $(`swap-${s}`).textContent = state.aisle[state.slots[s]].name; });
  }
}

function syncCompare() {
  if (state.pending !== null && state.slots.includes(null)) state.pending = null;
  syncPickButtons();
  const [a, b] = state.slots;
  const names = state.slots.filter((v) => v !== null).map((v) => state.aisle[v].name);
  if (names.length === 0) state.trayOn = false;
  syncTray();
  $('tray-text').textContent = names.length === 2 ? `${names[0]}  vs  ${names[1]}`
    : names.length === 1 ? `${names[0]} · tick one more` : '';
  $('tray-go').disabled = names.length < 2;
  if ($('compare-dialog').open) renderCompare();
  if (a !== null && b !== null) announce(`${state.aisle[a].name} and ${state.aisle[b].name} ticked. Two products picked. Tick a third to swap it in for one of them, or use Compare to open these two side by side.`);
}

function head(p, role) {
  const d = document.createElement('div');
  d.className = 'cmp-head';
  d.dataset.cat = slug(p);
  d.innerHTML = `<span class="tile-art" aria-hidden="true">${artImg(p, true)}</span><div class="cmp-head-text"><span class="cmp-head-role"></span><span class="cmp-head-name"></span><span class="cmp-head-cat"></span></div>`;
  d.querySelector('.cmp-head-role').textContent = role;
  d.querySelector('.cmp-head-name').textContent = p.name;
  d.querySelector('.cmp-head-cat').textContent = `${p.category} shelf`;
  return d;
}

function renderCompare() {
  const [ia, ib] = state.slots;
  const both = ia !== null && ib !== null;
  if (!both) { destroyChart('cmpRing'); destroyChart('cmpHeat'); return; }

  const A = state.aisle[ia], B = state.aisle[ib];
  // charts take the riso ink of each product's illustration; text keeps the category colour
  const ca = darkInk(A);
  const cb = darkInk(B) === ca ? otherInk(B, ca) : darkInk(B);
  const ta0 = catColor(A), tb0 = catColor(B);
  const ra = ingredientsOf(A), rb = ingredientsOf(B);
  const ta = tierShares(ra), tb = tierShares(rb);

  $('cmp-title').textContent = `${A.name} vs ${B.name}`;
  const heads = $('cmp-heads');
  heads.textContent = '';
  heads.append(head(A, 'First product'), head(B, 'Second product'));

  // ring comparison: outer ring = first product, inner ring = second, same five slices in the same order
  ring('cmpRing', 'cmp-ring', {
    labels: TIERS.map((t) => t.label),
    datasets: [
      { label: A.name, data: ta, backgroundColor: TIERS.map((t) => tierFill(ca, t.key)), borderColor: PAPER, borderWidth: 4 },
      { label: B.name, data: tb, backgroundColor: TIERS.map((t) => tierFill(cb, t.key)), borderColor: PAPER, borderWidth: 4 },
    ],
    center: ['vs', ''],
    cutout: '30%',
    tooltip: (c) => ` ${c.dataset.label}: ${c.label} ${c.parsed}%`,
  });
  legend($('cmp-ring-legend'));
  const rt = $('cmp-ring-table');
  rt.tHead.innerHTML = `<tr><th scope="col">Quality group</th><th scope="col">${A.name} (outer ring)</th><th scope="col">${B.name} (inner ring)</th></tr>`;
  rt.tBodies[0].innerHTML = TIERS.map((t, i) => `<tr><th scope="row">${t.label}</th><td>${ta[i]}%</td><td>${tb[i]}%</td></tr>`).join('');
  $('cmp-ring-note').textContent = `Outer ring: ${A.name}. Inner ring: ${B.name}.`;

  // heatmap: how common each allergen is in the dataset, and whether each product lists it
  const ka = new Set(allergenKeys(A)), kb = new Set(allergenKeys(B));
  const maxPct = Math.max(...FILTER_KEYS.map((k) => pct(state.stats.counts[k] || 0)), 1);
  const cols = ['All recipes', A.name, B.name];
  const cells = [];
  FILTER_KEYS.forEach((k) => {
    const share = pct(state.stats.counts[k] || 0);
    const alpha = 0.08 + 0.82 * (share / maxPct);
    cells.push({ x: cols[0], y: k, fill: `rgba(31,33,64,${alpha.toFixed(2)})`, edge: INK, t: `${share}%`, dark: alpha > 0.5, tip: `${share}% of recipes list ${k}` });
    [[A, ka, ca, cols[1]], [B, kb, cb, cols[2]]].forEach(([p, set, c, col]) => {
      const on = set.has(k);
      cells.push({ x: col, y: k, fill: on ? c : 'rgba(251,247,240,0.9)', edge: on ? c : 'rgba(31,33,64,0.25)', t: on ? 'YES' : '–', dark: on, tip: on ? `${p.name} lists ${k}` : `${p.name}: no ${k} listed` });
    });
  });
  heat('cmpHeat', 'cmp-heat', { cols, rows: FILTER_KEYS, cells, rotate: window.innerWidth < 640 ? 40 : 0, rowSize: 12 });
  const ht = $('cmp-heat-table');
  ht.tHead.innerHTML = `<tr><th scope="col">Allergen group</th><th scope="col">Share of all recipes</th><th scope="col">${A.name}</th><th scope="col">${B.name}</th></tr>`;
  ht.tBodies[0].innerHTML = FILTER_KEYS.map((k) => `<tr><th scope="row">${k}</th><td>${pct(state.stats.counts[k] || 0)}%</td><td>${ka.has(k) ? 'Lists it' : 'No'}</td><td>${kb.has(k) ? 'Lists it' : 'No'}</td></tr>`).join('');

  renderVerdict(A, B, ta, tb, ta0, tb0);
  if (canAnimate() && state.lastCmp !== `${ia}-${ib}`) gsap.from('#cmp-heads', { opacity: 0, y: 16, duration: 0.4, clearProps: 'all' });
  state.lastCmp = `${ia}-${ib}`;
}

function renderVerdict(A, B, ta, tb, ca, cb) {
  const avoidHits = (p) => allergenKeys(p).filter((k) => state.avoid.has(k)).length;
  const measures = [
    { label: 'Allergen groups listed', a: allergenKeys(A).length, b: allergenKeys(B).length, better: 'low', fmt: (v) => String(v) },
    { label: 'Whole food share (est.)', a: ta[0], b: tb[0], better: 'high', fmt: (v) => `${v}%` },
    { label: 'Processed share (est.)', a: ta[2], b: tb[2], better: 'low', fmt: (v) => `${v}%` },
    { label: 'Added sugar or salt (est.)', a: ta[3], b: tb[3], better: 'low', fmt: (v) => `${v}%` },
  ];
  if (state.avoid.size) measures.push({ label: 'Allergens you chose to avoid', a: avoidHits(A), b: avoidHits(B), better: 'low', fmt: (v) => String(v) });

  let winsA = 0, winsB = 0;
  const body = $('verdict-table').tBodies[0];
  body.textContent = '';
  $('vt-a').textContent = A.name;
  $('vt-b').textContent = B.name;

  const addRow = (label, va, vb, aheadText, color) => {
    const tr = document.createElement('tr');
    tr.innerHTML = '<th scope="row"></th><td></td><td></td><td class="ahead"></td>';
    tr.children[0].textContent = label;
    tr.children[1].textContent = va;
    tr.children[2].textContent = vb;
    tr.children[3].textContent = aheadText;
    if (color) tr.children[3].style.color = color;
    body.append(tr);
  };

  measures.forEach((m) => {
    let result = 'Even', color = '';
    if (m.a !== m.b) {
      const aWins = m.better === 'low' ? m.a < m.b : m.a > m.b;
      result = aWins ? A.name : B.name; color = aWins ? ca : cb;
      aWins ? winsA++ : winsB++;
    }
    addRow(m.label, m.fmt(m.a), m.fmt(m.b), result, color);
  });
  Object.entries(DIET_LABELS).forEach(([key, [yes]]) => {
    addRow(yes, A.dietary[key] ? 'Yes' : 'No', B.dietary[key] ? 'Yes' : 'No', '–', '');
  });

  const total = measures.length;
  let text;
  if (winsA === winsB) text = `${A.name} and ${B.name} are level on the ${total} measures we can estimate.`;
  else {
    const [w, c, n] = winsA > winsB ? [A.name, winsA, winsB] : [B.name, winsB, winsA];
    text = `${w} comes out ahead on ${c} of ${total} measures${n ? `, ${n === 1 ? 'one goes' : n + ' go'} the other way` : ''}.`;
  }
  $('verdict-summary').textContent = text;
}

init();
