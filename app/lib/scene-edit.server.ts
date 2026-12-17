/* THE SCENE DEBRIEF'S EDIT, CARRIED OUT — scene-edit.ts says what it is. One call to the film's writer, asked once and, when
 * what came back cannot be used, once more. Free, like writing the script: no tokens until Generate. Never throws. */
import { anthropicText } from "./anthropic.server";
import { editSceneBrief, editSceneSchema, parseSceneEdit, type SceneEdit } from "./scene-edit";
import type { FlowScene } from "./film-flow";

export async function editPlace(o: { title?: string; genre?: string; scenes: ReadonlyArray<FlowScene>; placeIndex: number; edit: SceneEdit; cast: ReadonlyArray<string> }): Promise<{ visual: string; caption: string }[] | null> {
  const brief = editSceneBrief(o);
  if (!brief) return null;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const raw = await anthropicText(brief, { model: "claude-opus-5", maxTokens: 2400, jsonSchema: { name: "scene_edit", schema: editSceneSchema as unknown as Record<string, unknown> } });
      const shots = parseSceneEdit(raw, o.cast);
      if (shots) { console.log(`[scene-edit] scene ${o.placeIndex + 1}: ${shots.length} shots — people ${o.edit.people.join(", ") || "none"}`); return shots; }
      console.error(`[scene-edit] scene ${o.placeIndex + 1}: could not be used${attempt ? "" : " — asking once more"}: ${String(raw).slice(0, 200)}`);
    } catch (e) {
      console.error(`[scene-edit] scene ${o.placeIndex + 1}: the writer failed: ${e instanceof Error ? e.message.slice(0, 200) : e}`);
    }
  }
  return null;
}
