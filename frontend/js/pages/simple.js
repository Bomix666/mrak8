import { draftShipping, storeContacts } from './storeTerms.js';
import { STATIC_MODE } from '../config.js';
import { navigate } from '../router.js';
import { rememberOrderEmail } from '../services/orders.js';

const CONTENT = {
  account: {
    label: 'Досье',
    title: 'Мой заказ',
    description: 'Статус заказа MRAK8 по номеру и e-mail.',
    body: `<p>Аккаунт для покупки не нужен. Чтобы открыть досье, введите номер формы из квитанции и e-mail, указанный в протоколе.</p>
           <form data-order-lookup class="lookup-form" novalidate>
             <label class="field"><span>Номер формы</span>
               <input type="text" name="orderNumber" placeholder="MRAK8-XXXXXX" autocomplete="off" autocapitalize="characters" required /></label>
             <label class="field"><span>E-mail</span>
               <input type="email" name="email" autocomplete="email" inputmode="email" required /></label>
             <p class="form-error" data-lookup-error role="alert"></p>
             <button type="submit" class="btn">Открыть досье</button>
           </form>`,
  },
  shipping: {
    label: 'Покупателю',
    title: 'Доставка и возврат',
    description: 'Условия доставки и возврата заказов MRAK8.',
    body: draftShipping,
  },
  contact: {
    label: 'Связь',
    title: 'Контакты',
    description: 'Реквизиты продавца и контакты MRAK8.',
    body: storeContacts,
  },
};

export function makeSimplePage(key) {
  return async function render(view) {
    const testContent={
      account:{...CONTENT.account,body:`<p>Реальных заказов в демонстрационной версии нет. Тест оплаты не создаёт заказ и не сохраняет результат после перезагрузки страницы.</p><a href="/checkout/">Перейти к тестовой оплате</a>`}
    };
    const data = STATIC_MODE ? testContent[key] || CONTENT[key] : CONTENT[key];
    view.innerHTML = `
      <section class="simple page-top" data-theme="paper">
        <p class="mono">${data.label}</p>
        <h1 class="t-h2">${data.title}</h1>
        <div class="simple-body">${data.body}</div>
      </section>
    `;

    const form = view.querySelector('[data-order-lookup]');
    form?.addEventListener('submit', (e) => {
      e.preventDefault();
      const orderNumber = form.elements.orderNumber.value.trim().toUpperCase();
      const email = form.elements.email.value.trim();
      if (!orderNumber || !form.elements.email.validity.valid || !email) {
        view.querySelector('[data-lookup-error]').textContent = 'Введите номер заказа и корректный e-mail.';
        return;
      }
      rememberOrderEmail(orderNumber, email);
      navigate(`/order/${encodeURIComponent(orderNumber)}/`);
    });

    return { title: `${data.title} — MRAK8`, description: data.description };
  };
}
