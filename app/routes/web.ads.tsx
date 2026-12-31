/* THE AD MAKER'S OWN PAGE — /web/ads.
 *
 * The owner, 2026-12-30: "Split them, admaker should be its own dedicated page which I thought it was. Admaker has had a
 * lot of work done." Until now Creator and the Ad Maker were ONE address (/web/studio) and a setting kept in the browser
 * said which of the two it showed: a link, a reload or a second tab could open the other maker.
 *
 * The Ad Maker is the Studio's marketing side, so this page IS that page — the same loader, the same action, the same
 * component — at its own address. The shell reads the address (web.tsx → routeMode): /web/ads is always the Ad Maker,
 * /web/studio is always Creator. Nothing about how an ad is made changes. */
export { loader, action, default } from "./web.studio";
export const meta = () => [{ title: "Ad Maker · EasyMode" }];
