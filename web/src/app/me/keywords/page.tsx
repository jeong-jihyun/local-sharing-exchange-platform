"use client";
// 키워드 알림 (당근·번개장터 벤치마킹): 우리 동네(약 15km)에 키워드가 들어간 글이 공개되면 폰으로 알림
import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon } from "@/components/Icon";
import { PushToggle } from "@/components/PushToggle";
import { Empty, TopBar } from "@/components/ui";
import { addKeyword, fetchKeywords, removeKeyword } from "@/lib/extras";
import { useStore } from "@/lib/store";

export default function Keywords() {
  const { session, profile } = useStore();
  const [list, setList] = useState<string[] | null>(null);
  const [k, setK] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (session) fetchKeywords().then(setList).catch(() => setList([])); }, [session]);
  useEffect(() => { try { const v = sessionStorage.getItem("nanum.kw"); if (v) { setK(v); sessionStorage.removeItem("nanum.kw"); } } catch { /* 무시 */ } }, []);

  if (!session || !profile) return <><TopBar title="키워드 알림" /><Empty icon="bell" title="로그인하고 프로필을 만들면 쓸 수 있어요" action={<Link href="/login?next=/me/keywords" className="btn btn-primary btn-sm">로그인</Link>} /></>;

  async function add() {
    const v = k.trim();
    if (!v) return;
    setBusy(true); setErr("");
    const e = await addKeyword(v);
    if (e) setErr(e); else { setList((l) => [...(l ?? []), v.toLowerCase()]); setK(""); }
    setBusy(false);
  }

  return (
    <>
      <TopBar title="키워드 알림" />
      <p className="notice" style={{ marginBottom: 12 }}><Icon name="bell" size={18} />{profile.dong_name ?? "우리 동네"} 근처(약 15km)에 이 단어가 들어간 글이 올라오면 알려 드려요. 최대 10개.</p>
      <form className="search-box" style={{ marginTop: 0 }} onSubmit={(e) => { e.preventDefault(); void add(); }}>
        <Icon name="plus" size={20} />
        <input value={k} maxLength={20} onChange={(e) => setK(e.target.value)} placeholder="예: 유모차, 책상, 몬스테라" aria-label="새 키워드" enterKeyHint="done" />
        <button className="btn btn-primary btn-sm" disabled={busy || !k.trim() || (list?.length ?? 0) >= 10}>등록</button>
      </form>
      {err && <p className="err" role="alert">{err}</p>}
      <p className="label" style={{ margin: "16px 0 8px" }}>등록한 키워드 {list?.length ?? 0}/10</p>
      {list === null ? <p className="meta">불러오는 중…</p> : !list.length ? <p className="meta">아직 등록한 키워드가 없어요.</p> : (
        <div className="chips" style={{ flexWrap: "wrap" }}>
          {list.map((w) => (
            <span key={w} className="chip on" style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>{w}
              <button type="button" aria-label={`${w} 지우기`} style={{ color: "inherit", display: "inline-flex", minWidth: 24, minHeight: 24, alignItems: "center", justifyContent: "center" }}
                onClick={async () => { try { await removeKeyword(w); setList((l) => (l ?? []).filter((x) => x !== w)); } catch { setErr("지우지 못했어요"); } }}><Icon name="close" size={14} /></button>
            </span>))}
        </div>)}
      <div style={{ marginTop: 16 }}><PushToggle /></div>
      <p className="meta" style={{ marginTop: 8 }}>알림이 꺼져 있으면 키워드가 있어도 폰으로 오지 않아요.</p>
    </>
  );
}
