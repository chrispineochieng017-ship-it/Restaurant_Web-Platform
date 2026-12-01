export const STORAGE_KEYS = {
  menu: "tasteOfKenya.menu",
  categories: "tasteOfKenya.categories",
  cart: "tasteOfKenya.cart",
  orders: "tasteOfKenya.orders",
  reservations: "tasteOfKenya.reservations",
  messages: "tasteOfKenya.messages",
  users: "tasteOfKenya.users",
  session: "tasteOfKenya.session",
  newsletter: "tasteOfKenya.newsletter"
};

export function readStore(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? fallback : JSON.parse(raw);
  } catch (error) {
    console.error(`Could not read local demonstration data (${key}).`, error);
    notify("Saved demo data could not be read. Check browser storage settings.");
    return fallback;
  }
}

export function writeStore(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    console.error(`Could not save local demonstration data (${key}).`, error);
    notify("Your changes could not be saved in this browser.");
    return false;
  }
}

export function removeStore(key) {
  try {
    localStorage.removeItem(key);
    return true;
  } catch (error) {
    console.error(`Could not clear local demonstration data (${key}).`, error);
    notify("Browser storage could not be cleared.");
    return false;
  }
}

export function notify(message, type = "success") {
  const region = document.querySelector("#toast-region");
  if (!region) {
    console.info(message);
    return;
  }
  const toast = document.createElement("div");
  toast.className = `toast toast--${type}`;
  toast.setAttribute("role", type === "error" ? "alert" : "status");
  toast.textContent = message;
  region.append(toast);
  window.setTimeout(() => toast.remove(), 4200);
}

export function escapeHTML(value = "") {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[character]);
}

export function formatKES(amount) {
  return `KES ${Number(amount || 0).toLocaleString("en-KE")}`;
}

let menuRequest;
export async function getMenu() {
  const saved = readStore(STORAGE_KEYS.menu, null);
  if (Array.isArray(saved)) return saved;
  if (!menuRequest) {
    menuRequest = fetch("./data/menu.json")
      .then((response) => {
        if (!response.ok) throw new Error(`Menu request failed: ${response.status}`);
        return response.json();
      })
      .then((items) => {
        if (!Array.isArray(items)) throw new TypeError("Menu data must be a JSON array.");
        return items;
      })
      .catch((error) => {
        console.error("Could not load the sample menu.", error);
        const target = document.querySelector("[data-page-content]");
        if (target) target.innerHTML = '<div class="empty-state"><span class="eyebrow">Menu unavailable</span><h2>We could not load the sample menu.</h2><p>Please run this website through a local web server and refresh.</p></div>';
        notify("Menu data could not be loaded.", "error");
        throw error;
      });
  }
  return menuRequest;
}

export function storeMenu(items) {
  return writeStore(STORAGE_KEYS.menu, items);
}

export function getCart() {
  const cart = readStore(STORAGE_KEYS.cart, []);
  return Array.isArray(cart) ? cart.filter((line) => line && line.id && Number(line.quantity) > 0) : [];
}

export function saveCart(cart) {
  writeStore(STORAGE_KEYS.cart, cart);
  document.dispatchEvent(new CustomEvent("taste:cart-updated"));
}

export function cartSubtotal(cart = getCart(), menu = []) {
  return cart.reduce((total, line) => {
    const item = menu.find((entry) => entry.id === line.id);
    return total + (item ? Number(item.price) * Number(line.quantity) : 0);
  }, 0);
}

export function createReference(prefix) {
  const date = new Date();
  const stamp = `${date.getFullYear().toString().slice(-2)}${String(date.getMonth() + 1).padStart(2, "0")}${String(date.getDate()).padStart(2, "0")}`;
  const suffix = Math.random().toString(36).slice(2, 7).toUpperCase();
  return `${prefix}-${stamp}-${suffix}`;
}

export function handleImageFallback(image) {
  image.onerror = null;
  image.src = "./assets/food-fallback.svg";
}
