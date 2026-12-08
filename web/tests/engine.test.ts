// 파이썬 tests/test_all.py 와 같은 기준으로 TS 엔진이 같은 답을 내는지 확인한다.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { check, km, match, publicLocation, isActive, isExpired, type EnginePost } from "../src/lib/engine";

const T = "2026-11-11";
const rows = readFileSync(new URL("../../sample/posts.csv", import.meta.url), "utf-8").trim().split("\n").slice(1);
const posts: EnginePost[] = rows.map((l) => {
  const [id, kind, title, desc, dong, lat, lon, posted] = l.split(",");
  return { id, kind: kind as "offer" | "want", title, desc, dong, lat: +lat, lon: +lon, posted };
});
const P = Object.fromEntries(posts.map((p) => [p.id, p]));

describe("engine (core.py 이식)", () => {
  it("금지 품목 보류", () => {
    expect(check(P.o3).some((w) => w.includes("처방약"))).toBe(true);
    expect(check(P.o1)).toEqual([]);
  });
  it("동 누락", () => expect(check({ ...P.o1, dong: "" })).toContain("동네(동) 정보 없음"));
  it("좌표 반올림", () => {
    const pl = publicLocation(P.o1);
    expect(pl).toEqual({ dong: "역삼동", lat: 37.5, lon: 127.04 });
    expect(JSON.stringify(pl)).not.toContain("37.500622");
  });
  it("하버사인", () => {
    expect(km({ lat: 37.5, lon: 127 }, { lat: 37.5, lon: 127 })).toBe(0);
    const d = km({ lat: 37.5665, lon: 126.978 }, { lat: 35.1796, lon: 129.0756 });
    expect(d).toBeGreaterThan(320); expect(d).toBeLessThan(340);
  });
  it("만료 경계", () => {
    expect(posts.filter((p) => isExpired(p, T)).map((p) => p.id)).toEqual(["w3"]);
    expect(posts.filter((p) => isActive(p, T)).length).toBe(6);
  });
  it("매칭 짝·거리", () => {
    const { matches, held } = match(posts, T);
    const d = Object.fromEntries(matches.map((m) => [m.want, m]));
    expect(d.w1.offer).toBe("o1"); expect(d.w2.offer).toBe("o2"); expect(d.w3).toBeUndefined();
    expect(held.map((h) => h.id)).toEqual(["o3"]);
    expect(matches.every((m) => m.km <= 2)).toBe(true);
  });
  it("먼 글 제외", () => expect(match(posts, T, 0.01).matches).toEqual([]));
  it("나눔 글 한 번만", () => {
    const more = [...posts, { ...P.w1, id: "w9", posted: "2026-11-10" }];
    expect(match(more, T).matches.filter((m) => m.offer === "o1").length).toBe(1);
  });
});
