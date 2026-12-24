/* DOES THE IDEA BRING ITS OWN PEOPLE? (the owner, 2026-12-23: "Can create characters if mentioned… without creating hundreds of avatars and
 * casting them"; a tester's "Two kids, Ali and Sara, were running down a dark road" was filmed with two of our grown actors, because the pair
 * standing in the room became the cast of anyone who had picked nobody.) Asked only when NOBODY was picked: yes, and the story is cast with its
 * own people (lean-brief.ts → OWN_PEOPLE); no, and the two standing there play it, as before. Not answered: as before. */
import { anthropicText } from "./anthropic.server";
import { thingIn } from "./lean-scenes";

/** …AND ITS OWN MONSTER (the owner, the same night: "monster could be described also. cast will be specifically for locking a look"): what the idea
 *  DESCRIBES ("a glowing white ghost"), as a name for the script and a look to draw. "a monster", "something" is no description: ours plays it. */
export type OwnThing = { name: string; look: string };
export async function ideaBrings(idea: string): Promise<{ people: boolean; /** one person, by themselves, all through it */ alone: boolean; thing: OwnThing | null }> {
  const said = idea.replace(/\s+/g, " ").trim(), none = { people: false, alone: false, thing: null };
  if (said.length < 12) return none;
  try {
    const a = JSON.parse(await anthropicText(
      `A maker typed this idea for a short film, in any language:\n"${said.slice(0, 1200).replace(/"/g, "'")}"\n\nAnswer in English.\n\npeople: does it say WHO is in it? true when it names somebody (Leo, Ali and Sara) or says what they are (two kids, a mother, a farmer, a boy and his sister, a hare and a tortoise), or when somebody tells it as "I". false when it is only a situation, a place, a thing or a feeling that anybody could be put into ("a knock at the door at 3 am"). Ghosts, monsters and strangers who threaten do not count here.\n\nalone: is it about ONE person by themselves? true when it says so (alone, by herself, home alone, the last one in the building, a night guard on his round) or plainly tells of one single person with nobody beside them ("I hear my own voice from the basement", "Mei finds a door that was not there"); a monster, a ghost, a voice on the phone or a stranger outside does not make it two. false when anybody else is with them, or it does not say.\n\nthing: the ONE monster, ghost, creature or threatening figure of the idea, only when the idea says what it IS or looks like ("a glowing white ghost", "a pale hollow-eyed woman by the ceiling", "his own reflection, smiling"). name: what the script calls it, THE and one word, in capitals (THE GHOST, THE WOMAN, THE REFLECTION). look: 12 to 30 words that a picture can be drawn from: exactly what the idea says it looks like first, then only what fits it; frightening but no blood, no wounds, dressed. Both empty when the idea has none, or says only "a monster", "something", "a creature", or when it is one of the people.`,
      { maxTokens: 600, think: "low", jsonSchema: { name: "own_people", schema: { type: "object", properties: { people: { type: "boolean" }, alone: { type: "boolean" }, name: { type: "string" }, look: { type: "string" } }, required: ["people", "alone", "name", "look"], additionalProperties: false } } },
    )) as { people?: unknown; alone?: unknown; name?: unknown; look?: unknown };
    return { people: a.people === true, alone: a.alone === true, thing: thingIn({ name: a.name, look: a.look }) };
  } catch (e) { console.error("[film] whose people: not answered, the room's pair plays it:", e instanceof Error ? e.message.slice(0, 140) : e); return none; }
}
