"use client";
import { useState } from "react";
import { Icon } from "./Icon";
import { DONGS, type Dong } from "@/lib/data";
import { GPS_MESSAGE, locateDong } from "@/lib/geo";

// 현재 위치로 가까운 동네 후보를 찾아 보여 주고, 사용자가 직접 고른다(자동 지정 안 함).
// 좌표는 후보 계산에만 쓰고 보여 주지도 저장하지도 않는다.
export function DongSelect({ value, onPick }: { value: string; onPick: (dongId: string, by: "gps" | "manual") => void }) {
  const [busy, setBusy] = useState(false);
  const [near, setNear] = useState<{ dong: Dong; km: number }[] | null>(null);
  const [warn, setWarn] = useState("");

  async function gps() {
    setBusy(true); setWarn(""); setNear(null);
    const r = await locateDong();
    setBusy(false);
    if (r.ok) setNear(r.near);
    else setWarn(GPS_MESSAGE[r.reason]);
  }

  const row = (d: Dong, by: "gps" | "manual", extra?: string) => (
    <li key={by + d.id}>
      <button className={`list-row${d.id === value ? " on" : ""}`} onClick={() => onPick(d.id, by)} aria-pressed={d.id === value}>
        <span>{d.gu} <b>{d.name}</b>{extra && <span className="meta" style={{ display: "inline", marginLeft: 6 }}>{extra}</span>}</span>
        {d.id === value ? <Icon name="check" size={18} /> : <span className="meta">선택</span>}
      </button>
    </li>
  );

  return (
    <div>
      <button className="btn btn-secondary btn-block" onClick={gps} disabled={busy} aria-busy={busy}>
        <Icon name="gps" size={20} /> {busy ? "위치 찾는 중…" : "현재 위치로 동네 찾기"}
      </button>
      {warn && <p className="notice warn" style={{ marginTop: 8 }} role="status">{warn}</p>}
      {near && (
        <div className="card" style={{ marginTop: 8, padding: "4px 8px" }} role="status">
          <p className="meta" style={{ padding: "8px 8px 0" }}>현재 위치에서 가까운 동네예요. 눌러서 골라 주세요.</p>
          <ul className="list">{near.map((x, i) => row(x.dong, "gps", i === 0 ? `가장 가까움 · 약 ${x.km}km` : `약 ${x.km}km`))}</ul>
        </div>
      )}
      <p className="meta" style={{ margin: "14px 0 6px" }}>또는 목록에서 고르기 · 위치는 동 이름까지만 공개돼요</p>
      <ul className="list">{DONGS.map((d) => row(d, "manual"))}</ul>
    </div>
  );
}
