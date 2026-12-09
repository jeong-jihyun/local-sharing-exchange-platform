"use client";
import Link from "next/link";
import { use, useEffect, useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import { Empty, TopBar } from "@/components/ui";
import { chatTime, chooseChat, fetchChat, fetchMessages, markRead, otherName, roleOf, sendMessage, subscribeMessages, type Chat, type Msg } from "@/lib/chat";
import { PushToggle } from "@/components/PushToggle";
import { useStore } from "@/lib/store";

export default function Room({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { session, authReady, refreshServer } = useStore();
  const [choosing, setChoosing] = useState(false);
  const uid = session?.user.id;
  const [chat, setChat] = useState<Chat | null | undefined>(undefined);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!uid) return;
    let off = () => {};
    fetchChat(id).then(async (c) => {
      setChat(c);
      if (!c) return;
      setMsgs(await fetchMessages(id));
      markRead(id).catch(() => {});
      off = subscribeMessages(id, (m) => {
        setMsgs((l) => (l.some((x) => x.id === m.id) ? l : [...l, m]));
        markRead(id).catch(() => {});
      });
    }).catch(() => setChat(null));
    return () => off();
  }, [id, uid]);

  useEffect(() => { endRef.current?.scrollIntoView({ block: "end" }); }, [msgs.length]);

  async function send() {
    const body = text.trim();
    if (!body || !uid) return;
    setBusy(true); setErr("");
    try { const m = await sendMessage(id, uid, body); setMsgs((l) => (l.some((x) => x.id === m.id) ? l : [...l, m])); setText(""); }
    catch { setErr("보내지 못했어요. 인터넷 연결을 확인해 주세요."); }
    setBusy(false);
  }

  if (authReady && !session) return <><TopBar title="채팅" /><Empty icon="chat" title="로그인이 필요해요" action={<Link href={`/login?next=/chat/${id}`} className="btn btn-primary btn-sm">로그인하기</Link>} /></>;
  if (chat === null) return <><TopBar title="채팅" /><Empty icon="chat" title="채팅방을 찾을 수 없어요" action={<Link href="/chat" className="btn btn-secondary btn-sm">채팅 목록</Link>} /></>;
  if (!chat || !uid) return <><TopBar title="채팅" /><p className="meta">불러오는 중…</p></>;

  return (
    <div className="room">
      <TopBar title={otherName(chat, uid)} />
      <Link href={`/posts/${chat.post_id}`} className="room-post">
        <span className={`role ${roleOf(chat, uid)}`}>{roleOf(chat, uid) === "give" ? "내 나눔" : chat.chosen ? "받을 예정" : "문의중"}</span>
        <span>{chat.post_title}</span><Icon name="next" size={16} /></Link>
      {roleOf(chat, uid) === "give" && (chat.chosen
        ? <p className="notice" style={{ marginTop: 8 }}><Icon name="check" size={18} />{chat.requester_nickname}님을 나눔 상대로 선택했어요(예약중).</p>
        : <button className="btn btn-secondary btn-block" style={{ marginTop: 8 }} disabled={choosing} onClick={async () => {
            setChoosing(true);
            try { await chooseChat(chat.id); setChat({ ...chat, chosen: true }); refreshServer(); } catch { setErr("선택하지 못했어요. 다시 눌러 주세요."); }
            setChoosing(false);
          }}>{choosing ? "선택 중…" : `${chat.requester_nickname}님을 나눔 상대로 선택`}</button>)}
      {roleOf(chat, uid) === "take" && chat.chosen && <p className="notice" style={{ marginTop: 8 }}><Icon name="check" size={18} />나눔 상대로 선택됐어요! 만날 시간과 장소를 정해요.</p>}
      <div style={{ marginTop: 8 }}><PushToggle /></div>
      <p className="notice" style={{ marginTop: 8 }}><Icon name="shield" size={18} />공공장소에서 만나요. 계좌번호·주민번호 같은 개인정보는 보내지 마세요.</p>
      <div className="msgs" aria-live="polite">
        {msgs.map((m) => (
          <div key={m.id} className={`msg ${m.sender_id === uid ? "me" : "you"}`}>
            <span className="bubble">{m.body}</span><span className="msg-time">{chatTime(m.created_at)}</span>
          </div>
        ))}
        {!msgs.length && <p className="meta" style={{ justifyContent: "center", padding: 20 }}>첫 인사를 건네 보세요</p>}
        <div ref={endRef} />
      </div>
      {err && <p className="err" role="alert">{err}</p>}
      <form className="composer" onSubmit={(e) => { e.preventDefault(); void send(); }}>
        <input className="input" value={text} maxLength={500} onChange={(e) => setText(e.target.value)} placeholder="메시지를 입력하세요" aria-label="메시지" enterKeyHint="send" />
        <button className="btn btn-primary" disabled={busy || !text.trim()} aria-label="보내기"><Icon name="next" /></button>
      </form>
    </div>
  );
}
