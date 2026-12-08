import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { nearestFrom, searchDongs } from "../src/lib/dongs";
import type { Dong } from "../src/lib/data";

const rows: [string, string, string, number, number][] = JSON.parse(readFileSync(new URL("../public/data/dongs.json", import.meta.url), "utf-8"));
const ALL: Dong[] = rows.map(([id, gu, name, lat, lon]) => ({ id, gu, name, lat, lon }));

describe("전국 행정동 목록", () => {
  it("3,000개 이상, 코드 중복 없음", () => {
    expect(ALL.length).toBeGreaterThan(3000);
    expect(new Set(ALL.map((d) => d.id)).size).toBe(ALL.length);
  });
  it("'분당 정자' 검색 → 성남시 분당구 정자동들만", () => {
    const r = searchDongs(ALL, "분당 정자");
    expect(r.length).toBeGreaterThanOrEqual(3);
    expect(r.every((d) => d.gu.includes("분당") && d.name.startsWith("정자"))).toBe(true);
  });
  it("'역삼' 검색 → 서울 강남구 역삼1·2동 포함", () => {
    expect(searchDongs(ALL, "역삼").map((d) => d.name)).toEqual(expect.arrayContaining(["역삼1동", "역삼2동"]));
  });
  it("빈 검색어는 결과 없음", () => expect(searchDongs(ALL, "  ")).toEqual([]));
});

describe("현재 위치 → 가까운 동네 후보", () => {
  it("정자역 근처 후보 3개, 가까운 순, 모두 분당구", () => {
    const n = nearestFrom(ALL, 37.367, 127.1083);
    expect(n.length).toBe(3);
    expect(n[0].km).toBeLessThanOrEqual(n[1].km);
    expect(n.every((x) => x.dong.gu.includes("분당"))).toBe(true);
  });
  it("결과에 입력 좌표가 남지 않음", () => {
    expect(JSON.stringify(nearestFrom(ALL, 37.500622, 127.036456))).not.toContain("37.500622");
  });
});
