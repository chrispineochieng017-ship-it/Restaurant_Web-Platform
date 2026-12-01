# Taste of Kenya

A responsive Kenyan restaurant website built with HTML, CSS and vanilla JavaScript modules. Menu sample data lives in `data/menu.json`; browser-only demonstration records use `localStorage`.

## Run locally

The site uses `fetch()` to read its JSON menu. Serve this folder over HTTP rather than opening an HTML file directly:

```powershell
python -m http.server 8000
```

Then open `http://localhost:8000`. A current browser is recommended. No package installation or build step is required.

## Pages

- `index.html` — homepage, featured dishes, restaurant information and newsletter demo
- `menu.html` and `food.html` — searchable/filterable sample menu and dish details
- `cart.html` and `checkout.html` — cart, delivery/collection and demonstration payment options
- `reservations.html` — table request form
- `about.html` and `contact.html` — restaurant profile and local-only contact form
- `login.html` and `register.html` — demonstration accounts
- `admin.html` — local menu, order and reservation management

## Demonstration data and security

Menu prices, dishes, hours and testimonials are sample content. Contact details and the restaurant location are placeholders and must be replaced with verified business information.

Cart, accounts, newsletter signups, contact messages, orders and reservation requests stay in the current browser profile. Orders and table requests are **not sent to a restaurant server**; reservations are not availability-confirmed. The M-Pesa option only simulates a payment result: it does not call Safaricom, trigger an STK Push or ask for an M-Pesa PIN.

The admin and customer sign-in flows are demonstrations, not secure authentication. Demo passwords and hashed demo account records are stored client-side. Do not use real or reused passwords. Production use requires a secure backend, server-side authentication and authorization, database persistence, and a backend integration for Safaricom Daraja credentials and payment requests.

Demo administrator:

- Email: `admin@tasteofkenya.demo`
- Password: `TasteKenyaDemo!`

Use the admin page to add, edit and remove sample menu items, categories, and to update demonstration order/reservation statuses. To reset browser demo data, clear this site's local storage in browser developer tools.
