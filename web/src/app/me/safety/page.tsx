"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Avatar } from "@/components/Art";
import { Icon } from "@/components/Icon";
import { Empty, TopBar } from "@/components/ui";
import { fetchBlocks, myReports, type Block, type Report } from "@/lib/safety";
import { useStore } from "@/lib/store";

const ST: Record<Report["status"], string> = { open: "확인 중", hidden: "숨김 처리됨", dismissed: "문제없음으로 처리" };
const KIND: Record<Report["target_type"], string> = { post: "글", message: "메시지", user: "이웃" };

export default function SafetyPage() {
  const { session, unblock } = useStore();
  const [tab, setTab] = useState<"block" | "report">("block");
  const [blocks, setBlocks] = useState<Block[] | null>(null);
  const [reports, setReports] = useState<Report[] | null>(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    if (!session) return;
    fetchBlocks().then(setBlocks).catch(() => { setBlocks([]); setErr("불러오지 못했어요."); });
    myReports().then((r) => setReports(r.filter((x) => x.target_user_id !== session.user.id))).catch(() => setReports([]));
  }, [session]);

  if (!session) return <><TopBar title="차단·신고 내역" /><Empty icon="shield" title="로그인이 필요해요" action={<Link href="/login?next=/me/safety" className="btn btn-primary btn-sm">로그인</Link>} /></>;

  return (
    <>
      <TopBar title="차단·신고 내역" />
      <div className="chips" role="tablist" style={{ marginBottom: 12 }}>
        <button role="tab" aria-selected={tab === "block"} className={`chip${tab === "block" ? " on" : ""}`} onClick={() => setTab("block")}>차단한 이웃 {blocks?.length ?? ""}</button>
        <button role="tab" aria-selected={tab === "report"} className={`chip${tab === "report" ? " on" : ""}`} onClick={() => setTab("report")}>내 신고 {reports?.length ?? ""}</button>
      </div>
      {err && <p className="err" role="alert">{err}</p>}
      {tab === "block" && (blocks === null ? <p className="meta">불러오는 중…</p> : !blocks.length
        ? <Empty icon="shield" title="차단한 이웃이 없어요" desc="글이나 메시지를 누르면 신고·차단할 수 있어요." />
        : <section className="card" style={{ padding: 0 }}>
          {blocks.map((b) => (
            <div key={b.blocked_id} className="menu-row">
              <Avatar name={b.blocked_nickname ?? "이웃"} size={32} />
              <span className="grow">{b.blocked_nickname ?? "이웃"}<span className="meta" style={{ display: "block" }}>{b.created_at.slice(0, 10)} 차단</span></span>
              <button className="btn btn-secondary btn-sm" onClick={async () => {
                try { await unblock(b.blocked_id); setBlocks((l) => (l ?? []).filter((x) => x.blocked_id !== b.blocked_id)); } catch { setErr("차단을 풀지 못했어요."); }
              }}>차단 풀기</button>
            </div>))}
        </section>)}
      {tab === "report" && (reports === null ? <p className="meta">불러오는 중…</p> : !reports.length
        ? <Empty icon="flag" title="신고한 내역이 없어요" />
        : <section className="card" style={{ padding: 0 }}>
          {reports.map((r) => (
            <div key={r.id} className="menu-row" style={{ alignItems: "flex-start" }}>
              <Icon name="flag" />
              <span className="grow" style={{ minWidth: 0 }}>
                <b>{KIND[r.target_type]} · {r.reason}</b> <span className={`badge ${r.status === "open" ? "st-review" : r.status === "hidden" ? "st-hidden" : "st-done"}`}>{ST[r.status]}</span>
                <span className="meta" style={{ display: "block", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.target_nickname ?? "이웃"} · {r.snapshot ?? "이웃 신고"}</span>
                <span className="meta" style={{ display: "block" }}>{r.created_at.slice(0, 10)} 신고</span>
              </span>
            </div>))}
        </section>)}
    </>
  );
}
