// 전국 행정동 목록(public/data/dongs.json, 행정안전부 행정동 경계 기반 중심점) 불러오기·검색
import { DONGS, type Dong } from "./data";
import { km } from "./engine";

let cache: Promise<Dong[]> | null = null;
export function loadAllDongs(): Promise<Dong[]> {
  if (!cache) {
    cache = fetch("/data/dongs.json")
      .then((r) => { if (!r.ok) throw new Error("동네 목록을 불러오지 못했어요"); return r.json(); })
      .then((rows: [string, string, string, number, number][]) => rows.map(([id, gu, name, lat, lon]) => ({ id, gu, name, lat, lon })))
      .catch((e) => { cache = null; throw e; });
  }
  return cache;
}

const norm = (s: string) => s.replace(/\s+/g, "").toLowerCase();

// "분당 정자", "정자1동", "역삼" 처럼 띄어 쓴 낱말이 모두 들어간 동을 찾는다
export function searchDongs(all: Dong[], q: string, limit = 30): Dong[] {
  const words = q.trim().split(/\s+/).filter(Boolean).map(norm);
  if (!words.length) return [];
  const hit = all.filter((d) => { const t = norm(d.gu + d.name); return words.every((w) => t.includes(w)); });
  const first = norm(q).length ? words[words.length - 1] : "";
  return hit.sort((a, b) => Number(!norm(a.name).startsWith(first)) - Number(!norm(b.name).startsWith(first)) || a.name.localeCompare(b.name, "ko")).slice(0, limit);
}

export function nearestFrom(all: Dong[], lat: number, lon: number, n = 3) {
  return (all.length ? all : DONGS).map((d) => ({ dong: d, km: Math.round(km({ lat, lon }, d) * 10) / 10 }))
    .sort((a, b) => a.km - b.km).slice(0, n);
}
