import { dongOf, type Post } from "./data";
import type { EnginePost } from "./engine";

// 화면 글 → 엔진 글. 좌표는 동 중심(공개용)만 쓴다.
export function toEngine(p: Post): EnginePost & { src: Post } {
  const d = dongOf(p.dongId);
  return { id: p.id, kind: p.kind === "want" ? "want" : "offer", title: p.title, desc: p.desc, dong: d.name, lat: d.lat, lon: d.lon, posted: p.posted, src: p };
}
