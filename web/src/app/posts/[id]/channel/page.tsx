"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { use, useEffect, useRef, useState } from "react";
import { Avatar } from "@/components/Art";
import { Icon } from "@/components/Icon";
import { PushToggle } from "@/components/PushToggle";
import { Empty, KindBadge, Sheet, StatusBadge, Thumb, TopBar } from "@/components/ui";
import { chatTime, fetchChats, startChat, type Chat } from "@/lib/chat";
import { chooseUser, fetchChannel, sendChannel, subscribeChannel, type CMsg } from "@/lib/channel";
import { postDong } from "@/lib/data";
import { useStore } from "@/lib/store";

export default function Channel({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const { posts, ready, session, profile, refreshServer } = useStore();
  const uid = session?.user.id;
  const p = posts.find((x) => x.id === id);
  const [msgs, setMsgs] = useState<CMsg[] | null>(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [pick, setPick] = useState<CMsg | null>(null);
  const [myChat, setMyChat] = useState<Chat | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const isHost = !!p?.mine;

  useEffect(() => {
    if (!p?.server) return;
    fetchChannel(id).then(setMsgs).catch(() => setMsgs([]));
    return subscribeChannel(id, (m) => setMsgs((l) => (l ?? []).some((x) => x.id === m.id) ? l : [...(l ?? []), m]));
  }, [id, p?.server]);
  useEffect(() => { if (uid && p?.server && !isHost) fetchChats().then((c) => setMyChat(c.find((x) => x.post_id === id && x.requester_id === uid) ?? null)).catch(() => {}); }, [uid, id, p?.server, isHost]);
  useEffect(() => { endRef.current?.scrollIntoView({ block: "end" }); }, [msgs?.length]);

  if (!p) return ready ? <><TopBar title="채널" /><Empty icon="chat" title="글을 찾을 수 없어요" action={<Link href="/explore" className="btn btn-secondary btn-sm">둘러보기</Link>} /></> : null;
  if (!p.server) return <><TopBar title="채널" /><Empty icon="chat" title="샘플 글에는 채널이 없어요" desc="이웃이 실제로 올린 글에서 채널에 들어갈 수 있어요." /></>;

  const people = new Set((msgs ?? []).map((m) => m.sender_id)).size;
  const canWrite = !!session && !!profile && (p.status === "open" || p.status === "reserved");
  const phone = /\d{2,4}[- ]?\d{3,4}[- ]?\d{4}/.test(text);

  async function send() {
    const body = text.trim();
    if (!body || !uid || phone) return;
    setBusy(true); setErr("");
    try { const m = await sendChannel(id, uid, body); setMsgs((l) => (l ?? []).some((x) => x.id === m.id) ? l : [...(l ?? []), m]); setText(""); }
    catch { setErr("보내지 못했어요. 인터넷 연결을 확인해 주세요."); }
    setBusy(false);
  }

  return (
    <div className="room">
      <TopBar title="상품 채널" />
      <Link href={`/posts/${p.id}`} className="card ch-card">
        <div className="ch-thumb"><Thumb post={p} ratio="1/1" /></div>
        <div style={{ minWidth: 0, flex: 1 }}>
          <div className="badges"><KindBadge post={p} /><StatusBadge post={p} /></div>
          <b className="post-title" style={{ fontSize: 15 }}>{p.title}</b>
          <p className="meta">방장 {p.author} · {postDong(p).name} · 참여 {people}명</p>
        </div>
      </Link>
      {!isHost && session && profile && (
        myChat ? <Link className="btn btn-secondary btn-block" style={{ marginTop: 8 }} href={`/chat/${myChat.id}`}><Icon name="chat" size={18} />{myChat.chosen ? "선택됐어요 · 방장과 1:1 대화" : "방장과 1:1 대화 이어가기"}</Link>
          : <button className="btn btn-secondary btn-block" style={{ marginTop: 8 }} disabled={busy || p.status !== "open"} onClick={async () => {
              setBusy(true); try { router.push(`/chat/${await startChat(p.id)}`); } catch { setErr("1:1 대화를 열지 못했어요"); setBusy(false); }
            }}><Icon name="chat" size={18} />방장과 1:1 대화</button>
      )}
      {isHost && <p className="notice" style={{ marginTop: 8 }}><Icon name="user" size={18} />내가 방장이에요. 참여자 이름을 누르면 나눔 상대로 선택하고 1:1 대화를 열 수 있어요.</p>}
      <p className="notice warn" style={{ marginTop: 8 }}><Icon name="shield" size={18} />공개 채널이에요. 전화번호·주소는 쓰지 말고 약속은 1:1 대화에서 정해요.</p>
      {isHost && <div style={{ marginTop: 8 }}><PushToggle /></div>}

      <div className="msgs" aria-live="polite">
        {msgs === null && <p className="meta">불러오는 중…</p>}
        {msgs && !msgs.length && <p className="meta" style={{ justifyContent: "center", padding: 20 }}>아직 대화가 없어요. 궁금한 점을 먼저 물어보세요!</p>}
        {msgs?.map((m) => {
          const me = m.sender_id === uid, host = m.sender_id === p.ownerId;
          return (
            <div key={m.id} className={`msg ${me ? "me" : "you"}`}>
              {!me && <Avatar name={m.sender_nickname} size={30} />}
              <span style={{ display: "grid", gap: 2, justifyItems: me ? "end" : "start" }}>
                {!me && (isHost && !host
                  ? <button className="ch-name" onClick={() => setPick(m)}>{m.sender_nickname} ▾</button>
                  : <span className="ch-name">{m.sender_nickname}{host && <span className="role give" style={{ marginLeft: 4 }}>방장</span>}</span>)}
                {me && host && <span className="role give">방장</span>}
                <span className="bubble">{m.body}</span>
              </span>
              <span className="msg-time">{chatTime(m.created_at)}</span>
            </div>
          );
        })}
        <div ref={endRef} />
      </div>
      {err && <p className="err" role="alert">{err}</p>}
      {canWrite ? (
        <form className="composer" onSubmit={(e) => { e.preventDefault(); void send(); }}>
          <input className="input" value={text} maxLength={300} onChange={(e) => setText(e.target.value)} placeholder={phone ? "전화번호는 1:1 대화에서도 조심해요" : "채널에 메시지 보내기"} aria-label="채널 메시지" aria-invalid={phone} enterKeyHint="send" />
          <button className="btn btn-primary" disabled={busy || !text.trim() || phone} aria-label="보내기"><Icon name="next" /></button>
        </form>
      ) : (
        <div className="composer" style={{ justifyContent: "center" }}>
          {!session ? <Link href={`/login?next=/posts/${p.id}/channel`} className="btn btn-primary btn-block">로그인하고 채널 참여</Link>
            : !profile ? <Link href={`/login?next=/posts/${p.id}/channel`} className="btn btn-primary btn-block">프로필 만들고 참여</Link>
            : <span className="meta">마감된 글이라 채널에 쓸 수 없어요</span>}
        </div>
      )}
      {pick && (
        <Sheet title={`${pick.sender_nickname}님`} onClose={() => setPick(null)}>
          <p className="meta" style={{ marginBottom: 12 }}>나눔 상대로 선택하면 글이 예약중이 되고 1:1 대화가 열려요.</p>
          <button className="btn btn-primary btn-block" disabled={busy || p.status === "done"} onClick={async () => {
            setBusy(true);
            try { const cid = await chooseUser(p.id, pick.sender_id); refreshServer(); router.push(`/chat/${cid}`); }
            catch { setErr("선택하지 못했어요. 다시 해 주세요."); setBusy(false); setPick(null); }
          }}>{busy ? "여는 중…" : "나눔 상대로 선택하고 1:1 대화"}</button>
        </Sheet>
      )}
    </div>
  );
}
