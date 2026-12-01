import { createReference, escapeHTML, notify, readStore, STORAGE_KEYS, writeStore } from "./utils.js";

const form = document.querySelector("#reservation-form");
const today = new Date();
const localToday = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
form.elements.date.min = localToday;
form.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!form.reportValidity()) return;
  const values = Object.fromEntries(new FormData(form).entries());
  const phoneDigits = values.phone.replace(/\D/g, "").length;
  if (phoneDigits < 7 || phoneDigits > 15) {
    form.elements.phone.setCustomValidity("Enter a phone number containing 7 to 15 digits.");
    form.elements.phone.reportValidity();
    form.elements.phone.setCustomValidity("");
    return;
  }
  if (values.date < localToday) {
    form.elements.date.setCustomValidity("Please choose today or a future date.");
    form.elements.date.reportValidity();
    form.elements.date.setCustomValidity("");
    return;
  }
  const reservation = {
    reference: createReference("RSV"),
    createdAt: new Date().toISOString(),
    status: "pending",
    name: values.name.trim(),
    phone: values.phone.trim(),
    email: values.email.trim(),
    date: values.date,
    time: values.time,
    guests: values.guests,
    requests: values.requests.trim()
  };
  const reservations = readStore(STORAGE_KEYS.reservations, []);
  reservations.unshift(reservation);
  if (!writeStore(STORAGE_KEYS.reservations, reservations)) return;
  document.querySelector("#reservation-area").innerHTML = `<div class="reservation-confirmation"><div class="confirmation-card"><span class="confirmation-mark" aria-hidden="true">✓</span><p class="eyebrow">Request saved in this browser</p><h2>Thanks, ${escapeHTML(reservation.name.split(" ")[0])}.</h2><p>Your table request is a demonstration and is not confirmed. Actual availability must be checked by the restaurant.</p><span class="confirmation-ref">${escapeHTML(reservation.reference)}</span><p><strong>${escapeHTML(reservation.date)} · ${escapeHTML(reservation.time)} · ${escapeHTML(reservation.guests)} guest(s)</strong></p><a class="button button--green" href="index.html">Return home <span aria-hidden="true">→</span></a></div></div>`;
  notify("Reservation request saved locally.");
});
