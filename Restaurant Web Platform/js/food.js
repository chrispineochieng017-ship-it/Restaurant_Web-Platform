import { getMenu, getCart, saveCart, notify, formatKES, escapeHTML, STORAGE_KEYS, readStore } from "./utils.js";
import { bindFoodActions, bindImageFallbacks, foodCard } from "./components.js";

const id = new URLSearchParams(location.search).get("id");
const root = document.querySelector(".food-detail-section");
const quantityOutput = () => document.querySelector("#food-quantity");

try {
  const baseItems = await getMenu();
  const saved = readStore(STORAGE_KEYS.menu, null);
  const items = Array.isArray(saved) ? saved : baseItems;
  const item = items.find((entry) => entry.id === id);
  if (!item) {
    root.innerHTML = '<div class="container empty-state"><span class="eyebrow">Dish not found</span><h2>We couldn’t find that dish.</h2><p>It may have been removed from the sample menu.</p><a class="button button--green" href="menu.html">Back to the menu</a></div>';
  } else {
    document.title = `${item.name} | Taste of Kenya`;
    document.querySelector("#food-breadcrumb").textContent = item.name;
    root.innerHTML = `<div class="container food-detail">
      <div class="food-detail-image"><img src="${escapeHTML(item.image || "./assets/food-fallback.svg")}" alt="${escapeHTML(item.name)}"></div>
      <div class="food-detail-copy">
        <p class="eyebrow">${escapeHTML(item.category)}</p><h1>${escapeHTML(item.name)}</h1>
        <p class="food-description">${escapeHTML(item.description)}</p>
        <span class="food-price">${formatKES(item.price)}</span>
        <div class="food-meta"><span>◷ &nbsp;About ${Number(item.prepMinutes) || 15} min</span><span>${item.available ? "● Available today" : "● Currently unavailable"}</span></div>
        <h3>Made with</h3><ul class="ingredient-list">${(item.ingredients || []).map((ingredient) => `<li>${escapeHTML(ingredient)}</li>`).join("")}</ul>
        ${(item.dietary || []).length ? `<div class="dietary-tags">${item.dietary.map((tag) => `<span class="dietary-tag">${escapeHTML(tag)}</span>`).join("")}</div>` : ""}
        <label class="special-instructions">Special instructions <span class="optional">(optional)</span><textarea id="food-instructions" rows="3" maxlength="250" placeholder="Anything you'd like us to know?"></textarea></label>
        <div class="order-controls"><div class="quantity-control"><button type="button" id="quantity-minus" aria-label="Decrease quantity">−</button><output id="food-quantity" aria-live="polite">1</output><button type="button" id="quantity-plus" aria-label="Increase quantity">+</button></div><button class="button button--green" id="food-add" type="button" ${item.available ? "" : "disabled"}>Add to cart <span aria-hidden="true">→</span></button></div>
      </div>
    </div>`;
    bindImageFallbacks(root);
    let quantity = 1;
    document.querySelector("#quantity-minus").addEventListener("click", () => { quantity = Math.max(1, quantity - 1); quantityOutput().value = String(quantity); });
    document.querySelector("#quantity-plus").addEventListener("click", () => { quantity = Math.min(20, quantity + 1); quantityOutput().value = String(quantity); });
    document.querySelector("#food-add").addEventListener("click", () => {
      const instructions = document.querySelector("#food-instructions").value.trim();
      const cart = getCart();
      const existing = cart.find((line) => line.id === item.id && line.instructions === instructions);
      if (existing) existing.quantity = Math.min(99, existing.quantity + quantity);
      else cart.push({ id: item.id, quantity, instructions });
      saveCart(cart);
      notify(`${item.name} added to your cart.`);
    });
    const related = items.filter((entry) => entry.id !== item.id && entry.category === item.category).slice(0, 3);
    const relatedItems = related.length ? related : items.filter((entry) => entry.id !== item.id && entry.featured).slice(0, 3);
    const relatedRoot = document.querySelector("#related-meals");
    relatedRoot.innerHTML = relatedItems.map(foodCard).join("");
    bindFoodActions(relatedRoot, items);
    bindImageFallbacks(relatedRoot);
  }
} catch (error) {
  notify("Dish details could not be loaded.", "error");
}
