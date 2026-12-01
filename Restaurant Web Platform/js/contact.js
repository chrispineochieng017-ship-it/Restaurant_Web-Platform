import { createReference, notify, readStore, STORAGE_KEYS, writeStore } from "./utils.js";

document.querySelector("#contact-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  if (!form.reportValidity()) return;
  const values = Object.fromEntries(new FormData(form).entries());
  const messages = readStore(STORAGE_KEYS.messages, []);
  messages.unshift({
    reference: createReference("MSG"),
    createdAt: new Date().toISOString(),
    name: values.name.trim(),
    email: values.email.trim(),
    phone: values.phone.trim(),
    message: values.message.trim()
  });
  if (writeStore(STORAGE_KEYS.messages, messages)) {
    form.reset();
    notify("Thanks for reaching out. Your message is saved in this browser only.");
  }
});
