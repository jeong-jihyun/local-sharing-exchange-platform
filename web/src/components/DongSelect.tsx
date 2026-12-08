"use client";
import { useEffect, useMemo, useState } from "react";
import { Icon } from "./Icon";
import { DONGS, type Dong } from "@/lib/data";
import { loadAllDongs, searchDongs } from "@/lib/dongs";
import { GPS_MESSAGE, locateDong } from "@/lib/geo";

// 전국 행정동 검색 + 현재 위치로 가까운 동네 후보. 자동 지정하지 않고 사용자가 고른다.
export function DongSelect({ value, onPick }: { value: string; onPick: (dong: Dong, by: "gps" | "manual") => void }) {
  const [busy, setBusy] = useState(false);
  const [near, setNear] = useState<{ dong: Dong; km: number }[] | null>(null);
  const [warn, setWarn] = useState("");
  const [q, setQ] = useState("");
  const [all, setAll] = useState<Dong[] | null>(null);
  const [loadErr, setLoadErr] = useState("");

  useEffect(() => {
    loadAllDongs().then(setAll).catch((e: Error) => setLoadErr(e.message));
  }, []);
  const results = useMemo(() => (all ? searchDongs(all, q) : []), [all, q]);

  async function gps() {
    setBusy(true); setWarn(""); setNear(null);
    const r = await locateDong();
    setBusy(false);
    if (r.ok) setNear(r.near); else setWarn(GPS_MESSAGE[r.reason]);
  }

  const row = (d: Dong, by: "gps" | "manual", extra?: string) => (
    <li key={by + d.id}>
      <button className={`list-row${d.id === value ? " on" : ""}`} onClick={() => onPick(d, by)} aria-pressed={d.id === value}>
        <span style={{ minWidth: 0 }}>{d.gu} <b>{d.name}</b>{extra && <span className="meta" style={{ display: "inline", marginLeft: 6 }}>{extra}</span>}</span>
        {d.id === value ? <Icon name="check" size={18} /> : <span className="meta" style={{ flex: "none" }}>선택</span>}
      </button>
    </li>
  );

  return (
    <div>
      <div className="search-box" style={{ marginTop: 0 }}>
        <Icon name="search" size={20} />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="동네 이름 검색 (예: 정자동, 분당 수내)" aria-label="동네 이름 검색" enterKeyHint="search" />
        {q && <button className="icon-btn" style={{ width: 36, height: 36 }} onClick={() => setQ("")} aria-label="검색어 지우기"><Icon name="close" size={18} /></button>}
      </div>
      {q.trim() ? (
        <div style={{ marginTop: 8 }}>
          {loadErr && <p className="notice warn">{loadErr}. 새로고침해 주세요.</p>}
          {!all && !loadErr && <p className="meta">전국 동네 목록을 불러오는 중…</p>}
          {all && <p className="meta" style={{ margin: "4px 0" }}>검색 결과 {results.length}{results.length === 30 ? "+ (더 자세히 써 주세요)" : ""}개</p>}
          <ul className="list">{results.map((d) => row(d, "manual"))}</ul>
          {all && !results.length && <p className="meta" style={{ padding: "12px 0" }}>찾는 동네가 없어요. 행정동 이름(예: 정자1동)이나 구 이름과 함께 써 보세요.</p>}
        </div>
      ) : (
        <>
          <button className="btn btn-secondary btn-block" style={{ marginTop: 10 }} onClick={gps} disabled={busy} aria-busy={busy}>
            <Icon name="gps" size={20} /> {busy ? "위치 찾는 중…" : "현재 위치로 가까운 동네 찾기"}
          </button>
          {warn && <p className="notice warn" style={{ marginTop: 8 }} role="status">{warn}</p>}
          {near && (
            <div className="card" style={{ marginTop: 8, padding: "4px 8px" }} role="status">
              <p className="meta" style={{ padding: "8px 8px 0" }}>현재 위치에서 가까운 동네예요. 눌러서 골라 주세요.</p>
              <ul className="list">{near.map((x, i) => row(x.dong, "gps", i === 0 ? `가장 가까움 · 약 ${x.km}km` : `약 ${x.km}km`))}</ul>
            </div>
          )}
          <p className="meta" style={{ margin: "14px 0 6px" }}>샘플 글이 있는 동네 · 위치는 동 이름까지만 공개돼요</p>
          <ul className="list">{DONGS.map((d) => row(d, "manual"))}</ul>
        </>
      )}
    </div>
  );
}
