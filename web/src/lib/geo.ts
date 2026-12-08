// GPS 좌표로 가장 가까운 동을 찾는다. 좌표는 이 함수 안에서만 쓰고 저장·표시하지 않는다.
import { DONGS, type Dong } from "./data";
import { km } from "./engine";

export const SERVICE_RADIUS_KM = 5;

export function nearestDong(lat: number, lon: number): { dong: Dong; km: number } {
  let best = DONGS[0], bestKm = Infinity;
  for (const d of DONGS) { const x = km({ lat, lon }, d); if (x < bestKm) { best = d; bestKm = x; } }
  return { dong: best, km: bestKm };
}

// 가까운 순으로 n개 (거리는 동 중심 기준, 소수 첫째 자리)
export function nearbyDongs(lat: number, lon: number, n = 3) {
  return DONGS.map((d) => ({ dong: d, km: Math.round(km({ lat, lon }, d) * 10) / 10 }))
    .sort((a, b) => a.km - b.km).slice(0, n);
}

export type GpsResult =
  | { ok: true; dong: Dong; km: number; near: { dong: Dong; km: number }[] }
  | { ok: false; reason: "denied" | "unavailable" | "timeout" | "unsupported" | "far"; dong?: Dong; km?: number };

export function locateDong(): Promise<GpsResult> {
  return new Promise((resolve) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) return resolve({ ok: false, reason: "unsupported" });
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const r = nearestDong(pos.coords.latitude, pos.coords.longitude);
        const near = nearbyDongs(pos.coords.latitude, pos.coords.longitude).filter((x) => x.km <= SERVICE_RADIUS_KM);
        resolve(r.km <= SERVICE_RADIUS_KM ? { ok: true, ...r, near } : { ok: false, reason: "far", ...r });
      },
      (err) => resolve({ ok: false, reason: err.code === 1 ? "denied" : err.code === 3 ? "timeout" : "unavailable" }),
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 },
    );
  });
}

export const GPS_MESSAGE: Record<Exclude<GpsResult, { ok: true }>["reason"], string> = {
  denied: "위치 권한이 꺼져 있어요. 목록에서 동네를 골라 주세요. (브라우저 설정에서 위치를 허용하면 다시 쓸 수 있어요)",
  unavailable: "현재 위치를 찾지 못했어요. 목록에서 동네를 골라 주세요.",
  timeout: "위치 찾기가 너무 오래 걸려요. 목록에서 동네를 골라 주세요.",
  unsupported: "이 브라우저는 위치 찾기를 지원하지 않아요. 목록에서 골라 주세요.",
  far: "아직 서비스하지 않는 지역이에요. 목록에서 가까운 동네를 골라 주세요.",
};
