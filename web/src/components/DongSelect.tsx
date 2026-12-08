"use client";
import { useState } from "react";
import { Icon } from "./Icon";
import { DONGS } from "@/lib/data";
import { GPS_MESSAGE, locateDong } from "@/lib/geo";

// GPS로 가까운 동 찾기 + 목록에서 고르기. 좌표는 보여 주지도 저장하지도 않는다.
export function DongSelect({ value, onPick }: { value: string; onPick: (dongId: string, by: "gps" | "manual") => void }) {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ text: string; warn: boolean } | null>(null);

  async function gps() {
    setBusy(true); setMsg(null);
    const r = await locateDong();
    setBusy(false);
    if (r.ok) { onPick(r.dong.id, "gps"); setMsg({ text: `현재 위치에서 가장 가까운 ${r.dong.gu} ${r.dong.name}(으)로 정했어요`, warn: false }); }
    else setMsg({ text: GPS_MESSAGE[r.reason], warn: true });
  }

  return (
    <div>
      <button className="btn btn-secondary btn-block" onClick={gps} disabled={busy} aria-busy={busy}>
        <Icon name="gps" size={20} /> {busy ? "위치 찾는 중…" : "현재 위치로 동네 찾기"}
      </button>
      {msg && <p className={`notice${msg.warn ? " warn" : ""}`} style={{ marginTop: 8 }} role="status">{msg.text}</p>}
      <p className="meta" style={{ margin: "14px 0 6px" }}>또는 목록에서 고르기 · 위치는 동 이름까지만 공개돼요</p>
      <ul className="list">
        {DONGS.map((x) => (
          <li key={x.id}>
            <button className={`list-row${x.id === value ? " on" : ""}`} onClick={() => { onPick(x.id, "manual"); setMsg(null); }} aria-pressed={x.id === value}>
              <span>{x.gu} <b>{x.name}</b></span>
              {x.id === value && <Icon name="check" size={18} />}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
