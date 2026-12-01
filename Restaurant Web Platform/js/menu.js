import { escapeHTML, getMenu, notify, readStore, STORAGE_KEYS } from "./utils.js";
import { bindFoodActions, bindImageFallbacks, foodCard } from "./components.js";

const pageSize = 8;
const state = { items: [], category: "", page: 1 };
const elements = {
  search: document.querySelector("#menu-search"),
  category: document.querySelector("#category-filter"),
  sort: document.querySelector("#sort-filter"),
  available: document.querySelector("#available-filter"),
  min: document.querySelector("#min-price"),
  max: document.querySelector("#max-price"),
  grid: document.querySelector("#menu-grid"),
  count: document.querySelector("#menu-result-count"),
  more: document.querySelector("#load-more"),
  pills: document.querySelector("#category-pills")
};

function getFilteredItems() {
  const query = elements.search.value.trim().toLowerCase();
  const min = elements.min.value === "" ? 0 : Number(elements.min.value);
  const max = elements.max.value === "" ? Infinity : Number(elements.max.value);
  const result = state.items.filter((item) => {
    const searchable = [item.name, item.category, item.description, ...(item.ingredients || [])].join(" ").toLowerCase();
    return (!query || searchable.includes(query))
      && (!state.category || item.category === state.category)
      && (!elements.available.checked || item.available)
      && Number(item.price) >= min
      && Number(item.price) <= max;
  });
  const sort = elements.sort.value;
  if (sort === "price-asc") result.sort((a, b) => a.price - b.price);
  if (sort === "price-desc") result.sort((a, b) => b.price - a.price);
  if (sort === "name-asc") result.sort((a, b) => a.name.localeCompare(b.name));
  if (sort === "featured") result.sort((a, b) => Number(b.featured) - Number(a.featured));
  return result;
}

function setCategory(category) {
  state.category = category;
  elements.category.value = category;
  elements.pills.querySelectorAll(".category-pill").forEach((pill) => {
    pill.classList.toggle("is-active", pill.dataset.category === category);
  });
  state.page = 1;
  render();
}

function render() {
  const filtered = getFilteredItems();
  const visible = filtered.slice(0, state.page * pageSize);
  elements.grid.innerHTML = visible.length
    ? visible.map(foodCard).join("")
    : '<div class="empty-state"><span class="eyebrow">Nothing on the table yet</span><h2>No dishes found.</h2><p>Try a different search or clear some filters.</p></div>';
  elements.count.textContent = `Showing ${visible.length} of ${filtered.length} ${filtered.length === 1 ? "dish" : "dishes"}`;
  elements.more.hidden = visible.length >= filtered.length;
  bindFoodActions(elements.grid, state.items);
  bindImageFallbacks(elements.grid);
}

function bindEvents() {
  [elements.search, elements.category, elements.sort, elements.available, elements.min, elements.max].forEach((control) => {
    control.addEventListener("input", () => { state.page = 1; setCategory(control === elements.category ? control.value : state.category); });
    control.addEventListener("change", () => { state.page = 1; render(); });
  });
  elements.pills.addEventListener("click", (event) => {
    const button = event.target.closest("[data-category]");
    if (button) setCategory(button.dataset.category);
  });
  elements.more.addEventListener("click", () => { state.page += 1; render(); });
  document.querySelector("#clear-filters").addEventListener("click", () => {
    elements.search.value = "";
    elements.category.value = "";
    elements.sort.value = "featured";
    elements.available.checked = false;
    elements.min.value = "";
    elements.max.value = "";
    setCategory("");
  });
  const filterToggle = document.querySelector("#filter-toggle");
  filterToggle.addEventListener("click", () => {
    const panel = document.querySelector("#price-filters");
    const open = !panel.classList.contains("is-open");
    panel.classList.toggle("is-open", open);
    filterToggle.setAttribute("aria-expanded", String(open));
  });
}

try {
  state.items = await getMenu();
  const savedCategories = readStore(STORAGE_KEYS.categories, []);
  const categories = [...new Set([...state.items.map((item) => item.category), ...(Array.isArray(savedCategories) ? savedCategories : [])])].sort((a, b) => a.localeCompare(b));
  elements.category.insertAdjacentHTML("beforeend", categories.map((category) => `<option value="${escapeHTML(category)}">${escapeHTML(category)}</option>`).join(""));
  elements.pills.innerHTML = `<button type="button" class="category-pill is-active" data-category="">All dishes</button>${categories.map((category) => `<button type="button" class="category-pill" data-category="${escapeHTML(category)}">${escapeHTML(category)}</button>`).join("")}`;
  elements.pills.addEventListener("click", (event) => {
    const button = event.target.closest(".category-pill");
    if (button) {
      elements.pills.querySelectorAll(".category-pill").forEach((pill) => pill.classList.toggle("is-active", pill === button));
    }
  });
  elements.category.addEventListener("change", () => {
    elements.pills.querySelectorAll(".category-pill").forEach((pill) => pill.classList.toggle("is-active", pill.dataset.category === elements.category.value));
  });
  bindEvents();
  const featured = state.items.filter((item) => item.featured && item.available).slice(0, 3);
  document.querySelector("#menu-featured").innerHTML = featured.map((item) => `<a class="featured-mini" href="food.html?id=${encodeURIComponent(item.id)}"><img src="${item.image}" alt="" loading="lazy"><span><strong>${item.name}</strong><small>${`KES ${Number(item.price).toLocaleString("en-KE")}`}</small></span></a>`).join("");
  bindImageFallbacks(document.querySelector("#menu-featured"));
  document.querySelector(".results-bar").append(document.querySelector("#clear-filters"));
  render();
} catch (error) {
  notify("The menu could not be loaded.", "error");
}
