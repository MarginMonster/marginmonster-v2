/* WHAT THE WRITERS WERE TOLD — admin only (2026-12-18, the owner: "I WANT TO SEE what is said to the thinking writer at every
 * call and how its structured"). The last writer calls of this server process, whole and in order: the model, how hard it
 * thought, how the answer was asked for, how long it took, the exact words sent, the answer shape, and what came back.
 * Every other account gets a 404. Nothing is saved: a restart (a deploy) clears the list, the next script fills it again. */
import type { LoaderFunctionArgs } from "@remix-run/node";
import { json } from "@remix-run/node";
import { useLoaderData } from "@remix-run/react";
import { isAdminEmail } from "../lib/admin.server";
import { requireWebIdentity } from "../lib/web-auth.server";
import { writerCalls } from "../lib/anthropic.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { account } = await requireWebIdentity(request);
  if (!isAdminEmail(account.email)) throw json({ error: "Not found" }, { status: 404 });
  return json({ calls: writerCalls }, { headers: { "Cache-Control": "no-store" } });
};

/** what each call is FOR, in plain words (by the name its answer shape carries) */
const JOB: Record<string, string> = {
  film_treatment: "THE WRITER — writes the whole script from your idea",
  film_plan: "THE PLAN — lays the story out before it is written (long films only)",
  head_writer: "THE HEAD WRITER — reads the finished script against the brief and fixes what is off",
  cold_read: "THE COLD READ — watches the script knowing nothing, says what a viewer would not follow",
  beat_check: "THE BEAT CHECK — ticks each thing your idea asked for: is it on screen?",
  held_rewrite: "THE HELD SHOTS — rewrites a shot that tells a person to do nothing",
  line_fit: "THE LINE CHECK — each line said at the moment it belongs to",
  scene_actions: "THE ACTIONS — what each person does in the take",
};

const css = `
.lw{max-width:980px;margin:0 auto;padding:20px 16px 80px;font-family:Poppins,system-ui,sans-serif;color:#14201A}
.lw h1{font-size:22px;margin:0 0 4px}.lw p{margin:0 0 14px;font-size:14px;line-height:1.5;color:#3d4a43}
.lw table{width:100%;border-collapse:collapse;font-size:13px;margin:0 0 22px}
.lw th,.lw td{text-align:left;padding:7px 8px;border-bottom:1px solid #e3dfd2;vertical-align:top}
.lw th{font-size:11px;letter-spacing:.06em;text-transform:uppercase;color:#6b766f}
.lw td.n{font-variant-numeric:tabular-nums;white-space:nowrap}
.lw .slow{color:#a3341c;font-weight:600}
.lw details{border:1px solid #e3dfd2;border-radius:12px;margin:0 0 12px;background:#fffdf6}
.lw summary{cursor:pointer;padding:12px 14px;font-weight:600;font-size:14px;min-height:44px}
.lw summary small{display:block;font-weight:400;color:#6b766f;font-size:12px;margin-top:2px}
.lw .in{padding:0 14px 14px}
.lw h3{font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:#0C7A46;margin:14px 0 6px}
.lw pre{white-space:pre-wrap;word-break:break-word;font:12px/1.55 ui-monospace,Menlo,Consolas,monospace;background:#f6f3e8;border-radius:8px;padding:12px;margin:0;max-height:70vh;overflow:auto}
.lw .wrap{overflow-x:auto}
`;

export default function LabWriter() {
  const { calls } = useLoaderData<typeof loader>();
  const total = calls.reduce((a, c) => a + (c.seconds || 0), 0);
  return (
    <main className="lw">
      <style dangerouslySetInnerHTML={{ __html: css }} />
      <h1>What the writers were told</h1>
      <p>
        Every call the writers made since this server last started, in order — newest script at the bottom. {calls.length} call{calls.length === 1 ? "" : "s"}
        {total ? `, ${total} s of thinking-writer time` : ""}. A deploy clears this list; write a script and reload to fill it.
      </p>
      {calls.length === 0 ? <p>Nothing yet — start a script in the Movie Maker, then reload this page.</p> : (
        <div className="wrap">
          <table>
            <thead><tr><th>#</th><th>Time (UTC)</th><th>Job</th><th>Model</th><th>Thinking</th><th>Seconds</th><th>Tokens out</th><th>Brief size</th></tr></thead>
            <tbody>
              {calls.map((c, i) => (
                <tr key={i}>
                  <td className="n">{i + 1}</td>
                  <td className="n">{c.at.slice(11, 19)}</td>
                  <td>{(JOB[c.name] || c.name).split(" — ")[0]}</td>
                  <td>{c.model.replace("claude-", "")}</td>
                  <td>{c.effort}</td>
                  <td className={`n${c.seconds > 90 ? " slow" : ""}`}>{c.seconds || "—"}</td>
                  <td className="n">{c.tokensOut ? c.tokensOut.toLocaleString() : "—"}</td>
                  <td className="n">{c.prompt.length.toLocaleString()} chars</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {calls.map((c, i) => (
        <details key={i}>
          <summary>
            {i + 1}. {JOB[c.name] || c.name}
            <small>{c.model} · thinking: {c.effort} · answer asked as: {c.way} · {c.seconds ? `${c.seconds} s · ` : ""}{c.prompt.length.toLocaleString()} characters sent</small>
          </summary>
          <div className="in">
            <h3>The brief, word for word</h3>
            <pre>{c.prompt}</pre>
            {c.schema ? (<><h3>The answer shape it must fill in</h3><pre>{c.schema}</pre></>) : null}
            <h3>What came back</h3>
            <pre>{c.answer || "(nothing kept)"}</pre>
          </div>
        </details>
      ))}
    </main>
  );
}
