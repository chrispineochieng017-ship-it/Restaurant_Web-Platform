import { escapeHTML, formatKES, getCart, saveCart, notify } from "./utils.js";

const boundRoots = new WeakSet();

export function foodCard(item) {
  const unavailable = !item.available;
  return `<article class="food-card">
    <a class="food-card-image" href="food.html?id=${encodeURIComponent(item.id)}" aria-label="View ${escapeHTML(item.name)} details">
      <img src="${escapeHTML(item.image || "./assets/food-fallback.svg")}" alt="${escapeHTML(item.name)}" loading="lazy">
      ${item.featured ? '<span class="food-badge">Kitchen favourite</span>' : ""}
      ${unavailable ? '<span class="food-badge food-badge--unavailable">Unavailable</span>' : ""}
    </a>
    <div class="food-card-body">
      <p class="food-card-category">${escapeHTML(item.category)}</p>
      <h3 class="food-card-title"><a href="food.html?id=${encodeURIComponent(item.id)}">${escapeHTML(item.name)}</a></h3>
      <p class="food-card-description">${escapeHTML(item.description)}</p>
      <div class="food-card-foot"><span class="food-price">${formatKES(item.price)}</span><button class="card-add" type="button" data-add-id="${escapeHTML(item.id)}" aria-label="Add ${escapeHTML(item.name)} to cart" ${unavailable ? "disabled" : ""}>+</button></div>
    </div>
  </article>`;
}

export function bindFoodActions(root, items) {
  if (boundRoots.has(root)) return;
  boundRoots.add(root);
  root.querySelectorAll("img").forEach((image) => {
    image.addEventListener("error", () => {
      image.src = "./assets/food-fallback.svg";
    }, { once: true });
  });
  root.addEventListener("click", (event) => {
    const button = event.target.closest("[data-add-id]");
    if (!button || button.disabled) return;
    const item = items.find((entry) => entry.id === button.dataset.addId);
    if (!item || !item.available) {
      notify("This dish is currently unavailable.", "error");
      return;
    }
    const cart = getCart();
    const existing = cart.find((line) => line.id === item.id && !line.instructions);
    if (existing) existing.quantity += 1;
    else cart.push({ id: item.id, quantity: 1, instructions: "" });
    saveCart(cart);
    notify(`${item.name} added to your cart.`);
  });
}

export function bindImageFallbacks(root) {
  root.querySelectorAll("img").forEach((image) => {
    image.addEventListener("error", () => {
      image.src = "./assets/food-fallback.svg";
    }, { once: true });
  });
}
