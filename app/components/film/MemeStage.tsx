/* A MEME STORY, PLAYED ON THE PAGE before it is made (lib/meme-story.ts) — the same beats, faces, words and seconds the finished video
 * has, over a plain dusk until its places are drawn; the card that opens the maker from the Movie Maker's home; the cast's shelf. */
import { useEffect } from "react";
import { beatSeconds, beatText, memeImg, type MemeStory } from "../../lib/meme-story";
import { ViralTemplates } from "./ViralTemplates";

type T = (source: string, params?: Record<string, string | number>) => string;

export function MemeStage({ story, playing, at, onAt }: { story: MemeStory; playing: boolean; at: number; onAt: (i: number) => void }) {
  const i = Math.min(at, story.beats.length - 1);
  const b = story.beats[i], last = i === story.beats.length - 1;
  useEffect(() => {
    if (!playing || !b) return;
    const id = window.setTimeout(() => onAt(last ? 0 : i + 1), beatSeconds(b, last) * 1000);
    return () => window.clearTimeout(id);
  }, [playing, i, b, last, onAt]);
  // (every face this story uses is asked for at once, so no line waits for its picture)
  useEffect(() => { for (const x of story.beats) if (x.who) new Image().src = memeImg(x.who === "a" ? story.a : story.b, x.face); }, [story]);
  if (!b) return null;
  return (
    <div className={`ms-stage p${b.at}`}>
      {b.who ? <img key={`${i}-${b.who}`} className={b.who === "b" ? "is-b" : "is-a"} src={memeImg(b.who === "a" ? story.a : story.b, b.face)} alt="" /> : null}
      <p className={b.who ? "" : "is-mid"} dir="auto">{beatText(b, last)}</p>
      {last && story.source ? <small>BASED ON A TRUE STORY</small> : null}
    </div>
  );
}

/** THE HOMES' CARD: the viral templates, one slider (ViralTemplates.tsx) */
export function MemeBanner({ t }: { t: T }) {
  return <ViralTemplates t={t} />;
}
export const MEME_CSS = `
.ms-stage{position:relative;overflow:hidden;width:100%;aspect-ratio:9/16;border-radius:26px;background:radial-gradient(90% 40% at 70% 16%,#5A6470,transparent),linear-gradient(#232A33,#0E1216 62%,#1B1F24);box-shadow:0 0 0 6px #14201A,0 26px 40px -24px rgba(20,32,26,.8)}
.ms-stage.p1{background:radial-gradient(80% 40% at 26% 14%,#C08A3E,transparent),linear-gradient(#4A3418,#1D140A 64%,#2A1E10)}.ms-stage.p2{background:radial-gradient(90% 44% at 50% 8%,#8FA7B8,transparent),linear-gradient(#4C5B66,#1B2126)}
.ms-stage>img{position:absolute;bottom:0;width:100%;animation:ms-in .14s ease-out}.ms-stage>.is-a{left:-12%}.ms-stage>.is-b{right:-12%;transform:scaleX(-1)}
@keyframes ms-in{from{translate:0 5%}}
.ms-stage>p{position:absolute;inset-inline:7%;top:11%;margin:0;text-align:center;font:800 clamp(17px,7.4cqw,25px)/1.22 Poppins,sans-serif;color:#fff;text-shadow:0 0 3px #000,0 2px 3px #000,1px 1px 0 #000,-1px -1px 0 #000;text-wrap:balance}.ms-stage>p.is-mid{top:44%}
.ms-stage>small{position:absolute;inset-inline:0;bottom:8%;text-align:center;font:700 11px Poppins,sans-serif;letter-spacing:.04em;color:#fff;text-shadow:0 1px 3px #000}
@media(prefers-reduced-motion:reduce){.ms-stage>img{animation:none}}
`;
