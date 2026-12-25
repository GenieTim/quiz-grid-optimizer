import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";

// The language detector reads the browser globals, so provide the few it uses.
const storage = new Map();
globalThis.window = {
  location: { search: "" },
  localStorage: {
    getItem: (key) => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, String(value)),
    removeItem: (key) => storage.delete(key),
  },
};

const setBrowserLanguage = (language) =>
  Object.defineProperty(globalThis, "navigator", {
    value: { language, languages: [language] },
    configurable: true,
  });

const { default: i18next, initI18n, t } = await import("../src/i18n.ts");

beforeEach(() => {
  storage.clear();
  window.location.search = "";
  setBrowserLanguage("en-US");
});

test("uses the browser language, including its regional variants", async () => {
  setBrowserLanguage("de-CH");
  await initI18n();
  assert.ok(i18next.language.startsWith("de"));
  assert.equal(t("solve"), "Lösen");
});

test("falls back to English for a language without translations", async () => {
  setBrowserLanguage("fr-FR");
  await initI18n();
  assert.equal(t("solve"), "Download and solve");
});

test("a stored language wins over the browser language", async () => {
  storage.set("i18nextLng", "de");
  await initI18n();
  assert.equal(t("solve"), "Lösen");
});

test("the lng query parameter wins over the stored language", async () => {
  storage.set("i18nextLng", "de");
  window.location.search = "?lng=en";
  await initI18n();
  assert.equal(t("solve"), "Download and solve");
});

test("a malformed lng query parameter still leaves a usable language", async () => {
  window.location.search = `?lng=${encodeURIComponent('"><b>')}`;
  await initI18n();
  // main.ts calls i18next.language.startsWith(), so it has to stay a string
  assert.equal(typeof i18next.language, "string");
  assert.equal(t("solve"), "Download and solve");
});

test("changing the language translates and remembers the choice", async () => {
  await initI18n();
  await i18next.changeLanguage("de");
  assert.equal(t("solve"), "Lösen");
  assert.equal(storage.get("i18nextLng"), "de");
});
