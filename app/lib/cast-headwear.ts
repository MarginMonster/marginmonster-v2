/* A CAP IS PART OF THE ACTOR WE CAST (Room Nine, 2026-12-20).
 *
 * Daniel's portrait has him in a tan-and-camo trucker cap — the owner: "Daniel needs his hat". The board's pictures are
 * drawn with each actor's look in words, read off their photo once ("cast looks"), and that read said "a man in his
 * thirties with dark brown hair and a full beard, wearing a brown and green plaid shirt over a grey t-shirt": no cap. Four
 * board pictures in a row drew him bare-headed, and the film opens on the board's picture — while Kling's own pictures of
 * him (his element photos) put the cap back on, so it would come and go between takes.
 *
 * So the read is asked for what is on their head, and when its words name nothing there, one short question asks again:
 * what the photo shows on their head is said FIRST in what they wear — where the film's clothes line (lean-scenes.ts →
 * wearOf, cut at 100 characters) always keeps it. Pure, no imports: tests/board-cap-door.test.ts. */

const one = (s: unknown): string => (typeof s === "string" ? s : "").replace(/\s+/g, " ").trim();

/** Words that name something worn on the head. A scarf alone is worn at the neck; a hoodie is a top. */
const HEADWEAR = /\b(?:caps?|hats?|beanies?|berets?|hoods?|headscarf|headscarves|head\s?scarf|hijabs?|turbans?|bandanas?|headbands?|head\s?wraps?|visors?|helmets?|fedoras?|bonnets?|snapbacks?|stetsons?|toques?|tuques?|durags?|do-rags?|kufis?|kippahs?|yarmulkes?)\b/i;

/** Do these words name something on the head? */
export const hasHeadwear = (text: string | null | undefined): boolean => HEADWEAR.test(one(text));

/** The person read's own words for the head — said beside age, hair and clothes. */
export const LOOK_HEAD_CLAUSE = "anything on their head (a cap, hat, hood or headscarf — with its colours)";

/** The second question, asked only when the read named nothing on the head. */
export const HEADWEAR_ASK = "Is this person wearing anything on their head — a cap, hat, beanie, hood, headscarf, headband or helmet? If not, answer only: no. If so, describe it in at most 14 words, beginning with 'a' or 'an', with its colours. Example: a tan trucker cap with a mesh back and a dark camouflage brim";

/** The answer, when it names something on the head ("" for "no", or for words that name nothing worn there). */
export function headwearFrom(answer: string | null | undefined): string {
  const a = one(answer).replace(/^["'\s]+|["'.\s]+$/g, "");
  if (!a || /^no\b/i.test(a) || !/^an?\s/i.test(a) || !HEADWEAR.test(a)) return "";
  return a.slice(0, 110).replace(/[,\s]+\S*$/, (m) => (a.length > 110 ? "" : m));
}

/** THE ONE EDIT that makes a person's headwear in a kept picture the one in their own photo (picture 2) — Room Nine, 2026-12-20:
 *  told "a cap" in words, the board drew Daniel a plain dark olive cap for his cream one with the big yellow patch, and Kling
 *  draws him from his own photos in every later take — the cap would change at the first cut. Tried twice on the real board:
 *  both made it his cap, nothing else changed. `side`: where they are in the picture ("" when alone). "" when their look
 *  names nothing on the head. */
export function headwearEditAsk(o: { look: string | null | undefined; side?: "left" | "right" | "" | null }): string {
  const l = one(o.look);
  const m = HEADWEAR.exec(l);
  if (!m) return "";
  const thing = m[0].toLowerCase().replace(/(?<=[^s])s$/, "");
  const who = /^(?:an?|the)\s+(?:[\p{L}-]+\s+){0,2}?(man|woman|boy|girl)\b/iu.exec(l)?.[1]?.toLowerCase() || "person";
  const where = o.side ? ` on the ${o.side}` : "";
  const same = /^(?:cap|snapback|visor)$/.test(thing) ? "the same colours, the same front patch, the same brim" : "the same shape, colours and markings";
  return `Keep picture 1 exactly: the same people in the same places, with the same faces, hair, clothes and poses; the same room, furniture, light and colours; the same camera position and lens. Change only this: the ${thing} worn by the ${who}${where} is exactly the ${thing} in picture 2 — ${same}. Change nothing else.`;
}

/** The look with what is on the head said FIRST in what they wear ("…, wearing a tan trucker cap, a plaid shirt…"), or
 *  after the look when it says nothing of clothes. Unchanged when it already names something on the head. */
export function withHeadwear(look: string | null | undefined, hw: string | null | undefined): string {
  const l = one(look).replace(/[.\s]+$/, "");
  const h = one(hw).replace(/^A /, "a ").replace(/^An /, "an ");
  if (!h || !l || hasHeadwear(l)) return l;
  return /\bwearing\s+/i.test(l) ? l.replace(/\bwearing\s+/i, (w) => `${w}${h}, `) : `${l}, wearing ${h}`;
}
