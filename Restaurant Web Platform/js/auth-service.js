import { notify, readStore, STORAGE_KEYS, writeStore } from "./utils.js";

const demoAdmin = {
  email: "admin@tasteofkenya.demo",
  name: "Demo Administrator",
  password: "TasteKenyaDemo!"
};

async function passwordDigest(password) {
  if (!globalThis.crypto?.subtle) throw new Error("Browser password hashing is unavailable. Use a current browser via localhost.");
  const bytes = new TextEncoder().encode(password);
  const digest = await globalThis.crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

export async function ensureDemoAdmin() {
  const users = readStore(STORAGE_KEYS.users, []);
  if (users.some((user) => user.email === demoAdmin.email)) return true;
  const passwordHash = await passwordDigest(demoAdmin.password);
  users.push({ email: demoAdmin.email, name: demoAdmin.name, passwordHash, role: "admin", createdAt: new Date().toISOString() });
  return writeStore(STORAGE_KEYS.users, users);
}

export async function registerDemoUser({ name, email, password }) {
  const users = readStore(STORAGE_KEYS.users, []);
  const normalizedEmail = email.trim().toLowerCase();
  if (users.some((user) => user.email === normalizedEmail)) throw new Error("An account with that email already exists in this browser.");
  const passwordHash = await passwordDigest(password);
  const user = { name: name.trim(), email: normalizedEmail, passwordHash, role: "customer", createdAt: new Date().toISOString() };
  users.push(user);
  if (!writeStore(STORAGE_KEYS.users, users)) throw new Error("The demo account could not be saved.");
  return createSession(user);
}

export async function signInDemoUser(email, password) {
  const users = readStore(STORAGE_KEYS.users, []);
  const normalizedEmail = email.trim().toLowerCase();
  const user = users.find((entry) => entry.email === normalizedEmail);
  if (!user || user.passwordHash !== await passwordDigest(password)) throw new Error("Email or password is incorrect.");
  return createSession(user);
}

function createSession(user) {
  const session = { name: user.name, email: user.email, role: user.role, createdAt: new Date().toISOString() };
  if (!writeStore(STORAGE_KEYS.session, session)) throw new Error("The demo session could not be saved.");
  return session;
}

export function currentSession() {
  return readStore(STORAGE_KEYS.session, null);
}

export function logoutDemoUser() {
  try {
    localStorage.removeItem(STORAGE_KEYS.session);
    return true;
  } catch (error) {
    console.error("Could not clear the local demo session.", error);
    notify("Could not sign out because browser storage is unavailable.", "error");
    return false;
  }
}
