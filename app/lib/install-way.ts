/* How the dashboard's "Save to your Home Screen" button can help on this device (components/InstallApp.tsx). */

/** how the button can help on this device: the browser's own prompt, the iPhone steps, or not at all */
export function installWay(o: { standalone: boolean; gone: boolean; prompt: boolean; ua: string; touchMac: boolean }): "prompt" | "ios" | null {
  if (o.standalone || o.gone) return null;
  if (o.prompt) return "prompt";
  const ios = /iphone|ipad|ipod/i.test(o.ua) || o.touchMac;
  // (inside another app's browser — Instagram, Facebook, TikTok — the Share sheet has no "Add to Home Screen")
  if (ios && !/FBAN|FBAV|Instagram|TikTok|Line\//i.test(o.ua)) return "ios";
  return null;
}
