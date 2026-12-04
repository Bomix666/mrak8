import { getCart } from '../state/cart.js';
import { formatPrice, esc } from '../utils/format.js';

// A local UI simulation: no payment provider, order API, card fields or customer fields.
export async function renderDemoCheckout(view) {
  const cart = getCart();
  if (!cart.items.length) {
    view.innerHTML = `<section class="state" data-theme="paper"><p class="mono">Тестовый режим</p><h1>Корзина пуста</h1><p>Добавьте вещь и размер, чтобы проверить сценарий оплаты. Деньги не списываются.</p><a class="btn" href="/shop/">В каталог</a></section>`;
    return {title:'Тестовая оплата — MRAK8',description:'Демонстрация оплаты без списаний.'};
  }
  const items = cart.items.map(i => ({name:i.name, size:i.size, qty:i.qty, price:i.price}));
  view.innerHTML = `<section class="demo-checkout page-top" data-theme="paper"><header><p class="mono">Демонстрация / Без списания денег</p><h1>ТЕСТОВАЯ<br>ОПЛАТА</h1><p class="lede">Проверьте путь от корзины до результата. Реальный заказ и платёж не создаются.</p></header><div class="demo-layout"><div class="demo-flow"><div class="demo-banner">Это имитация оплаты в браузере, а не тестовый шлюз банка. Данные карты, имя, телефон и адрес не запрашиваются.</div><div data-demo-stage><form data-demo-form><label class="demo-ack"><input type="checkbox" required name="ack"><span>Я понимаю, что это демонстрация без покупки и списания денег. <a href="/test-terms/" target="_blank" rel="noopener">Условия теста</a></span></label><p class="form-error" data-demo-error role="alert"></p><button class="btn" type="submit">Перейти к тестовой оплате ↗</button></form></div><nav class="demo-doc-links" aria-label="Документы тестового режима"><a href="/privacy/">Данные и хранение</a><a href="/legal/">Документы и статус запуска</a></nav></div><aside class="demo-summary"><h2>Состав теста</h2><ul>${items.map(i=>`<li><div><strong>${esc(i.name)}</strong><p class="mono">${esc(i.size)} × ${i.qty}</p></div><span>${formatPrice(i.price*i.qty)}</span></li>`).join('')}</ul><div class="demo-total"><span>Демонстрационная сумма</span><strong>${formatPrice(cart.total)}</strong></div><p>Цены и остатки в витрине демонстрационные. К оплате: 0 ₽. Доставка и резерв товара не оформляются.</p></aside></div></section>`;
  const stage = view.querySelector('[data-demo-stage]');
  view.querySelector('[data-demo-form]').addEventListener('submit',e=>{
    e.preventDefault();
    const form=e.currentTarget;
    if (!form.elements.ack.checked) { view.querySelector('[data-demo-error]').textContent='Подтвердите, что понимаете тестовый характер операции.';return; }
    payment();
  });
  function payment() {
    stage.innerHTML = `<div class="demo-payment"><p class="mono">Тестовый платёж / Сценарий</p><h2>Выберите результат</h2><p>Ни один вариант не обращается в банк и не списывает деньги.</p><div class="demo-actions"><button class="btn" data-result="success">Успешная оплата</button><button class="btn btn--ghost" data-result="failure">Отказ оплаты</button><button class="btn btn--ghost" data-result="cancel">Отмена</button></div></div>`;
    stage.querySelectorAll('[data-result]').forEach(b=>b.addEventListener('click',()=>result(b.dataset.result)));
  }
  function result(state) {
    const copy={success:['Тест пройден','Показан сценарий успешной оплаты. Деньги не списаны, заказ не создан. Это не кассовый чек и не подтверждение покупки.'],failure:['Тест: оплата отклонена','Показан сценарий отказа. Деньги не списаны. Можно повторить тест.'],cancel:['Тест: оплата отменена','Показан сценарий отмены. Деньги не списаны. Корзина сохранена.']}[state];
    stage.innerHTML=`<div class="demo-result" role="status" tabindex="-1"><p class="mono">Только демонстрация</p><h2>${copy[0]}</h2><p>${copy[1]}</p><p>Результат существует только на этой странице и исчезнет после перезагрузки. Корзина не очищается.</p><div class="demo-actions"><button class="btn" data-retry>Повторить тест</button><a class="link" href="/shop/">В каталог</a></div></div>`;
    stage.querySelector('[data-retry]').addEventListener('click',payment);
    stage.querySelector('[role=status]').focus({preventScroll:true});
  }
  return {title:'Тестовая оплата — MRAK8',description:'Демонстрация оплаты без списания денег и сбора данных покупателя.'};
}
