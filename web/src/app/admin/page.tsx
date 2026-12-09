"use client";
// 운영 검수: 관리자(nanum_admins)만. 자동 숨김 없이 관리자가 직접 결정한다(사용자 결정 2026-12-09).
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Icon } from "@/components/Icon";
import { Empty, StatusBadge, Thumb, TopBar } from "@/components/ui";
import type { Post } from "@/lib/data";
import { adminAct, adminReports, adminReviewPosts, type Report } from "@/lib/safety";
import { useStore } from "@/lib/store";

const ST: Record<Report["status"], string> = { open: "대기", hidden: "숨김", dismissed: "문제없음" };
const KIND: Record<Report["target_type"], string> = { post: "글", message: "메시지", user: "이웃" };

export default function Admin() {
  const { session, isAdmin, authReady, refreshServer } = useStore();
  const [tab, setTab] = useState<"open" | "review" | "done">("open");
  const [reports, setReports] = useState<Report[] | null>(null);
  const [posts, setPosts] = useState<Post[] | null>(null);
  const [busy, setBusy] = useState<string>("");
  const [msg, setMsg] = useState("");

  const load = useCallback(() => {
    if (!isAdmin) return;
    if (tab === "review") adminReviewPosts().then(setPosts).catch(() => setPosts([]));
    else adminReports(tab).then(setReports).catch(() => setReports([]));
  }, [isAdmin, tab]);
  useEffect(() => { setReports(null); setPosts(null); load(); }, [load]);

  async function act(key: string, kind: "post" | "message" | "report", id: string | number, action: "hide" | "approve" | "unhide" | "dismiss", done: string) {
    setBusy(key); setMsg("");
    try { await adminAct(kind, id, action); setMsg(done); load(); refreshServer(); } catch { setMsg("처리하지 못했어요. 다시 해 주세요."); }
    setBusy("");
  }

  if (!authReady) return null;
  if (!session || !isAdmin) return <><TopBar title="운영 검수" /><Empty icon="shield" title="관리자만 볼 수 있어요" desc="관리자 계정으로 로그인해 주세요." action={<Link href="/login?next=/admin" className="btn btn-secondary btn-sm">로그인</Link>} /></>;

  // 같은 대상에 대한 신고를 묶어 보여 준다
  const groups = new Map<string, Report[]>();
  for (const r of reports ?? []) {
    const k = r.target_type === "message" ? `m${r.message_id}` : r.target_type === "post" ? `p${r.post_id}` : `u${r.target_user_id}`;
    groups.set(k, [...(groups.get(k) ?? []), r]);
  }

  return (
    <>
      <TopBar title="운영 검수" />
      <p className="notice" style={{ marginBottom: 12 }}><Icon name="shield" size={18} />자동으로 숨기지 않아요. 내용을 보고 직접 결정해 주세요. 단어 검사는 완전하지 않아요.</p>
      <div className="chips" role="tablist" style={{ marginBottom: 12 }}>
        {([["open", "신고 대기"], ["review", "검수·숨김 글"], ["done", "처리 완료"]] as const).map(([k, l]) =>
          <button key={k} role="tab" aria-selected={tab === k} className={`chip${tab === k ? " on" : ""}`} onClick={() => setTab(k)}>{l}</button>)}
      </div>
      {msg && <p className="notice" role="status" style={{ marginBottom: 12 }}><Icon name="check" size={18} />{msg}</p>}

      {tab !== "review" && (reports === null ? <p className="meta">불러오는 중…</p> : !reports.length
        ? <Empty icon="check" title={tab === "open" ? "처리할 신고가 없어요" : "처리한 신고가 없어요"} />
        : <div style={{ display: "grid", gap: 12 }}>
          {[...groups.entries()].map(([k, rs]) => {
            const r = rs[0];
            const kind = r.target_type;
            return (
              <article key={k} className="card" style={{ padding: 14 }}>
                <div className="badges"><span className="badge st-reserved">{KIND[kind]}</span><span className={`badge ${r.status === "open" ? "st-review" : r.status === "hidden" ? "st-hidden" : "st-done"}`}>{ST[r.status]}</span><span className="badge" style={{ background: "#eef1ef" }}>신고 {rs.length}건</span></div>
                <p style={{ margin: "8px 0 4px", whiteSpace: "pre-wrap", wordBreak: "break-word" }}>{r.snapshot ?? "(이웃 자체 신고)"}</p>
                <p className="meta">대상 {r.target_nickname ?? "이웃"} · 사유 {[...new Set(rs.map((x) => x.reason))].join(", ")}</p>
                {rs.filter((x) => x.memo).map((x) => <p key={x.id} className="meta">“{x.memo}”</p>)}
                <p className="meta">{r.created_at.slice(0, 16).replace("T", " ")} 처음 신고{r.handled_at ? ` · ${r.handled_at.slice(0, 16).replace("T", " ")} 처리` : ""}</p>
                {r.post_id && <Link className="meta" style={{ textDecoration: "underline" }} href={kind === "message" ? `/posts/${r.post_id}/channel` : `/posts/${r.post_id}`}>{kind === "message" ? "상품 방 열기" : "글 열기"}</Link>}
                <div style={{ display: "flex", gap: 8, marginTop: 10, flexWrap: "wrap" }}>
                  {tab === "open" && kind !== "user" && <button className="btn btn-danger btn-sm" disabled={!!busy} onClick={() => act(k + "h", kind, kind === "post" ? r.post_id! : r.message_id!, "hide", "숨겼어요.")}>숨기기</button>}
                  {tab === "open" && <button className="btn btn-secondary btn-sm" disabled={!!busy} onClick={() => (kind === "user" ? Promise.all(rs.map((x) => adminAct("report", x.id, "dismiss"))).then(() => { setMsg("문제없음으로 처리했어요."); load(); }) : act(k + "d", kind, kind === "post" ? r.post_id! : r.message_id!, "dismiss", "문제없음으로 처리했어요."))}>문제없음</button>}
                  {tab === "done" && r.status === "hidden" && kind !== "user" && <button className="btn btn-secondary btn-sm" disabled={!!busy} onClick={() => act(k + "u", kind, kind === "post" ? r.post_id! : r.message_id!, "unhide", "숨김을 풀었어요.")}>숨김 풀기</button>}
                </div>
              </article>);
          })}
        </div>)}

      {tab === "review" && (posts === null ? <p className="meta">불러오는 중…</p> : !posts.length
        ? <Empty icon="check" title="검수·숨김 글이 없어요" />
        : <div style={{ display: "grid", gap: 12 }}>
          {posts.map((p) => (
            <article key={p.id} className="card" style={{ padding: 12, display: "flex", gap: 12 }}>
              <div style={{ width: 72, flex: "none" }}><Thumb post={p} ratio="1/1" /></div>
              <div style={{ minWidth: 0, flex: 1 }}>
                <div className="badges"><StatusBadge post={p} /></div>
                <b className="post-title" style={{ fontSize: 15 }}>{p.title}</b>
                <p className="meta">{p.author} · {p.review?.join(", ") || "신고로 숨김"}</p>
                <p className="meta" style={{ display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{p.desc}</p>
                <div style={{ display: "flex", gap: 8, marginTop: 8, flexWrap: "wrap" }}>
                  {p.status === "review" && <button className="btn btn-primary btn-sm" disabled={!!busy} onClick={() => act(p.id + "a", "post", p.id, "approve", "공개했어요.")}>통과(공개)</button>}
                  {p.status === "review" && <button className="btn btn-danger btn-sm" disabled={!!busy} onClick={() => act(p.id + "h", "post", p.id, "hide", "숨겼어요.")}>숨기기</button>}
                  {p.status === "hidden" && <button className="btn btn-secondary btn-sm" disabled={!!busy} onClick={() => act(p.id + "u", "post", p.id, "unhide", "숨김을 풀었어요.")}>숨김 풀기</button>}
                </div>
              </div>
            </article>))}
        </div>)}
    </>
  );
}
