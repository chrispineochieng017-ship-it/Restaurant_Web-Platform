import { getCart, readStore, STORAGE_KEYS, writeStore, notify } from "./utils.js";

const links = [
  ["Home", "index.html"],
  ["Menu", "menu.html"],
  ["Our story", "about.html"],
  ["Reservations", "reservations.html"]
];

function renderShell() {
  const currentPage = location.pathname.split("/").pop() || "index.html";
  const header = document.querySelector("#site-header");
  const footer = document.querySelector("#site-footer");
  if (header) {
    header.innerHTML = `
      <div class="announcement"><span>Good food, shared generously.</span><a href="menu.html">See today's favourites <span aria-hidden="true">→</span></a></div>
      <header class="site-header">
        <div class="container header-inner">
          <a class="brand" href="index.html" aria-label="Taste of Kenya home"><span class="brand-mark">TK</span><span class="brand-copy"><strong>Taste of Kenya</strong><small>Authentic Kenyan Flavours</small></span></a>
          <button class="menu-toggle" type="button" aria-expanded="false" aria-controls="primary-nav"><span></span><span></span><span class="sr-only">Toggle navigation</span></button>
          <nav class="primary-nav" id="primary-nav" aria-label="Main navigation">
            ${links.map(([label, href]) => `<a href="${href}" ${currentPage === href ? 'aria-current="page"' : ""}>${label}</a>`).join("")}
            <a class="nav-extra" href="contact.html">Contact</a>
            <a class="nav-extra" href="admin.html">Admin demo</a>
          </nav>
          <div class="header-actions"><a class="icon-link account-link" href="login.html" aria-label="Sign in">Sign in</a><a class="cart-link" href="cart.html" aria-label="Shopping cart">Cart <span class="cart-count" id="cart-count">0</span></a></div>
        </div>
      </header>`;
  }
  if (footer) {
    footer.innerHTML = `
      <footer class="site-footer">
        <div class="container footer-grid">
          <div class="footer-brand"><a class="brand brand--light" href="index.html"><span class="brand-mark">TK</span><span class="brand-copy"><strong>Taste of Kenya</strong><small>Authentic Kenyan Flavours</small></span></a><p>Kenyan comfort, coastal warmth and a table with room for everyone.</p></div>
          <div><h3>Explore</h3><a href="menu.html">Our menu</a><a href="about.html">Our story</a><a href="reservations.html">Reserve a table</a><a href="contact.html">Get in touch</a></div>
          <div><h3>Come by</h3><p>Address details to be confirmed<br>Kenya</p><p>Mon–Sun · 8:00 am–10:00 pm</p></div>
          <div><h3>Stay in the know</h3><p>Seasonal specials and a little more Kenya in your inbox.</p><form class="newsletter-form" id="newsletter-form"><label class="sr-only" for="newsletter-email">Email address</label><input id="newsletter-email" type="email" placeholder="Your email address" required><button type="submit" aria-label="Subscribe">Join <span aria-hidden="true">→</span></button></form></div>
        </div>
        <div class="container footer-bottom"><span>© ${new Date().getFullYear()} Taste of Kenya. Sample restaurant website.</span><span>Menu, ordering and reservations are demonstrations.</span></div>
      </footer>`;
  }
  refreshHeader();
  document.querySelector(".menu-toggle")?.addEventListener("click", (event) => {
    const button = event.currentTarget;
    const expanded = button.getAttribute("aria-expanded") === "true";
    button.setAttribute("aria-expanded", String(!expanded));
    document.querySelector("#primary-nav")?.classList.toggle("is-open", !expanded);
  });
  document.querySelector("#newsletter-form")?.addEventListener("submit", (event) => {
    event.preventDefault();
    const email = event.currentTarget.querySelector("input").value.trim().toLowerCase();
    const emails = readStore(STORAGE_KEYS.newsletter, []);
    if (!emails.includes(email)) emails.push(email);
    if (writeStore(STORAGE_KEYS.newsletter, emails)) {
      event.currentTarget.reset();
      notify("Thanks for subscribing — this is a local demo.");
    }
  });
}

function refreshHeader() {
  const cart = getCart();
  const count = cart.reduce((sum, item) => sum + Number(item.quantity), 0);
  const badge = document.querySelector("#cart-count");
  if (badge) badge.textContent = String(count);
  const session = readStore(STORAGE_KEYS.session, null);
  const account = document.querySelector(".account-link");
  if (account && session?.name) {
    account.textContent = `Hi, ${session.name.split(" ")[0]}`;
    account.href = "login.html";
    account.setAttribute("aria-label", `Signed in as ${session.name}; go to account`);
  }
}

document.addEventListener("taste:cart-updated", refreshHeader);
document.addEventListener("DOMContentLoaded", renderShell, { once: true });
