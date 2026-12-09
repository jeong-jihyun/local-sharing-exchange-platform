"use client";
// 내 글 관리: 상태(진행중·예약중·나눔완료), 고치기, 지우기
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { fetchChannel } from "@/lib/channel";
import { bumpPost } from "@/lib/extras";
import { Icon } from "./Icon";
import { Sheet } from "./ui";
import { CATEGORIES, type CategoryId, type Post, type Status } from "@/lib/data";
import { useStore } from "@/lib/store";

const STEPS: { id: Status; name: string }[] = [
  { id: "open", name: "진행중" }, { id: "reserved", name: "예약중" }, { id: "done", name: "나눔완료" },
];

export function OwnerPanel({ post }: { post: Post }) {
  const { editPost, removePost, refreshServer } = useStore();
  const [bumpMsg, setBumpMsg] = useState("");
  const [asked, setAsked] = useState<number | null>(null);
  useEffect(() => { if (post.server) fetchChannel(post.id).then((m) => setAsked(new Set(m.filter((x) => x.sender_id !== post.ownerId).map((x) => x.sender_id)).size)).catch(() => setAsked(0)); }, [post.id, post.server, post.ownerId]);
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [title, setTitle] = useState(post.title);
  const [desc, setDesc] = useState(post.desc);
  const [category, setCategory] = useState<CategoryId>(post.category);
  const [ex, setEx] = useState(post.exchangeWant ?? "");

  const run = async (f: () => Promise<void>) => {
    setBusy(true); setErr("");
    try { await f(); } catch { setErr("저장하지 못했어요. 인터넷 연결을 확인하고 다시 해 주세요."); }
    setBusy(false);
  };

  const inReview = post.status === "review";
  const expired = post.status === "expired";

  return (
    <section className="card owner" aria-label="내 글 관리">
      <p className="label" style={{ margin: 0 }}>내 글 관리</p>
      {post.server ? (
        <>
          <div className="seg" role="radiogroup" aria-label="글 상태" style={{ marginTop: 10 }}>
            {STEPS.map((s) => (
              <button key={s.id} role="radio" aria-checked={post.status === s.id} className={post.status === s.id ? "on" : ""}
                disabled={busy || inReview || expired} onClick={() => post.status !== s.id && run(() => editPost(post.id, { status: s.id }))}>{s.name}</button>
            ))}
          </div>
          {inReview && <p className="meta" style={{ marginTop: 6 }}>검수중인 글은 상태를 바꿀 수 없어요. 문제 단어를 고치면 다시 공개돼요.</p>}
          {expired && <p className="meta" style={{ marginTop: 6 }}>14일이 지나 만료된 글이에요.</p>}
        </>
      ) : <p className="meta" style={{ marginTop: 6 }}>이 기기에만 저장된 글이에요(로그인 전에 쓴 글).</p>}
      {post.server && (
        <div style={{ marginTop: 14 }} id="inquirers">
          <p className="label" style={{ margin: "0 0 6px" }}>상품 방 · 문의한 이웃 {asked ?? "…"}명{post.chosenNickname && ` · ${post.chosenNickname}님과 예약중`}</p>
          <Link href={`/posts/${post.id}/channel`} className="btn btn-primary btn-sm btn-block"><Icon name="chat" size={16} />내 상품 방 열기</Link>
        </div>
      )}
      {post.server && (post.status === "open" || post.status === "reserved") && (() => {
        const wait = post.bumpedAt ? 24 - (Date.now() - new Date(post.bumpedAt).getTime()) / 3600000 : 0;
        return (
          <div style={{ marginTop: 10 }}>
            <button className="btn btn-secondary btn-sm btn-block" disabled={busy || wait > 0} onClick={async () => {
              setBusy(true); setBumpMsg("");
              const e = await bumpPost(post.id);
              setBumpMsg(e ?? "끌어올렸어요! 동네 목록 맨 위에 보이고, 오늘부터 14일 동안 다시 보여요."); if (!e) refreshServer();
              setBusy(false);
            }}><Icon name="down" size={16} className="flip" />{wait > 0 ? `끌어올리기 · ${Math.ceil(wait)}시간 뒤 가능` : "끌어올리기 (하루 1번)"}</button>
            {bumpMsg && <p className="meta" role="status" style={{ marginTop: 6 }}>{bumpMsg}</p>}
          </div>
        );
      })()}
      <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
        {post.server && <button className="btn btn-secondary btn-sm" style={{ flex: 1 }} onClick={() => setEditing(true)} disabled={busy}><Icon name="spark" size={16} />고치기</button>}
        <button className="btn btn-sm btn-danger" style={{ flex: 1 }} onClick={() => setDeleting(true)} disabled={busy}><Icon name="close" size={16} />지우기</button>
      </div>
      {err && <p className="err" role="alert" style={{ marginTop: 8 }}>{err}</p>}

      {editing && (
        <Sheet title="글 고치기" onClose={() => setEditing(false)}>
          <label className="field" style={{ marginTop: 0 }}><span className="label">제목</span>
            <input className="input" value={title} maxLength={80} onChange={(e) => setTitle(e.target.value)} /></label>
          <label className="field"><span className="label">카테고리</span>
            <select className="select" value={category} onChange={(e) => setCategory(e.target.value as CategoryId)}>
              {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select></label>
          {post.kind === "exchange" && <label className="field"><span className="label">원하는 교환품</span>
            <input className="input" value={ex} maxLength={80} onChange={(e) => setEx(e.target.value)} /></label>}
          <label className="field"><span className="label">설명</span>
            <textarea className="textarea" value={desc} maxLength={1000} onChange={(e) => setDesc(e.target.value)} /></label>
          {err && <p className="err" role="alert">{err}</p>}
          <button className="btn btn-primary btn-block" style={{ marginTop: 16 }} disabled={busy || !title.trim()}
            onClick={() => run(async () => { await editPost(post.id, { title: title.trim(), description: desc.trim(), category, exchange_want: post.kind === "exchange" ? ex.trim() || null : null }); setEditing(false); })}>
            {busy ? "저장 중…" : "저장"}</button>
          <p className="meta" style={{ marginTop: 8 }}>사진은 고칠 수 없어요. 사진을 바꾸려면 글을 지우고 다시 올려 주세요.</p>
        </Sheet>
      )}

      {deleting && (
        <Sheet title="글을 지울까요?" onClose={() => setDeleting(false)}>
          <p style={{ margin: "0 0 16px" }}><b>{post.title}</b> 글과 사진이 모두 지워지고 되돌릴 수 없어요.</p>
          <div style={{ display: "flex", gap: 8 }}>
            <button className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setDeleting(false)}>취소</button>
            <button className="btn btn-danger" style={{ flex: 1 }} disabled={busy}
              onClick={() => run(async () => { await removePost(post); router.replace("/me"); })}>{busy ? "지우는 중…" : "지우기"}</button>
          </div>
        </Sheet>
      )}
    </section>
  );
}

// 내 글 상세 맨 위 띠: 내 글임을 분명히 + 문의한 이웃 수
export function MyBand({ post }: { post: Post }) {
  const [n, setN] = useState<number | null>(null);
  useEffect(() => { if (post.server) fetchChannel(post.id).then((m) => setN(new Set(m.filter((x) => x.sender_id !== post.ownerId).map((x) => x.sender_id)).size)).catch(() => {}); }, [post.id, post.server, post.ownerId]);
  return (
    <div className="my-band" role="note">
      <Icon name="user" size={18} /><b>내 글</b>
      <span className="meta" style={{ color: "inherit" }}>{post.server ? (n === null ? "" : `문의한 이웃 ${n}명`) : "이 기기에만 저장"}</span>
      {post.server && <Link href={`/posts/${post.id}/channel`} className="my-band-go">방 열기</Link>}
    </div>
  );
}
