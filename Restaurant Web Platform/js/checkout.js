import { cartSubtotal, createReference, escapeHTML, formatKES, getCart, getMenu, notify, readStore, saveCart, STORAGE_KEYS, writeStore } from "./utils.js";
import { simulatePayment } from "./payment.js";

const root = document.querySelector("#checkout-content");
const deliveryFee = 250;
const counties = ["Baringo", "Bomet", "Bungoma", "Busia", "Elgeyo-Marakwet", "Embu", "Garissa", "Homa Bay", "Isiolo", "Kajiado", "Kakamega", "Kericho", "Kiambu", "Kilifi", "Kirinyaga", "Kisii", "Kisumu", "Kitui", "Kwale", "Laikipia", "Lamu", "Machakos", "Makueni", "Mandera", "Marsabit", "Meru", "Migori", "Mombasa", "Murang'a", "Nairobi", "Nakuru", "Nandi", "Narok", "Nyamira", "Nyandarua", "Nyeri", "Samburu", "Siaya", "Taita-Taveta", "Tana River", "Tharaka-Nithi", "Trans Nzoia", "Turkana", "Uasin Gishu", "Vihiga", "Wajir", "West Pokot"];

function renderForm(cart, items) {
  const subtotal = cartSubtotal(cart, items);
  const lines = cart.map((line) => {
    const item = items.find((entry) => entry.id === line.id);
    return `<li><span>${line.quantity} × ${escapeHTML(item.name)}</span><strong>${formatKES(item.price * line.quantity)}</strong></li>`;
  }).join("");
  root.innerHTML = `<div class="checkout-layout"><div>
    <div class="checkout-heading"><p class="eyebrow">A few details, then dinner</p><h2>Where should we bring it?</h2><p class="muted small">Ordering is a demonstration only. No order is sent to a restaurant server.</p></div>
    <form class="checkout-form" id="checkout-form" novalidate>
      <section class="form-section"><h3>How would you like your meal?</h3><div class="choice-grid">
        <label class="choice-card"><input type="radio" name="fulfillment" value="delivery" checked><span><strong>Home delivery</strong><small>Sample delivery fee: ${formatKES(deliveryFee)}</small></span></label>
        <label class="choice-card"><input type="radio" name="fulfillment" value="collection"><span><strong>Restaurant collection</strong><small>Pick up from the restaurant</small></span></label>
      </div></section>
      <section class="form-section"><h3>Your details</h3><div class="form-grid">
        <label class="field field--full">Full name<input name="name" autocomplete="name" required minlength="2" maxlength="80"></label>
        <label class="field">Phone number<input name="phone" type="tel" autocomplete="tel" required pattern=".{7,20}" title="Enter a phone number 7 to 20 characters long."></label>
        <label class="field">Email address<input name="email" type="email" autocomplete="email" required></label>
      </div></section>
      <section class="form-section" id="delivery-section"><h3>Delivery address</h3><div class="form-grid">
        <label class="field">County<select name="county"><option value="">Select county</option>${counties.map((county) => `<option>${escapeHTML(county)}</option>`).join("")}</select></label>
        <label class="field">Town or estate<input name="town" autocomplete="address-level2" maxlength="100"></label>
        <label class="field field--full">Street or building<input name="street" autocomplete="street-address" maxlength="160"></label>
        <label class="field field--full">Delivery instructions <span class="optional">(optional)</span><textarea name="deliveryInstructions" rows="2" maxlength="350"></textarea></label>
      </div></section>
      <section class="form-section"><h3>Payment preference</h3><div class="choice-grid">
        <label class="choice-card"><input type="radio" name="payment" value="mpesa" checked><span><strong>M-Pesa (demo)</strong><small>No PIN is requested; no real STK Push</small></span></label>
        <label class="choice-card"><input type="radio" name="payment" value="cash"><span><strong>Cash on delivery</strong><small>Demonstration payment option</small></span></label>
        <label class="choice-card"><input type="radio" name="payment" value="restaurant"><span><strong>Pay at restaurant</strong><small>For collection or in-person payment</small></span></label>
      </div><div class="payment-notice" id="payment-notice"><strong>Safe demo:</strong> No M-Pesa PIN is needed. This website does not initiate a real STK Push. A future Daraja connection must run through a secure backend.</div></section>
      <button class="button button--green button--wide" type="submit">Place demonstration order <span aria-hidden="true">→</span></button>
    </form>
  </div><aside class="cart-summary"><p class="eyebrow">Your order</p><h2>Order summary.</h2><ul class="checkout-summary-list">${lines}</ul><div class="summary-row"><span>Subtotal</span><strong>${formatKES(subtotal)}</strong></div><div class="summary-row"><span>Delivery</span><strong id="checkout-delivery">${formatKES(deliveryFee)}</strong></div><div class="summary-row summary-row--total"><span>Total</span><strong id="checkout-total">${formatKES(subtotal + deliveryFee)}</strong></div><p class="summary-note">All menu prices and delivery fees are sample values.</p></aside></div>`;
  const form = root.querySelector("#checkout-form");
  const deliveryFields = root.querySelectorAll("#delivery-section select, #delivery-section input");
  const setFulfillment = () => {
    const collection = form.elements.fulfillment.value === "collection";
    root.querySelector("#delivery-section").hidden = collection;
    deliveryFields.forEach((field) => { field.required = !collection && field.name !== "street" ? true : !collection; });
    const fee = collection ? 0 : deliveryFee;
    root.querySelector("#checkout-delivery").textContent = formatKES(fee);
    root.querySelector("#checkout-total").textContent = formatKES(subtotal + fee);
    if (collection) form.elements.payment.value = "restaurant";
  };
  form.querySelectorAll('input[name="fulfillment"]').forEach((input) => input.addEventListener("change", setFulfillment));
  form.querySelectorAll('input[name="payment"]').forEach((input) => input.addEventListener("change", () => {
    root.querySelector("#payment-notice").innerHTML = input.value === "mpesa"
      ? "<strong>Safe demo:</strong> No M-Pesa PIN is needed. This website does not initiate a real STK Push. A future Daraja connection must run through a secure backend."
      : `<strong>Demonstration:</strong> ${input.value === "cash" ? "Cash on delivery" : "Pay at restaurant"} is recorded as a simulated preference.`;
  }));
  setFulfillment();
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const values = Object.fromEntries(new FormData(form).entries());
    if (values.phone.replace(/\D/g, "").length < 7 || values.phone.replace(/\D/g, "").length > 15) {
      form.elements.phone.setCustomValidity("Enter a phone number containing 7 to 15 digits.");
      form.elements.phone.reportValidity();
      form.elements.phone.setCustomValidity("");
      return;
    }
    if (values.fulfillment === "delivery" && (!values.county || !values.town || !values.street)) {
      notify("Please complete your delivery county, town and street.", "error");
      return;
    }
    const payment = simulatePayment(values.payment);
    const order = {
      reference: createReference("TK"),
      createdAt: new Date().toISOString(),
      status: "pending",
      paymentStatus: payment.status,
      paymentMethod: values.payment,
      fulfillment: values.fulfillment,
      customer: { name: values.name.trim(), phone: values.phone.trim(), email: values.email.trim() },
      address: values.fulfillment === "delivery" ? { county: values.county, town: values.town.trim(), street: values.street.trim(), instructions: values.deliveryInstructions.trim() } : null,
      items: cart.map((line) => ({ ...line, name: items.find((item) => item.id === line.id).name, price: items.find((item) => item.id === line.id).price })),
      subtotal,
      deliveryFee: values.fulfillment === "delivery" ? deliveryFee : 0,
      total: subtotal + (values.fulfillment === "delivery" ? deliveryFee : 0)
    };
    const orders = readStore(STORAGE_KEYS.orders, []);
    orders.unshift(order);
    if (!writeStore(STORAGE_KEYS.orders, orders)) return;
    saveCart([]);
    root.innerHTML = `<div class="confirmation-card"><span class="confirmation-mark" aria-hidden="true">✓</span><p class="eyebrow">Demonstration order recorded locally</p><h2>Thank you, ${escapeHTML(order.customer.name.split(" ")[0])}.</h2><p>Your demo order has not been sent to a restaurant server. Keep this reference for this browser session.</p><span class="confirmation-ref">${escapeHTML(order.reference)}</span><p><strong>Payment status:</strong> ${escapeHTML(payment.status)}</p><p class="muted small">${escapeHTML(payment.message)}</p><div class="hero-actions" style="justify-content:center"><a class="button button--green" href="menu.html">Back to the menu</a><a class="button button--outline" href="admin.html">View admin demo</a></div></div>`;
  });
}

try {
  const [items, cart] = await Promise.all([getMenu(), Promise.resolve(getCart())]);
  if (!cart.length) {
    root.innerHTML = '<div class="empty-state"><span class="eyebrow">Nothing to check out</span><h2>Your cart is empty.</h2><p>Choose something delicious from our sample menu first.</p><a class="button button--green" href="menu.html">Browse the menu</a></div>';
  } else {
    const valid = cart.filter((line) => items.some((item) => item.id === line.id));
    if (!valid.length) {
      root.innerHTML = '<div class="empty-state"><h2>Your cart items are no longer available.</h2><a class="button button--green" href="menu.html">Browse the menu</a></div>';
      saveCart([]);
    } else {
      renderForm(valid, items);
    }
  }
} catch (error) {
  root.innerHTML = '<div class="empty-state"><h2>Checkout could not be loaded.</h2><p>Please refresh this page.</p></div>';
}
