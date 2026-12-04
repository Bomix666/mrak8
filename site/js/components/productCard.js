import { formatPrice, esc } from '../utils/format.js';
import { picture } from '../utils/media.js';
import { isDropPending } from '../data/products.js';

/** Typographic tile for a product with no photography uploaded yet. */
export function noPhoto(product) {
  return `<div class="no-photo"><span>${esc(product.code)}</span><strong>${esc(product.name)}</strong><span>Фото готовится</span></div>`;
}

export function priceHtml(product) {
  return `${formatPrice(product.price)}${
    product.originalPrice ? ` <s class="price-was">${formatPrice(product.originalPrice)}</s>` : ''
  }`;
}

export function renderProductCard(product, {
  catalogue = false,
  sizes = catalogue ? '(max-width: 760px) 46vw, (max-width: 1440px) 24vw, 320px' : '(max-width: 720px) 100vw, 50vw',
  feature = false,
} = {}) {
  const [firstView, secondView] = product.images;
  const cutout = catalogue && product.cutoutFront;
  const front = cutout || firstView;
  const photoBack = product.category === 'hats' ? product.images.find((image) => image.angle === 'back') : secondView;
  const back = cutout ? product.cutoutBack : photoBack;
  const pending = isDropPending(product);
  const soldOut = !pending && product.units <= 0;

  return `
    <article class="product-card ${feature ? 'product-card--feature' : ''} ${cutout ? 'product-card--cutout' : ''}" data-reveal>
      <a class="product-card-media media" href="/product/${esc(product.slug)}/" aria-label="${esc(product.name)}">
        ${front ? picture(front, { alt: front.alt || product.name, sizes, cls: 'product-card-img is-front' }) : noPhoto(product)}
        ${back ? picture(back, { alt: '', sizes, cls: 'product-card-img is-back' }) : ''}
        <span class="product-card-tags mono">
          ${product.new ? `<span class="tag">${catalogue ? 'Новинка' : 'New'}</span>` : ''}
          ${pending ? '<span class="tag tag--drop">Дроп скоро</span>' : ''}
          ${soldOut ? `<span class="tag tag--out">${catalogue ? 'Нет в наличии' : 'Sold out'}</span>` : ''}
        </span>
      </a>
      <div class="product-card-info">
        <div class="product-card-row">
          <h3 class="product-card-name"><a href="/product/${esc(product.slug)}/">${esc(product.name)}</a></h3>
          <span class="product-card-price">${priceHtml(product)}</span>
        </div>
        <div class="product-card-row mono">
          <span>${esc(product.code)} / ${esc(product.color)}</span>
          <span class="size-run" aria-label="Размеры в наличии">
            ${product.sizes
              .map((s) => `<span class="${!soldOut && s.quantity > 0 ? '' : 'is-out'}">${esc(s.size)}</span>`)
              .join('')}
          </span>
        </div>
      </div>
    </article>
  `;
}
