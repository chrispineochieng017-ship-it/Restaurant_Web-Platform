import { ensureDemoAdmin, registerDemoUser, signInDemoUser, currentSession, logoutDemoUser } from "./auth-service.js";
import { escapeHTML, notify } from "./utils.js";

const loginForm = document.querySelector("#login-form");
const registerForm = document.querySelector("#register-form");

document.addEventListener("click", (event) => {
  const toggle = event.target.closest(".password-toggle");
  if (!toggle) return;
  const input = toggle.parentElement.querySelector("input");
  input.type = input.type === "password" ? "text" : "password";
  toggle.textContent = input.type === "password" ? "Show" : "Hide";
});

try {
  await ensureDemoAdmin();
} catch (error) {
  console.error("The demo administrator could not be initialized.", error);
  notify(error.message || "Demo sign-in could not be initialized.", "error");
}

if (loginForm) {
  const session = currentSession();
  if (session) {
    loginForm.innerHTML = `<p class="eyebrow">Signed in locally</p><h1>Hello, <em>${escapeHTML(session.name.split(" ")[0])}.</em></h1><p>${escapeHTML(session.email)} · ${escapeHTML(session.role)} demo profile</p><div class="demo-warning">This session is stored in this browser and is not secure authentication.</div><a class="button button--green button--wide" href="${session.role === "admin" ? "admin.html" : "menu.html"}">${session.role === "admin" ? "Open admin demo" : "Explore menu"} <span aria-hidden="true">→</span></a><button type="button" class="button button--outline button--wide" id="logout-button" style="margin-top:10px">Sign out</button>`;
    document.querySelector("#logout-button").addEventListener("click", () => {
      if (logoutDemoUser()) location.reload();
    });
  }
  loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!loginForm.reportValidity()) return;
    const values = Object.fromEntries(new FormData(loginForm).entries());
    try {
      const user = await signInDemoUser(values.email, values.password);
      location.href = user.role === "admin" ? "admin.html" : "menu.html";
    } catch (error) {
      notify(error.message || "Could not sign in.", "error");
    }
  });
}

if (registerForm) {
  registerForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!registerForm.reportValidity()) return;
    const values = Object.fromEntries(new FormData(registerForm).entries());
    if (values.password !== values.confirmPassword) {
      registerForm.elements.confirmPassword.setCustomValidity("Passwords do not match.");
      registerForm.elements.confirmPassword.reportValidity();
      registerForm.elements.confirmPassword.setCustomValidity("");
      return;
    }
    try {
      await registerDemoUser(values);
      notify("Demo account created.");
      location.href = "menu.html";
    } catch (error) {
      notify(error.message || "Could not create a demo account.", "error");
    }
  });
}
