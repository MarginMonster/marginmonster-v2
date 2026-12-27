/* THE EDIT READER: a small writer that reads what the maker typed over a scene and says what kind of edit it is.
 *
 * The owner, 2026-12-26: "There shouldn't be a toggle, it should accurately understand request. If we need a small writer to
 * help get edits accurate then so be it." A scene edit is one of two orders to the engine, and they cannot be one prompt: a
 * SMALL fix holds the whole scene still but the thing named; a BIG change remakes the scene to the words. Which one it is, whether
 * what is HEARD changes, and whether WRITING on a thing changes are all in the maker's words — so the words are read, by a
 * writer that also looks at a frame of the scene, and nobody is asked to pick.
 *
 * It never invents: the instruction it hands on is the maker's request made literal, with every spoken line kept word for word.
 * Any failure here falls back to the plain word-matching rules in cut-edit.ts, so a reader that is down never costs an edit. */
import { anthropicText, anthropicVision } from "./anthropic.server";
import { editPlanOf, type EditPlan, type EditHeard } from "./cut-edit";

const HEARD = (h?: EditHeard | null): string => !h || !(h.before || h.during || h.after) ? "" : `
What is said in the film around this scene (heard from its sound; speakers are not named):
- just BEFORE the scene: ${h.before ? `"${h.before}"` : "(nothing said)"}
- IN the scene as it is now: ${h.during ? `"${h.during}"` : "(nothing said)"}
- just AFTER the scene: ${h.after ? `"${h.after}"` : "(nothing said)"}
Use this to understand what they mean ("what she said", "his answer", "that line") and to make any line you write belong in this conversation.
`;
export const EDIT_READER_ASK = (words: string, seconds: number, hasFrame: boolean, heard?: EditHeard | null): string => `A film maker is editing ONE scene of their film (${seconds.toFixed(1)} seconds long) with an AI video-editing model. ${hasFrame ? "The picture is a frame from the middle of that scene. " : ""}They typed this request:

"""${words}"""
${HEARD(heard)}
Read it the way an editor would and answer four things.

size — "small" when the scene should stay the scene it is and only the named thing changes (a door shut instead of open, an expression, an object removed, one line of dialogue swapped, a colour, a prop). "big" when the request cannot be met without the scene playing out differently: new action or blocking, someone entering or leaving, a different camera framing, a different place, a longer exchange, or several things changing at once. When they say to change nothing else, it is small.

sound — true only when what is HEARD must change: someone says something different, a line is added or removed, a voice, music or a noise changes. Writing that appears on an object is not sound. It is ALSO true when they ask for someone to say, ask, answer or react out loud WITHOUT giving the words ("he asks her about it", "she tells him no"): the old line cannot stay.

writing — true only when readable text on something IN the picture must change or appear (a sign, a page, a label, a screen).

instruction — the request rewritten as one literal, unambiguous instruction for the video model, in the present tense, in the order things happen. Name people by what can be seen (${hasFrame ? "use the frame" : "use their words"}), not by story names the model cannot know. Makers rarely use quote marks: work out which of their words are meant to be SPOKEN ("have him ask what would that mean" → he asks "What would that mean?") and put exactly those words, unchanged but for a capital and punctuation, inside double quotes, saying who speaks them. A line they did put in quotes is kept word for word. Keep every piece of written text spelled exactly as they gave it. State plainly anything they said must not be there or must stay the same. When they ask for speech but give no words, write ONE short line a real person would say at that moment, that does exactly what they asked, answers what was just said before the scene, and can be spoken in the scene's ${seconds.toFixed(1)} seconds (about two and a half words a second), in plain everyday speech, never stiff or generic; put it in double quotes, and say the old line is not spoken. When something must be gone ("no book"), say it is nowhere in the frame, not in a hand, not on the table, not at the edge of the picture. When something must hold for the whole scene ("closed the entire time"), say it is so from the first frame to the last. Whenever what is said changes, give the WHOLE of what is spoken in the scene after the edit, in order, and end with: \"Those are the only words spoken; nothing else is said.\" The line that was there before is named as not spoken unless they asked to keep it. Add nothing else they did not ask for, drop nothing they did, and do not describe what stays the same beyond what they said. Under 90 words.`;

const SCHEMA = { type: "object", properties: { size: { type: "string", enum: ["small", "big"] }, sound: { type: "boolean" }, writing: { type: "boolean" }, instruction: { type: "string" } }, required: ["size", "sound", "writing", "instruction"] } as const;

/** Read the request. `frameUrl` is a public still of the scene, or "" for none. Never throws: the fallback is returned. */
export async function readEdit(words: string, seconds: number, frameUrl: string, fallback: EditPlan, heard?: EditHeard | null): Promise<EditPlan> {
  // (the owner 12-26: "The writer could think and help with edits behind the scenes" — sonnet-5 thinks by default; the words-only pass asks for it outright)
  const opts = { model: "claude-sonnet-5", maxTokens: 2500, jsonSchema: { name: "edit_plan", description: "What kind of edit the film maker asked for, and the instruction for the video model", schema: SCHEMA as unknown as Record<string, unknown> } };
  for (const withFrame of frameUrl ? [true, false] : [false]) {
    try {
      const raw = withFrame ? await anthropicVision(EDIT_READER_ASK(words, seconds, true, heard), [frameUrl], opts) : await anthropicText(EDIT_READER_ASK(words, seconds, false, heard), { ...opts, think: "medium" as const });
      const plan = editPlanOf(raw, fallback);
      if (plan.read) return plan;
    } catch (e) { console.warn(`[edit-reader] ${withFrame ? "with the frame" : "words only"} failed: ${e instanceof Error ? e.message.slice(0, 160) : e}`); }
  }
  return fallback;
}
