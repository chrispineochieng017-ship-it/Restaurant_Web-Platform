import { currentSession, ensureDemoAdmin, logoutDemoUser } from "./auth-service.js";
import { escapeHTML, formatKES, getMenu, notify, readStore, STORAGE_KEYS, storeMenu, writeStore } from "./utils.js";

const root = document.querySelector("#admin-content");
let menuItems = [];
let categories = [];
let activeTab = "menu";

const orders = () => {
  const saved = readStore(STORAGE_KEYS.orders, []);
  return Array.isArray(saved) ? saved : [];
};
const reservations = () => {
  const saved = readStore(STORAGE_KEYS.reservations, []);
  return Array.isArray(saved) ? saved : [];
};
const statusOptions = (values, selected) => values.map((value) => `<option value="${value}" ${value === selected ? "selected" : ""}>${value}</option>`).join("");

function renderMenuPanel() {
  const panel = root.querySelector("#admin-menu-panel");
  panel.innerHTML = `<div class="admin-panel-head"><h2>Menu management</h2><span class="muted small">${menuItems.length} sample dishes</span></div>
    <form class="admin-form" id="add-menu-form">
      <label class="field">Dish name<input name="name" required maxlength="80"></label>
      <label class="field">Category<select name="category" required>${categories.map((category) => `<option value="${escapeHTML(category)}">${escapeHTML(category)}</option>`).join("")}</select></label>
      <label class="field">Price (KES)<input name="price" type="number" min="1" step="1" required></label>
      <label class="field">Prep. minutes<input name="prepMinutes" type="number" min="1" max="240" value="20" required></label>
      <label class="field" style="grid-column:span 2">Description<input name="description" required maxlength="220"></label>
      <label class="field">Availability<select name="available"><option value="true">Available</option><option value="false">Unavailable</option></select></label>
      <button class="button button--green" type="submit">Add dish</button>
    </form>
    <div class="admin-table-wrap"><table class="admin-table"><thead><tr><th>Dish</th><th>Category</th><th>Price</th><th>Availability</th><th>Actions</th></tr></thead><tbody>${menuItems.map((item) => `<tr><td><strong>${escapeHTML(item.name)}</strong></td><td>${escapeHTML(item.category)}</td><td>${formatKES(item.price)}</td><td><select data-menu-availability="${escapeHTML(item.id)}" aria-label="Availability for ${escapeHTML(item.name)}"><option value="true" ${item.available ? "selected" : ""}>Available</option><option value="false" ${!item.available ? "selected" : ""}>Unavailable</option></select></td><td><div class="table-actions"><button type="button" data-edit-item="${escapeHTML(item.id)}">Edit</button><button type="button" class="delete-button" data-delete-item="${escapeHTML(item.id)}">Delete</button></div></td></tr>`).join("")}</tbody></table></div>
    <div class="category-admin"><div class="admin-panel-head" style="margin-top:24px"><h2>Categories</h2></div><form class="category-add-form" id="add-category-form"><label class="sr-only" for="new-category">New category name</label><input id="new-category" name="category" maxlength="50" placeholder="Add a category" required><button class="button button--outline" type="submit">Add category</button></form><div class="category-admin-list">${categories.map((category) => `<span class="category-admin-item">${escapeHTML(category)}<button type="button" data-delete-category="${escapeHTML(category)}" aria-label="Remove ${escapeHTML(category)} category">×</button></span>`).join("")}</div></div>`;
}

function renderOrdersPanel() {
  const panel = root.querySelector("#admin-orders-panel");
  const list = orders();
  panel.innerHTML = `<div class="admin-panel-head"><h2>Demonstration orders</h2><span class="muted small">${list.length} saved locally</span></div>
    ${list.length ? `<div class="admin-table-wrap"><table class="admin-table"><thead><tr><th>Reference</th><th>Customer</th><th>Order</th><th>Total</th><th>Payment</th><th>Status</th></tr></thead><tbody>${list.map((order) => `<tr><td><strong>${escapeHTML(order.reference)}</strong><br><span class="muted">${new Date(order.createdAt).toLocaleDateString()}</span></td><td>${escapeHTML(order.customer?.name || "—")}<br><span class="muted">${escapeHTML(order.customer?.phone || "")}</span></td><td>${(order.items || []).map((item) => `${Number(item.quantity)} × ${escapeHTML(item.name)}`).join("<br>")}</td><td>${formatKES(order.total)}</td><td>${escapeHTML(order.paymentStatus || order.paymentMethod || "—")}</td><td><select data-order-status="${escapeHTML(order.reference)}" aria-label="Status for ${escapeHTML(order.reference)}">${statusOptions(["pending", "processing", "ready", "completed", "cancelled"], order.status)}</select></td></tr>`).join("")}</tbody></table></div>` : '<div class="empty-state"><h2>No demo orders yet.</h2><p>Complete a demonstration checkout to see an order here.</p></div>'}`;
}

function renderReservationsPanel() {
  const panel = root.querySelector("#admin-reservations-panel");
  const list = reservations();
  panel.innerHTML = `<div class="admin-panel-head"><h2>Reservation requests</h2><span class="muted small">${list.length} saved locally</span></div>
    ${list.length ? `<div class="admin-table-wrap"><table class="admin-table"><thead><tr><th>Reference</th><th>Guest</th><th>Date & time</th><th>Guests</th><th>Requests</th><th>Status</th></tr></thead><tbody>${list.map((reservation) => `<tr><td><strong>${escapeHTML(reservation.reference)}</strong></td><td>${escapeHTML(reservation.name)}<br><span class="muted">${escapeHTML(reservation.phone)}</span></td><td>${escapeHTML(reservation.date)}<br>${escapeHTML(reservation.time)}</td><td>${escapeHTML(reservation.guests)}</td><td>${escapeHTML(reservation.requests || "—")}</td><td><select data-reservation-status="${escapeHTML(reservation.reference)}" aria-label="Status for ${escapeHTML(reservation.reference)}">${statusOptions(["pending", "confirmed", "cancelled"], reservation.status)}</select></td></tr>`).join("")}</tbody></table></div>` : '<div class="empty-state"><h2>No reservation requests yet.</h2><p>New demonstration requests will appear here.</p></div>'}`;
}

function updateStats() {
  const list = orders();
  const reservationList = reservations();
  root.querySelector("#stat-menu").textContent = String(menuItems.length);
  root.querySelector("#stat-orders").textContent = String(list.length);
  root.querySelector("#stat-revenue").textContent = formatKES(list.reduce((sum, order) => sum + Number(order.total || 0), 0));
  root.querySelector("#stat-pending").textContent = String(list.filter((order) => order.status === "pending").length);
  root.querySelector("#stat-reservations").textContent = String(reservationList.length);
}

function renderDashboard(session) {
  root.innerHTML = `<div class="container">
    <div class="admin-top"><div><p class="eyebrow">Local browser data only</p><h1>Admin <em>dashboard.</em></h1><p class="muted small">Signed in as ${escapeHTML(session.email)} · demonstration role</p></div><button class="logout-button" id="admin-logout" type="button">Sign out</button></div>
    <div class="admin-alert"><strong>Demo security notice:</strong> This dashboard uses client-side data and a local demonstration login. Production administration requires secure server-side authentication and authorization.</div>
    <div class="admin-stats"><div class="stat-card"><span>Menu items</span><strong id="stat-menu">0</strong></div><div class="stat-card"><span>Demo orders</span><strong id="stat-orders">0</strong></div><div class="stat-card"><span>Demo revenue</span><strong id="stat-revenue">KES 0</strong></div><div class="stat-card"><span>Pending orders</span><strong id="stat-pending">0</strong></div><div class="stat-card"><span>Reservations</span><strong id="stat-reservations">0</strong></div></div>
    <div class="admin-tabs" role="tablist" aria-label="Admin dashboard sections"><button class="admin-tab is-active" role="tab" aria-selected="true" data-admin-tab="menu">Menu</button><button class="admin-tab" role="tab" aria-selected="false" data-admin-tab="orders">Orders</button><button class="admin-tab" role="tab" aria-selected="false" data-admin-tab="reservations">Reservations</button></div>
    <section class="admin-panel" id="admin-menu-panel" role="tabpanel"></section><section class="admin-panel" id="admin-orders-panel" role="tabpanel" hidden></section><section class="admin-panel" id="admin-reservations-panel" role="tabpanel" hidden></section>
    <dialog id="edit-dialog" class="edit-dialog"><form method="dialog" class="dialog-close-form"><button class="dialog-close" aria-label="Close dialog">×</button></form><form id="edit-menu-form"><p class="eyebrow">Update the sample menu</p><h2>Edit dish</h2><input name="id" type="hidden"><label class="field">Dish name<input name="name" required maxlength="80"></label><label class="field">Category<select name="category" required></select></label><label class="field">Price (KES)<input name="price" type="number" min="1" required></label><label class="field">Preparation time (minutes)<input name="prepMinutes" type="number" min="1" max="240" required></label><label class="field">Description<textarea name="description" rows="3" required maxlength="220"></textarea></label><button class="button button--green button--wide" type="submit">Save changes</button></form></dialog>
  </div>`;
  renderMenuPanel();
  renderOrdersPanel();
  renderReservationsPanel();
  updateStats();
  root.querySelector("#edit-menu-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.reportValidity()) return;
    const values = Object.fromEntries(new FormData(form).entries());
    const item = menuItems.find((entry) => entry.id === values.id);
    if (!item) return notify("That dish is no longer in the menu.", "error");
    Object.assign(item, { name: values.name.trim(), category: values.category, price: Number(values.price), prepMinutes: Number(values.prepMinutes), description: values.description.trim() });
    saveAndRefresh();
    root.querySelector("#edit-dialog").close();
    notify("Dish details updated.");
  });
}

function saveAndRefresh() {
  if (!storeMenu(menuItems)) return;
  renderMenuPanel();
  updateStats();
}

function addCategory(event) {
  event.preventDefault();
  const form = event.target;
  if (!form.reportValidity()) return;
  const category = form.elements.category.value.trim();
  if (!category || categories.some((entry) => entry.toLowerCase() === category.toLowerCase())) {
    notify("Enter a new category name.", "error");
    return;
  }
  categories.push(category);
  categories.sort((a, b) => a.localeCompare(b));
  if (!writeStore(STORAGE_KEYS.categories, categories)) return;
  renderMenuPanel();
  notify("Category added to the sample menu.");
}

root.addEventListener("click", (event) => {
  const tab = event.target.closest("[data-admin-tab]");
  if (tab) {
    activeTab = tab.dataset.adminTab;
    root.querySelectorAll("[data-admin-tab]").forEach((button) => {
      const selected = button === tab;
      button.classList.toggle("is-active", selected);
      button.setAttribute("aria-selected", String(selected));
    });
    ["menu", "orders", "reservations"].forEach((name) => {
      root.querySelector(`#admin-${name}-panel`).hidden = name !== activeTab;
    });
  }
  const edit = event.target.closest("[data-edit-item]");
  if (edit) {
    const item = menuItems.find((entry) => entry.id === edit.dataset.editItem);
    if (!item) return notify("That dish is no longer in the menu.", "error");
    const dialog = root.querySelector("#edit-dialog");
    const form = root.querySelector("#edit-menu-form");
    form.elements.id.value = item.id;
    form.elements.name.value = item.name;
    form.elements.category.innerHTML = categories.map((category) => `<option ${category === item.category ? "selected" : ""}>${escapeHTML(category)}</option>`).join("");
    form.elements.price.value = item.price;
    form.elements.prepMinutes.value = item.prepMinutes;
    form.elements.description.value = item.description;
    dialog.showModal();
  }
  const remove = event.target.closest("[data-delete-item]");
  if (remove) {
    if (!window.confirm("Delete this dish from the sample menu?")) return;
    menuItems = menuItems.filter((item) => item.id !== remove.dataset.deleteItem);
    const cart = readStore(STORAGE_KEYS.cart, []);
    writeStore(STORAGE_KEYS.cart, Array.isArray(cart) ? cart.filter((line) => line.id !== remove.dataset.deleteItem) : []);
    saveAndRefresh();
    notify("Dish removed from the sample menu.");
  }
  const removeCategory = event.target.closest("[data-delete-category]");
  if (removeCategory) {
    const category = removeCategory.dataset.deleteCategory;
    if (menuItems.some((item) => item.category === category)) return notify("Move or remove dishes in this category before deleting it.", "error");
    if (!window.confirm(`Remove the "${category}" category?`)) return;
    categories = categories.filter((entry) => entry !== category);
    writeStore(STORAGE_KEYS.categories, categories);
    renderMenuPanel();
  }
  if (event.target.closest("#admin-logout") && logoutDemoUser()) location.href = "login.html";
});

root.addEventListener("submit", (event) => {
  if (event.target.id === "add-menu-form") {
    event.preventDefault();
    if (!event.target.reportValidity()) return;
    const values = Object.fromEntries(new FormData(event.target).entries());
    const slug = values.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    menuItems.unshift({
      id: `demo-${slug}-${Math.random().toString(36).slice(2, 6)}`,
      name: values.name.trim(),
      category: values.category,
      image: "./assets/food-fallback.svg",
      description: values.description.trim(),
      ingredients: [],
      price: Number(values.price),
      available: values.available === "true",
      prepMinutes: Number(values.prepMinutes),
      dietary: [],
      featured: false
    });
    saveAndRefresh();
    notify("Dish added to the sample menu.");
  }
  if (event.target.id === "add-category-form") addCategory(event);
});

root.addEventListener("change", (event) => {
  if (event.target.matches("[data-menu-availability]")) {
    const item = menuItems.find((entry) => entry.id === event.target.dataset.menuAvailability);
    if (!item) return notify("That dish is no longer in the menu.", "error");
    item.available = event.target.value === "true";
    saveAndRefresh();
    notify("Availability updated.");
  }
  if (event.target.matches("[data-order-status]")) {
    const list = orders();
    const order = list.find((entry) => entry.reference === event.target.dataset.orderStatus);
    if (!order) return notify("That order could not be found.", "error");
    order.status = event.target.value;
    if (writeStore(STORAGE_KEYS.orders, list)) {
      renderOrdersPanel();
      updateStats();
    }
  }
  if (event.target.matches("[data-reservation-status]")) {
    const list = reservations();
    const reservation = list.find((entry) => entry.reference === event.target.dataset.reservationStatus);
    if (!reservation) return notify("That reservation could not be found.", "error");
    reservation.status = event.target.value;
    if (writeStore(STORAGE_KEYS.reservations, list)) {
      renderReservationsPanel();
      updateStats();
    }
  }
});

try {
  await ensureDemoAdmin();
  const session = currentSession();
  if (session?.role !== "admin") {
    root.innerHTML = `<div class="container"><div class="admin-login-card form-card"><p class="eyebrow">Administrator demonstration</p><h1>Admin <em>access.</em></h1><p>This dashboard is only for the local demo administrator. Production access requires server-side authentication.</p><div class="demo-warning">Demo credentials: <strong>admin@tasteofkenya.demo</strong> / <strong>TasteKenyaDemo!</strong></div><a class="button button--green" href="login.html">Sign in to demo dashboard <span aria-hidden="true">→</span></a></div></div>`;
  } else {
    const baseItems = await getMenu();
    const savedItems = readStore(STORAGE_KEYS.menu, null);
    menuItems = Array.isArray(savedItems) ? savedItems : baseItems;
    const savedCategories = readStore(STORAGE_KEYS.categories, []);
    categories = [...new Set([...menuItems.map((item) => item.category), ...(Array.isArray(savedCategories) ? savedCategories : [])])].sort((a, b) => a.localeCompare(b));
    renderDashboard(session);
    root.querySelector("#admin-menu-panel").hidden = false;
    root.querySelector("#admin-orders-panel").hidden = true;
    root.querySelector("#admin-reservations-panel").hidden = true;
  }
} catch (error) {
  console.error("Could not initialize the admin demonstration.", error);
  root.innerHTML = '<div class="container empty-state"><h2>Admin demo could not be loaded.</h2><p>Check browser storage and refresh.</p></div>';
}
