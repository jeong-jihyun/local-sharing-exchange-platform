// 현재 위치 → 가까운 동네 후보. 좌표는 이 함수 안에서만 쓰고 저장·표시하지 않는다.
import type { Dong } from "./data";
import { loadAllDongs, nearestFrom } from "./dongs";

export const SERVICE_RADIUS_KM = 10;

export type GpsResult =
  | { ok: true; near: { dong: Dong; km: number }[] }
  | { ok: false; reason: "denied" | "unavailable" | "timeout" | "unsupported" | "far" };

export function locateDong(): Promise<GpsResult> {
  return new Promise((resolve) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) return resolve({ ok: false, reason: "unsupported" });
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        let all: Dong[] = [];
        try { all = await loadAllDongs(); } catch { /* 목록을 못 받으면 샘플 동네에서 찾음 */ }
        const near = nearestFrom(all, pos.coords.latitude, pos.coords.longitude).filter((x) => x.km <= SERVICE_RADIUS_KM);
        resolve(near.length ? { ok: true, near } : { ok: false, reason: "far" });
      },
      (err) => resolve({ ok: false, reason: err.code === 1 ? "denied" : err.code === 3 ? "timeout" : "unavailable" }),
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 },
    );
  });
}

export const GPS_MESSAGE: Record<Exclude<GpsResult, { ok: true }>["reason"], string> = {
  denied: "위치 권한이 꺼져 있어요. 동네 이름으로 검색해 주세요. (브라우저 설정에서 위치를 허용하면 다시 쓸 수 있어요)",
  unavailable: "현재 위치를 찾지 못했어요. 동네 이름으로 검색해 주세요.",
  timeout: "위치 찾기가 너무 오래 걸려요. 동네 이름으로 검색해 주세요.",
  unsupported: "이 브라우저는 위치 찾기를 지원하지 않아요. 동네 이름으로 검색해 주세요.",
  far: "가까운 동네를 찾지 못했어요(국내만 지원). 동네 이름으로 검색해 주세요.",
};
