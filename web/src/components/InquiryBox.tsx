"use client";
// 글 상세 아래 버튼: 채팅으로 문의하기(방 개설 → 대화방으로 이동)
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Icon } from "./Icon";
import type { Post } from "@/lib/data";
import { fetchChats, startChat, type Chat } from "@/lib/chat";
import { useStore } from "@/lib/store";

export function InquiryBox({ post, onDemo }: { post: Post; onDemo: () => void }) {
  const { session, profile } = useStore();
  const router = useRouter();
  const [mine, setMine] = useState<Chat | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const uid = session?.user.id;

  useEffect(() => {
    if (!uid || !post.server) return;
    fetchChats().then((c) => setMine(c.find((x) => x.post_id === post.id && x.requester_id === uid) ?? null)).catch(() => {});
  }, [uid, post.id, post.server]);

  const closed = post.status === "done" || post.status === "expired";
  if (!post.server) return <button className="btn btn-primary" onClick={onDemo}><Icon name="chat" size={18} />채팅으로 문의하기</button>;
  if (mine) return <Link className="btn btn-primary" href={`/chat/${mine.id}`}><Icon name="chat" size={18} />{mine.chosen ? "선택됐어요 · 대화 이어가기" : "대화 이어가기"}</Link>;
  if (closed) return <span className="req-state">마감된 글</span>;
  if (post.status === "reserved") return <span className="req-state">다른 이웃과 예약중이에요</span>;
  if (!session) return <Link className="btn btn-primary" href={`/login?next=/posts/${post.id}`}>로그인하고 문의하기</Link>;
  if (!profile) return <Link className="btn btn-primary" href={`/login?next=/posts/${post.id}`}>프로필 만들고 문의하기</Link>;
  return (
    <>
      <button className="btn btn-primary" disabled={busy} onClick={async () => {
        setBusy(true); setErr("");
        try { router.push(`/chat/${await startChat(post.id)}`); } catch { setErr("채팅방을 열지 못했어요. 다시 눌러 주세요."); setBusy(false); }
      }}><Icon name="chat" size={18} />{busy ? "채팅방 여는 중…" : "채팅으로 문의하기"}</button>
      {err && <span className="err" role="alert" style={{ position: "absolute", top: -22, right: 16 }}>{err}</span>}
    </>
  );
}
