"use client";
// 내 글 관리: 상태(진행중·예약중·나눔완료), 고치기, 지우기
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Avatar } from "./Art";
import { chooseChat, fetchChats, type Chat } from "@/lib/chat";
import { Icon } from "./Icon";
import { Sheet } from "./ui";
import { CATEGORIES, type CategoryId, type Post, type Status } from "@/lib/data";
import { useStore } from "@/lib/store";

const STEPS: { id: Status; name: string }[] = [
  { id: "open", name: "진행중" }, { id: "reserved", name: "예약중" }, { id: "done", name: "나눔완료" },
];

export function OwnerPanel({ post }: { post: Post }) {
  const { editPost, removePost, refreshServer } = useStore();
  const [chats, setChats] = useState<Chat[] | null>(null);
  const loadChats = () => fetchChats().then((c) => setChats(c.filter((x) => x.post_id === post.id))).catch(() => setChats([]));
  useEffect(() => { if (post.server) void loadChats(); }, [post.id, post.server]); // eslint-disable-line react-hooks/exhaustive-deps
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
          <p className="label" style={{ margin: "0 0 4px" }}>문의한 이웃(대기자) {chats?.length ?? 0}명</p>
          {chats === null && <p className="meta">불러오는 중…</p>}
          {chats && !chats.length && <p className="meta">아직 문의가 없어요. 이웃이 “채팅으로 문의하기”를 누르면 여기와 채팅 탭에 나와요.</p>}
          {chats?.map((c) => (
            <div key={c.id} className="req-row">
              <Avatar name={c.requester_nickname} size={36} />
              <Link href={`/chat/${c.id}`} style={{ flex: 1, minWidth: 0 }}><b>{c.requester_nickname}</b>
                <span className="meta" style={{ display: "block", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{c.last_message}</span></Link>
              {c.chosen ? <span className="badge st-reserved">나눔 상대</span>
                : <button className="btn btn-secondary btn-sm" disabled={busy || post.status === "done" || inReview} onClick={() => run(async () => { await chooseChat(c.id); await loadChats(); refreshServer(); })}>선택</button>}
            </div>
          ))}
        </div>
      )}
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

// 내 글 상세 맨 위 띠: 내 글임을 분명히 + 문의자 수
export function MyBand({ post }: { post: Post }) {
  const [n, setN] = useState<number | null>(null);
  useEffect(() => { if (post.server) fetchChats().then((c) => setN(c.filter((x) => x.post_id === post.id).length)).catch(() => {}); }, [post.id, post.server]);
  return (
    <div className="my-band" role="note">
      <Icon name="user" size={18} /><b>내 글</b>
      <span className="meta" style={{ color: "inherit" }}>{post.server ? (n === null ? "" : `문의한 이웃 ${n}명`) : "이 기기에만 저장"}</span>
      {post.server && <a href="#inquirers" className="my-band-go">대기자 보기</a>}
    </div>
  );
}
