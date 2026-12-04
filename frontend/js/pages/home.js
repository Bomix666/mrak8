import { getProducts } from '../data/products.js';
import { getEntries } from '../data/journal.js';
import { asset } from '../config.js';
import { picture } from '../utils/media.js';
import { mountRail } from '../components/rail.js';
import { priceHtml } from '../components/productCard.js';
import { mountReveal } from '../utils/scroll.js';
import { esc } from '../utils/format.js';

export async function render(view, { onLeave }) {
  const [products, entries] = await Promise.all([
    getProducts().catch(() => null), getEntries().catch(() => []),
  ]);
  const hero = products?.find(p => p.category === 'zip-hoodie' && p.cutoutFront)
    || products?.find(p => p.category === 'zip-hoodie');
  const railProducts = hero ? [hero, ...products.filter(p => p !== hero)] : products || [];
  const productUrl = hero ? `/product/${esc(hero.slug)}/` : '/shop/';
  const tileSizes = '(max-width: 760px) 46vw, (max-width: 1450px) 23vw, 320px';
  view.innerHTML = `
    <section class="showroom showroom-night" data-theme="dark" aria-labelledby="showroom-title">
      <div class="showroom-intro"><div><p class="mono">MRAK8 / Цифровая витрина</p><h1 id="showroom-title">НЕ ДИЗАЙНЕР</h1></div><a class="link" href="/shop/">Весь каталог</a></div>
      <div class="showroom-word" aria-hidden="true">MRAK8</div>
      <div class="showroom-rail" data-rail-root></div>
    </section>
    <section class="campaign-cut" data-theme="dark" aria-labelledby="campaign-title"><div class="campaign-caption"><p class="mono">MRAK8 / Съёмка на улице</p><h2 id="campaign-title">ПОСЛЕ<br>ТЕМНОТЫ<span>↗</span></h2><a class="link" href="/journal/">Открыть журнал</a></div><a class="campaign-image" href="/journal/" aria-label="Ночная съёмка MRAK8 — открыть журнал"><img src="${asset('group-wide-1400.webp')}" alt="Трое друзей на ночной съёмке MRAK8" width="1400" height="634" loading="lazy"></a></section>
    <section class="night-selection" id="night-selection" data-theme="dark" aria-labelledby="selection-title">
      <div class="night-section-head"><h2 id="selection-title">Из каталога</h2><a class="link" href="/shop/">Весь каталог</a></div>
      ${products?.length ? `<div class="night-products">${products.slice(0,3).map(p=>{
        const image = p.cutoutFront || p.images?.[0];
        return `<article class="night-product" data-reveal><a class="night-product-image" href="/product/${esc(p.slug)}/">${image ? picture(image,{alt:p.name,sizes:tileSizes}) : `<span>${esc(p.name)}</span>`}<span class="mono">${esc(p.color)} <span aria-hidden="true">↗</span></span></a><div class="night-product-info"><h3><a href="/product/${esc(p.slug)}/">${esc(p.name)}</a></h3><span>${priceHtml(p)}</span></div></article>`;
      }).join('')}${hero ? `<a class="night-detail" href="${productUrl}"><img src="${asset('studio-hood.webp')}" alt="Посадка худи и вышивка на капюшоне" loading="lazy"><span class="mono">Детали худи <span aria-hidden="true">↗</span></span></a>` : ''}</div>` : `<p class="lede">${products ? 'Новые вещи скоро появятся здесь.' : 'Каталог временно недоступен. Попробуй открыть его позже.'}</p>`}
    </section>
    <section class="night-editorial" data-theme="dark" aria-labelledby="editorial-title"><div class="night-section-head"><h2 id="editorial-title">Люди. Без декораций.</h2><a class="link" href="/journal/">Весь журнал</a></div><div class="night-stories">${entries.filter(e=>e.cover).slice(0,2).map(e=>`<a class="night-story" href="/journal/${esc(e.slug)}/">${picture(e.cover,{alt:e.title,sizes:'(max-width:760px) 46vw, 45vw'})}<div><span class="mono">${esc(e.kindLabel || 'Journal')}</span><h3>${esc(e.title)} <span aria-hidden="true">↗</span></h3></div></a>`).join('') || `<a class="link" href="/journal/">Открыть истории MRAK8</a>`}</div></section>
    <section class="print-statement" data-theme="dark" aria-labelledby="print-title"><div class="print-copy"><p class="mono">${hero ? esc(hero.code) : 'MRAK8'} / Текст на спине</p><h2 id="print-title">NO<br>EMOTIONAL<br>CONTRABAND</h2><p class="print-note">Принт на груди. Вышивка на капюшоне.<br>Три строки на спине.</p><a class="btn" href="${productUrl}">Рассмотреть вещь <span aria-hidden="true">↗</span></a></div><a class="print-object" href="${productUrl}" aria-label="Посмотреть худи со спины">${hero?.cutoutBack ? picture(hero.cutoutBack,{alt:'Зип-худи MRAK8 со спины',sizes:'(max-width:760px) 90vw, 50vw'}) : `<img src="${asset('flat-back-800.webp')}" alt="Зип-худи MRAK8 со спины" loading="lazy">`}</a></section>`;
  const railRoot = view.querySelector('[data-rail-root]');
  if (!mountRail(railRoot, railProducts)) {
    railRoot.innerHTML = `<div class="showroom-still"><img src="${asset('flat-front-800.webp')}" alt="Зип-худи MRAK8"><p class="mono">${products ? 'Витрина собирается' : 'Каталог временно недоступен'}</p><a class="link" href="/shop/">В каталог</a></div>`;
  }
  onLeave(mountReveal(view));
  return {title:'MRAK8 — НЕ ДИЗАЙНЕР',description:'Независимый бренд одежды MRAK8. Одежда, люди и город после полуночи.'};
}
