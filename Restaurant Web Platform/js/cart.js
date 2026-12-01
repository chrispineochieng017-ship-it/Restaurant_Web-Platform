import { cartSubtotal, escapeHTML, formatKES, getCart, getMenu, notify, saveCart, handleImageFallback } from "./utils.js";
import { bindImageFallbacks } from "./components.js";

const root = document.querySelector("#cart-content");
const deliveryFee = 250;

function render(cart, items) {
  const validCart = cart.filter((line) => items.some((item) => item.id === line.id));
  if (validCart.length !== cart.length) {
    notify("Some dishes were removed from your cart because they are no longer on the menu.", "error");
    saveCart(validCart);
    cart = validCart;
  }
  if (!cart.length) {
    root.innerHTML = '<div class="empty-state"><span class="eyebrow">A little room for something delicious</span><h2>Your cart is empty.</h2><p>Browse the menu and add a Kenyan favourite to get started.</p><a class="button button--green" href="menu.html">Explore the menu <span aria-hidden="true">→</span></a></div>';
    return;
  }
  const subtotal = cartSubtotal(cart, items);
  root.innerHTML = `<div class="cart-layout"><div><div class="section-heading"><div><p class="eyebrow">Your selection</p><h2>Good things, <em>gathered.</em></h2></div></div><div class="cart-list">${cart.map((line, index) => {
    const item = items.find((entry) => entry.id === line.id);
    return `<article class="cart-line"><img src="${escapeHTML(item.image || "./assets/food-fallback.svg")}" alt="${escapeHTML(item.name)}"><div><h3>${escapeHTML(item.name)}</h3><p>${formatKES(item.price)} each${line.instructions ? `<br>Note: ${escapeHTML(line.instructions)}` : ""}</p></div><div class="cart-line-controls" aria-label="Quantity for ${escapeHTML(item.name)}"><button type="button" data-action="decrease" data-index="${index}" aria-label="Decrease quantity">−</button><output>${line.quantity}</output><button type="button" data-action="increase" data-index="${index}" aria-label="Increase quantity">+</button></div><div class="cart-line-total">${formatKES(item.price * line.quantity)}<button type="button" class="remove-line" data-action="remove" data-index="${index}">Remove</button></div></article>`;
  }).join("")}</div><div class="cart-actions"><a class="text-link" href="menu.html">← Continue browsing</a><button type="button" class="link-button" id="clear-cart">Clear cart</button></div></div><aside class="cart-summary"><p class="eyebrow">Order summary</p><h2>Almost there.</h2><div class="summary-row"><span>Subtotal</span><strong>${formatKES(subtotal)}</strong></div><div class="summary-row"><span>Estimated delivery</span><strong>${formatKES(deliveryFee)}</strong></div><div class="summary-row summary-row--total"><span>Total estimate</span><strong>${formatKES(subtotal + deliveryFee)}</strong></div><p class="summary-note">Delivery fee is a sample estimate and may change at checkout.</p><a class="button button--green" href="checkout.html">Continue to checkout <span aria-hidden="true">→</span></a></aside></div>`;
  bindImageFallbacks(root);
  root.querySelector(".cart-list").addEventListener("click", (event) => {
    const button = event.target.closest("[data-action]");
    if (!button) return;
    const index = Number(button.dataset.index);
    const next = getCart();
    if (!next[index]) return;
    if (button.dataset.action === "increase") next[index].quantity = Math.min(99, next[index].quantity + 1);
    if (button.dataset.action === "decrease") next[index].quantity -= 1;
    if (button.dataset.action === "remove" || next[index].quantity <= 0) next.splice(index, 1);
    saveCart(next);
    render(next, items);
  });
  root.querySelector("#clear-cart").addEventListener("click", () => {
    if (!window.confirm("Clear all dishes from your cart?")) return;
    saveCart([]);
    render([], items);
    notify("Your cart has been cleared.");
  });
}

try {
  const items = await getMenu();
  render(getCart(), items);
} catch (error) {
  root.innerHTML = '<div class="empty-state"><h2>We could not load your cart.</h2><p>Please refresh this page.</p></div>';
}
