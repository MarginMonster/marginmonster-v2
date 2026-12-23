/* DOES THE IDEA BRING ITS OWN PEOPLE? (the owner, 2026-12-23: "Can create characters if mentioned… without creating hundreds of avatars and
 * casting them"; a tester's "Two kids, Ali and Sara, were running down a dark road" was filmed with two of our grown actors, because the pair
 * standing in the room became the cast of anyone who had picked nobody.) Asked only when NOBODY was picked: yes, and the story is cast with its
 * own people (lean-brief.ts → OWN_PEOPLE); no, and the two standing there play it, as before. Not answered: as before. */
import { anthropicText } from "./anthropic.server";

export async function ideaBringsPeople(idea: string): Promise<boolean> {
  const said = idea.replace(/\s+/g, " ").trim();
  if (said.length < 12) return false;
  try {
    const a = JSON.parse(await anthropicText(
      `A maker typed this idea for a short film:\n"${said.slice(0, 1200).replace(/"/g, "'")}"\n\nDoes it say WHO is in it? Yes when it names somebody (Leo, Ali and Sara) or says what they are (two kids, a mother, a farmer, a boy and his sister, a hare and a tortoise), or when somebody tells it as "I". No when it is only a situation, a place, a thing or a feeling that anybody could be put into ("a knock at the door at 3 am", "the couple's first Christmas tree"). Ghosts, monsters and strangers who threaten do not count.`,
      { maxTokens: 300, think: "low", jsonSchema: { name: "own_people", schema: { type: "object", properties: { people: { type: "boolean" } }, required: ["people"], additionalProperties: false } } },
    )) as { people?: unknown };
    return a.people === true;
  } catch (e) { console.error("[film] whose people: not answered, the room's pair plays it:", e instanceof Error ? e.message.slice(0, 140) : e); return false; }
}
