/* SAVE IT TO THE HOME SCREEN (app/components/InstallApp.tsx) — the owner, 2026-12-31: "would be cute if we could get a
 * 'Click to save to Homescreen' with an App Emoji within the dashboard as a shortcut in the meantime". */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const read = (p: string) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1";
const ANDROID = "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36";

test("the button shows only where a tap can do something", async () => {
  const { installWay } = await import("../app/lib/install-way.ts");
  const base = { standalone: false, gone: false, prompt: false, ua: ANDROID, touchMac: false };
  assert.equal(installWay({ ...base, prompt: true }), "prompt", "the browser handed over its install prompt");
  assert.equal(installWay(base), null, "an Android browser with no prompt to give: nothing is promised");
  assert.equal(installWay({ ...base, ua: IPHONE }), "ios", "an iPhone gets the two steps");
  assert.equal(installWay({ ...base, ua: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari/605.1.15", touchMac: true }), "ios", "an iPad that says it is a Mac");
  assert.equal(installWay({ ...base, ua: IPHONE + " Instagram 300.0" }), null, "inside Instagram's browser there is no Add to Home Screen");
  assert.equal(installWay({ ...base, ua: IPHONE, standalone: true }), null, "already running from the home screen");
  assert.equal(installWay({ ...base, prompt: true, gone: true }), null, "dismissed once is dismissed for good");
  assert.equal(installWay({ ...base, ua: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Firefox/133.0" }), null);
});

test("a real manifest with real icons, linked from every page; the prompt is caught before React wakes", () => {
  const m = JSON.parse(fs.readFileSync(new URL("../public/manifest.webmanifest", import.meta.url), "utf8"));
  assert.equal(m.name, "EasyMode");
  assert.equal(m.display, "standalone");
  assert.ok(m.start_url.startsWith("/web"));
  assert.equal(m.theme_color, "#0C7A46");
  assert.ok(m.icons.some((i: { sizes: string }) => i.sizes === "192x192") && m.icons.some((i: { sizes: string }) => i.sizes === "512x512"), "the two sizes a browser asks for before it offers to install");
  for (const i of m.icons as Array<{ src: string }>) assert.ok(fs.statSync(new URL(`../public${i.src.split("?")[0]}`, import.meta.url)).size > 10_000, i.src);
  const root = read("app/root.tsx");
  assert.ok(root.includes(`{ rel: "manifest", href: "/manifest.webmanifest?v=1" },`));
  assert.ok(root.includes(`<script dangerouslySetInnerHTML={{ __html: INSTALL_CATCH }} />`));
  assert.ok(root.includes(`e.preventDefault();window.__emInstall=e;window.dispatchEvent(new Event('em-install'));`));
});

test("on the dashboard, under the hero — drawn only after the page is awake, 44 px to tap, and it can be sent away", () => {
  const page = read("app/routes/web._index.tsx");
  assert.ok(page.includes("        <InstallApp />\n        <div className=\"wd-hero-paths\">"));
  assert.ok(page.includes("<style dangerouslySetInnerHTML={{ __html: INSTALL_CSS }} />"));
  const c = read("app/components/InstallApp.tsx");
  assert.ok(c.includes("const [way, setWay] = useState<\"prompt\" | \"ios\" | null>(null);") && c.includes("if (!way) return null;"), "nothing on the server or the first pass");
  assert.ok(c.includes(".em-inst-btn{display:inline-flex;align-items:center;gap:10px;min-height:44px;white-space:nowrap;"));
  assert.ok(c.includes(".em-inst-x{flex:0 0 44px;width:44px;height:44px;"));
  assert.ok(c.includes(`window.addEventListener("appinstalled", done);`));
  assert.ok(c.includes(`{t("Save to Home Screen")}`) && c.includes(`{t("Tap the Share button")}`) && c.includes(`{t("Choose “Add to Home Screen”")}`));
});
