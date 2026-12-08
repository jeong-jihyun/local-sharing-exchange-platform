// sharing/core.py 규칙을 그대로 옮긴 것. 정확한 좌표는 공개하지 않는다.
// 금지 품목 검사는 단어 포함 검사라 놓치거나 잘못 거를 수 있다(완전하지 않음).

export const PROHIBITED = ["의약품", "처방약", "주류", "담배", "무기", "총", "칼날", "동물", "펫", "상품권", "현금"];
export const EXPIRE_DAYS = 14;

export type EnginePost = {
  id: string;
  kind: "offer" | "want";
  title: string;
  desc?: string;
  dong: string;
  lat: number;
  lon: number;
  posted: string; // YYYY-MM-DD
};

export function check(p: Pick<EnginePost, "title" | "desc" | "dong">): string[] {
  const text = p.title + (p.desc ?? "");
  const why = PROHIBITED.filter((w) => text.includes(w)).map((w) => `금지 품목 의심 '${w}'`);
  if (!p.dong) why.push("동네(동) 정보 없음");
  return why;
}

export function publicLocation(p: { dong: string; lat: number; lon: number }, nd = 2) {
  const f = 10 ** nd;
  return { dong: p.dong, lat: Math.round(p.lat * f) / f, lon: Math.round(p.lon * f) / f };
}

export function km(a: { lat: number; lon: number }, b: { lat: number; lon: number }) {
  const R = 6371.0;
  const rad = (d: number) => (d * Math.PI) / 180;
  const p1 = rad(a.lat), p2 = rad(b.lat), dp = p2 - p1, dl = rad(b.lon - a.lon);
  const h = Math.sin(dp / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function daysBetween(from: string, to: string) {
  return Math.round((Date.parse(to + "T00:00:00Z") - Date.parse(from + "T00:00:00Z")) / 86400000);
}

export const isActive = (p: { posted: string }, today: string, days = EXPIRE_DAYS) => daysBetween(p.posted, today) <= days;
export const isExpired = (p: { posted: string }, today: string, days = EXPIRE_DAYS) => !isActive(p, today, days);

export type Match = { want: string; offer: string; km: number; words: string[] };

export function match<T extends EnginePost>(posts: T[], today: string, maxKm = 2.0, days = EXPIRE_DAYS) {
  const ok: T[] = [], held: T[] = [];
  for (const p of posts.filter((x) => isActive(x, today, days))) (check(p).length ? held : ok).push(p);
  const offers = ok.filter((p) => p.kind === "offer");
  const wants = ok.filter((p) => p.kind === "want").sort((a, b) => a.posted.localeCompare(b.posted));
  const used = new Set<string>();
  const res: Match[] = [];
  for (const w of wants) {
    const wWords = new Set(w.title.split(/\s+/).filter(Boolean));
    const cands: { n: number; d: number; o: T; words: string[] }[] = [];
    for (const o of offers) {
      if (used.has(o.id)) continue;
      const words = [...new Set(o.title.split(/\s+/).filter(Boolean))].filter((x) => wWords.has(x));
      const d = km(w, o);
      if (words.length && d <= maxKm) cands.push({ n: -words.length, d, o, words: words.sort() });
    }
    if (cands.length) {
      cands.sort((a, b) => a.n - b.n || a.d - b.d || (a.o.id < b.o.id ? -1 : 1));
      const c = cands[0];
      used.add(c.o.id);
      res.push({ want: w.id, offer: c.o.id, km: Math.round(c.d * 100) / 100, words: c.words });
    }
  }
  return { matches: res, held };
}
