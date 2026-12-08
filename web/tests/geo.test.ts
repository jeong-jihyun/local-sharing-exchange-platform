import { describe, expect, it } from "vitest";
import { nearestDong, SERVICE_RADIUS_KM } from "../src/lib/geo";

describe("GPS → 가까운 동", () => {
  it("역삼역 근처 → 역삼동", () => expect(nearestDong(37.5006, 127.0364).dong.name).toBe("역삼동"));
  it("정자역 근처 → 정자동", () => expect(nearestDong(37.3670, 127.1083).dong.name).toBe("정자동"));
  it("부산은 서비스 반경 밖", () => expect(nearestDong(35.1796, 129.0756).km).toBeGreaterThan(SERVICE_RADIUS_KM));
  it("결과에 원본 좌표가 남지 않음", () => {
    const r = nearestDong(37.500622, 127.036456);
    expect(JSON.stringify(r)).not.toContain("37.500622");
  });
});

import { nearbyDongs } from "../src/lib/geo";
describe("가까운 동네 후보", () => {
  it("정자역 근처 후보 3개, 가까운 순, 첫째는 정자동", () => {
    const n = nearbyDongs(37.367, 127.1083);
    expect(n.length).toBe(3); expect(n[0].dong.name).toBe("정자동");
    expect(n[0].km).toBeLessThanOrEqual(n[1].km);
  });
});
