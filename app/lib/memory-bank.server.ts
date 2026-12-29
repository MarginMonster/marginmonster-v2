/* THE MEMORY BANK, kept (lib/memory-bank.ts): a shop's memories and the films made from them. Every read answers with
 * "nothing" when it fails — a boot where the new table has not landed yet must not break the page (the AvatarLook rule). */
import { db } from "../db.server";
import { MEMORY_KEEP_MAX, MEMORY_NAME_MAX, MEMORY_WHO_MAX, filmIsOfMemory, memoryLook, type MemoryIn, type MemoryPerson, type MemoryRow } from "./memory-bank";

const peopleOf = (raw: string): MemoryPerson[] => {
  try {
    const a = JSON.parse(raw || "[]");
    return (Array.isArray(a) ? a : []).filter((p) => p && typeof p.name === "string" && p.name.trim()).map((p) => ({ name: String(p.name).slice(0, MEMORY_NAME_MAX), who: typeof p.who === "string" ? p.who.slice(0, MEMORY_WHO_MAX) : "", ...(typeof p.castId === "string" && p.castId ? { castId: p.castId.slice(0, 120), ...(typeof p.castName === "string" && p.castName ? { castName: p.castName.slice(0, MEMORY_NAME_MAX) } : {}) } : {}) }));
  } catch { return []; }
};

export async function memoriesFor(shopId: string): Promise<MemoryRow[]> {
  try {
    const rows = await db.memory.findMany({ where: { shopId }, orderBy: { createdAt: "desc" }, take: MEMORY_KEEP_MAX });
    return rows.map((r) => ({ id: r.id, title: r.title, story: r.story, people: peopleOf(r.people), whenText: r.whenText, place: r.place, look: memoryLook(r.look), createdAt: r.createdAt.toISOString() }));
  } catch (e) { console.error("[memories] read failed:", e instanceof Error ? e.message.slice(0, 160) : e); return []; }
}

/** Keep one: a new memory, or — with the id of one of this shop's own — that one, changed. */
export async function saveMemory(shopId: string, m: MemoryIn, id?: string): Promise<string | null> {
  const data = { title: m.title, story: m.story, people: JSON.stringify(m.people), whenText: m.whenText, place: m.place, look: m.look };
  if (id) { const n = await db.memory.updateMany({ where: { id, shopId }, data }); if (n.count) return id; }
  if ((await db.memory.count({ where: { shopId } })) >= MEMORY_KEEP_MAX) return null;
  return (await db.memory.create({ data: { shopId, ...data } })).id;
}

export async function removeMemory(shopId: string, id: string): Promise<boolean> {
  return (await db.memory.deleteMany({ where: { id, shopId } })).count > 0;
}

/** The films made from each memory (newest first): read off this shop's own recent films — nothing is written. */
export async function filmsOfMemories(shopId: string, memories: readonly MemoryRow[]): Promise<Record<string, Array<{ id: string; title: string; video: string }>>> {
  const out: Record<string, Array<{ id: string; title: string; video: string }>> = {};
  if (!memories.length) return out;
  try {
    const rows = await db.asset.findMany({ where: { shopId, type: "VIDEO_AD", bodyJson: { contains: "Remember that time" } }, orderBy: { createdAt: "desc" }, take: 60, select: { id: true, title: true, bodyJson: true } });
    for (const r of rows) {
      let video = "";
      try { video = String((JSON.parse(r.bodyJson || "{}") as { videoUrl?: unknown }).videoUrl || ""); } catch { /* none */ }
      if (!video) continue;
      const m = memories.find((x) => filmIsOfMemory(r.bodyJson, x));
      if (m) (out[m.id] ||= []).push({ id: r.id, title: r.title || m.title, video });
    }
  } catch (e) { console.error("[memories] films read failed:", e instanceof Error ? e.message.slice(0, 160) : e); }
  return out;
}
