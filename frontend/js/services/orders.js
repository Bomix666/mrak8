import { apiFetch } from './apiClient.js';

const ORDER_ACCESS_KEY = 'mrak8.order-access';
let lastAccess;

export async function createOrder(payload) {
  // payload: { email, phone, first_name, last_name, shipping: {...}, items: [{product_id, size, quantity}], notes }
  // The backend re-validates and re-prices everything — this call cannot
  // change what gets charged even if the request body is edited by hand.
  return apiFetch('/orders/', { method: 'POST', body: payload });
}

export function rememberOrderEmail(orderNumber, email) {
  lastAccess = { orderNumber, email };
  try {
    sessionStorage.setItem(ORDER_ACCESS_KEY, JSON.stringify(lastAccess));
  } catch {
    // The current page can still look up the order with the in-memory value.
  }
}

export async function getOrderStatus(orderNumber) {
  let access = lastAccess;
  try {
    access ??= JSON.parse(sessionStorage.getItem(ORDER_ACCESS_KEY));
  } catch {
    // A standalone order link can still be opened by a signed-in owner.
  }
  const path = `/orders/${encodeURIComponent(orderNumber)}/`;
  if (access?.orderNumber === orderNumber && access.email) {
    return apiFetch(path, { method: 'POST', body: { email: access.email } });
  }
  return apiFetch(path);
}
