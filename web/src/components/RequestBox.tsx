"use client";
// 받고 싶어요 신청(신청자 쪽): 신청·취소·결과 보기
import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon } from "./Icon";
import { Sheet } from "./ui";
import type { Post } from "@/lib/data";
import { fetchMyRequests, sendRequest, setRequestStatus, type Req } from "@/lib/posts";
import { useStore } from "@/lib/store";

export function RequestBox({ post, closed, onDemo }: { post: Post; closed: boolean; onDemo: () => void }) {
  const { session, profile, refreshServer } = useStore();
  const [mine, setMine] = useState<Req | null>(null);
  const [open, setOpen] = useState(false);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const uid = session?.user.id;

  useEffect(() => {
    if (!uid || !post.server) return;
    fetchMyRequests(uid).then((r) => setMine(r.find((x) => x.post_id === post.id) ?? null)).catch(() => {});
  }, [uid, post.id, post.server]);

  const cta = post.kind === "want" ? "가지고 있어요" : post.kind === "exchange" ? "교환 신청하기" : "받고 싶어요 신청";
  const phone = /\d{2,4}[- ]?\d{3,4}[- ]?\d{4}/.test(msg);

  if (!post.server) return <button className="btn btn-primary" disabled={closed} onClick={onDemo}>{closed ? "마감된 글" : cta}</button>;
  if (!session) return <Link className="btn btn-primary" href={`/login?next=/posts/${post.id}`}>로그인하고 {cta}</Link>;
  if (!profile) return <Link className="btn btn-primary" href={`/login?next=/posts/${post.id}`}>프로필 만들고 {cta}</Link>;

  if (mine && mine.status === "chosen") return <Link className="btn btn-primary" href="/chat"><Icon name="chat" size={18} />선택됐어요! 채팅하기</Link>;
  if (mine && mine.status === "declined") return <span className="req-state">다른 이웃에게 나눔됐어요</span>;
  if (mine && mine.status === "pending") {
    return (
      <button className="btn btn-secondary" disabled={busy} onClick={async () => {
        setBusy(true); try { setMine(await setRequestStatus(mine.id, "cancelled")); refreshServer(); } catch { setErr("취소하지 못했어요"); } setBusy(false);
      }}>신청함 · 취소하기</button>
    );
  }
  return (
    <>
      <button className="btn btn-primary" disabled={closed} onClick={() => setOpen(true)}>{closed ? "마감된 글" : cta}</button>
      {open && (
        <Sheet title={cta} onClose={() => setOpen(false)}>
          <p className="meta" style={{ marginBottom: 8 }}>글쓴이가 신청한 이웃 중에서 골라요. 선택되면 채팅으로 약속을 정해요.</p>
          <label className="field" style={{ marginTop: 0 }}>
            <span className="label">한마디 (선택)</span>
            <textarea className="textarea" style={{ minHeight: 90 }} maxLength={100} value={msg} onChange={(e) => setMsg(e.target.value)}
              placeholder="예) 평일 저녁에 받으러 갈 수 있어요" />
            <span className="hint" style={{ textAlign: "right" }}>{msg.length}/100</span>
          </label>
          {phone && <p className="notice warn" style={{ marginTop: 8 }}><Icon name="shield" size={18} />전화번호는 적지 마세요. 선택되면 채팅으로 이야기해요.</p>}
          {err && <p className="err" role="alert">{err}</p>}
          <button className="btn btn-primary btn-block" style={{ marginTop: 12 }} disabled={busy || phone} onClick={async () => {
            setBusy(true); setErr("");
            try { setMine(await sendRequest(post.id, uid!, profile.nickname, msg.trim(), mine ?? undefined)); setOpen(false); refreshServer(); }
            catch { setErr("신청하지 못했어요. 이미 마감됐거나 인터넷 연결이 불안정해요."); }
            setBusy(false);
          }}>{busy ? "보내는 중…" : "신청하기"}</button>
        </Sheet>
      )}
    </>
  );
}
