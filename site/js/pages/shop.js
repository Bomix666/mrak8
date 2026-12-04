import { getProducts, getCategories } from '../data/products.js';
import { renderProductGrid } from '../components/productGrid.js';
import { mountReveal } from '../utils/scroll.js';
import { esc, pad, plural } from '../utils/format.js';
import { replaceUrl } from '../router.js';
import { asset } from '../config.js';

function hatsPreview() {
  return `<section class="hats-preview" aria-labelledby="hats-title"><div class="hats-cover"><span class="mono">MRAK8 / Шапки</span><strong aria-hidden="true">FOUR<br>SEASONES</strong><span class="mono">Фотографии готовятся</span></div><div class="hats-info"><p class="mono">Новая коллекция / В подготовке</p><h2 id="hats-title">FOUR SEASONES</h2><p>Коллекция шапок MRAK8. Название пока рабочее.</p><p class="hats-note">Фотографии и модели появятся позже. Цены и дата старта пока не объявлены.</p><span class="hats-status">Скоро в каталоге</span></div></section>`;
}

function hatsCampaign() {
  return `
    <section class="hats-drop" aria-labelledby="hats-drop-title">
      <div class="hats-drop-title">
        <p class="mono">Коллекция шапок MRAK8</p>
        <h2 id="hats-drop-title">FOUR<br>SEASONES</h2>
      </div>
      <img src="${asset('mrak8-hats-editorial-v2.webp')}" alt="Чёрная вязаная шапка MRAK8 на модели в бетонном подъезде" decoding="async" fetchpriority="high">
    </section>`;
}

const SORTS = {
  new: { label: 'Сначала новые', compare: null }, // API order: newest first
  'price-asc': { label: 'Цена: по возрастанию', compare: (a, b) => a.price - b.price },
  'price-desc': { label: 'Цена: по убыванию', compare: (a, b) => b.price - a.price },
};

export async function render(view, { query, onLeave }) {
  // One request for the whole catalogue; filtering and sorting happen here
  // so switching a filter is instant (see CATALOGUE_LIMIT in data/products.js).
  const [products, categories] = await Promise.all([getProducts(), getCategories()]);

  const productCategories = new Set(products.map((product) => product.category));
  const showHatsPreview = !productCategories.has('hats');
  const stocked = categories.filter((category) => productCategories.has(category.slug));
  if (!stocked.some((category) => category.slug === 'hats')) {
    stocked.push({ slug: 'hats', name: 'Шапки' });
  }
  let category = stocked.some((c) => c.slug === query.category) ? query.category : 'all';
  let sort = SORTS[query.sort] ? query.sort : 'new';

  view.innerHTML = `
    <div data-theme="dark" class="shop">
      <header class="page-head page-top">
        <h1>Каталог</h1>
        <p class="mono" data-shop-count aria-live="polite"></p>
      </header>

      <div class="shop-tools">
        <div class="filter-bar" role="group" aria-label="Категория">
          <button class="chip" data-filter="all">Все</button>
          ${stocked.map((c) => `<button class="chip" data-filter="${esc(c.slug)}">${esc(c.name)}</button>`).join('')}
        </div>
        <label class="sort mono">
          <span>Сортировка</span>
          <select data-sort>
            ${Object.entries(SORTS).map(([key, s]) => `<option value="${key}">${s.label}</option>`).join('')}
          </select>
        </label>
      </div>

      <div class="shop-grid" data-shop-grid></div>
    </div>
  `;

  const grid = view.querySelector('[data-shop-grid]');
  const countEl = view.querySelector('[data-shop-count]');
  const sortEl = view.querySelector('[data-sort]');
  let stopReveal = () => {};
  onLeave(() => stopReveal());

  function paint() {
    const shown = products.filter((p) => category === 'all' || p.category === category);
    if (SORTS[sort].compare) shown.sort(SORTS[sort].compare);

    const previewOnly = category === 'hats' && showHatsPreview;
    const showCampaign = category === 'hats' && !showHatsPreview;
    const cards = renderProductGrid(shown, {
      catalogue: true,
      empty: 'Каталог пока пуст. Новые вещи появятся здесь.',
    });
    grid.innerHTML = previewOnly ? hatsPreview() : (showCampaign ? hatsCampaign() : '') + cards;
    if (category === 'all' && showHatsPreview) grid.insertAdjacentHTML('beforeend', hatsPreview());
    sortEl.closest('.sort').hidden = previewOnly;
    countEl.textContent = previewOnly ? 'FOUR SEASONES / Скоро' : `${pad(shown.length)} ${plural(shown.length, ['позиция', 'позиции', 'позиций'])}`;
    view.querySelectorAll('[data-filter]').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.filter === category));
    });
    sortEl.value = sort;

    stopReveal();
    stopReveal = mountReveal(grid);

    // Keep the URL shareable without adding history entries per click.
    const params = new URLSearchParams();
    if (category !== 'all') params.set('category', category);
    if (sort !== 'new') params.set('sort', sort);
    replaceUrl(`/shop/${params.size ? `?${params}` : ''}`);
  }

  view.querySelectorAll('[data-filter]').forEach((btn) =>
    btn.addEventListener('click', () => {
      category = btn.dataset.filter;
      paint();
    })
  );
  sortEl.addEventListener('change', () => {
    sort = sortEl.value;
    paint();
  });

  paint();

  return { title: 'Каталог — MRAK8', description: 'Каталог MRAK8: вещи в наличии, размеры и цены.' };
}
