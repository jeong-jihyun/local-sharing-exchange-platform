"use client";
// 상품 방: 상품을 올리면 자동으로 있는 실시간 문의 공간(댓글처럼). 일반글은 모두, 비밀글은 방장과 당사자만.
import Link from "next/link";
import { use, useEffect, useRef, useState } from "react";
import { Avatar } from "@/components/Art";
import { Icon } from "@/components/Icon";
import { PushToggle } from "@/components/PushToggle";
import { SafetySheet } from "@/components/SafetySheet";
import { Empty, KindBadge, Sheet, StatusBadge, Thumb, TopBar } from "@/components/ui";
import { chatTime } from "@/lib/chat";
import { deleteChannel, editChannel, fetchChannel, pickUser, sendChannel, subscribeChannel, type CMsg } from "@/lib/channel";
import { postDong } from "@/lib/data";
import { useStore } from "@/lib/store";

export default function Room({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { posts, ready, session, profile, refreshServer, blocked } = useStore();
  const uid = session?.user.id;
  const p = posts.find((x) => x.id === id);
  const [msgs, setMsgs] = useState<CMsg[] | null>(null);
  const [text, setText] = useState("");
  const [secret, setSecret] = useState(false);
  const [replyTo, setReplyTo] = useState<CMsg | null>(null); // 방장 비밀 답장 대상
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [pick, setPick] = useState<CMsg | null>(null);
  const [mineMenu, setMineMenu] = useState<CMsg | null>(null); // 내 메시지 메뉴
  const [editing, setEditing] = useState<CMsg | null>(null);
  const [confirmDel, setConfirmDel] = useState(false);
  const [report, setReport] = useState<CMsg | null>(null); // 다른 이웃 메시지 신고·차단
  const upsert = (m: CMsg) => setMsgs((l) => { const a = l ?? []; return a.some((x) => x.id === m.id) ? a.map((x) => (x.id === m.id ? m : x)) : [...a, m]; });
  const endRef = useRef<HTMLDivElement>(null);
  const isHost = !!p?.mine;

  useEffect(() => {
    if (!p?.server) return;
    fetchChannel(id).then(setMsgs).catch(() => setMsgs([]));
    return subscribeChannel(id, (m) => setMsgs((l) => { const a = l ?? []; return a.some((x) => x.id === m.id) ? a.map((x) => (x.id === m.id ? m : x)) : [...a, m]; }));
  }, [id, p?.server, uid]);
  // 대화방은 항상 맨 아래에 붙어 있게: 들어올 때·새 메시지·사진 로딩·키보드가 올라올 때.
  // 위로 올려 지난 글을 읽는 중에는 끌어내리지 않고 "맨 아래로" 버튼을 보여 준다.
  const loaded = msgs !== null, hasPost = !!p?.server;
  const stick = useRef(true);
  const roomRef = useRef<HTMLDivElement>(null);
  const composerRef = useRef<HTMLFormElement | HTMLDivElement | null>(null);
  const [away, setAway] = useState(false);
  const toBottom = (smooth = false) => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: smooth ? "smooth" : "auto" });
  useEffect(() => {
    // 손가락·휠로 직접 올렸을 때만 "읽는 중"으로 본다. (브라우저·앱이 스스로 움직인 스크롤은 무시)
    let userAt = 0;
    const gapNow = () => document.documentElement.scrollHeight - (window.scrollY + window.innerHeight);
    const mark = () => { userAt = Date.now(); };
    const onScroll = () => {
      const g = gapNow();
      if (g < 120) { stick.current = true; setAway(false); }
      else if (Date.now() - userAt < 1200) { stick.current = false; setAway(true); }
      else if (stick.current) toBottom(); // 사용자가 손대지 않았는데 위로 밀렸으면 다시 아래로
    };
    const follow = () => { if (stick.current) toBottom(); };
    const ro = new ResizeObserver(() => {
      const h = composerRef.current?.offsetHeight ?? 70;
      roomRef.current?.style.setProperty("--composer-h", `${h}px`);
      follow();
    });
    if (roomRef.current) ro.observe(roomRef.current);
    if (composerRef.current) ro.observe(composerRef.current);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("touchmove", mark, { passive: true });
    window.addEventListener("wheel", mark, { passive: true });
    window.addEventListener("keydown", mark);
    window.visualViewport?.addEventListener("resize", follow);
    // 처음 들어올 때는 화면이 자리 잡을 때까지 몇 번 더 맨 아래로
    const timers = [0, 150, 400, 900, 1600].map((t) => setTimeout(follow, t));
    return () => {
      ro.disconnect(); timers.forEach(clearTimeout);
      window.removeEventListener("scroll", onScroll); window.removeEventListener("touchmove", mark);
      window.removeEventListener("wheel", mark); window.removeEventListener("keydown", mark);
      window.visualViewport?.removeEventListener("resize", follow);
    };
  }, [loaded, hasPost]);
  useEffect(() => { if (stick.current) requestAnimationFrame(() => toBottom()); }, [msgs]);

  if (!p) return ready ? <><TopBar title="상품 방" /><Empty icon="chat" title="글을 찾을 수 없어요" action={<Link href="/explore" className="btn btn-secondary btn-sm">둘러보기</Link>} /></> : null;
  if (!p.server) return <><TopBar title="상품 방" /><Empty icon="chat" title="샘플 글에는 방이 없어요" desc="이웃이 실제로 올린 글에서 방에 들어갈 수 있어요." /></>;

  const people = new Set((msgs ?? []).filter((m) => m.sender_id !== p.ownerId).map((m) => m.sender_id)).size;
  const canWrite = !!session && !!profile && (p.status === "open" || p.status === "reserved");
  const phone = /\d{2,4}[- ]?\d{3,4}[- ]?\d{4}/.test(text);
  const isSecret = editing ? !!editing.secret_to : isHost ? !!replyTo : secret;

  async function send() {
    const body = text.trim();
    if (!body || !uid || (phone && !isSecret)) return;
    setBusy(true); setErr("");
    try {
      if (editing) { upsert(await editChannel(editing.id, body)); setEditing(null); }
      else upsert(await sendChannel(id, uid, body, isHost ? replyTo?.sender_id ?? null : secret ? p!.ownerId ?? null : null));
      setText(""); stick.current = true; requestAnimationFrame(() => toBottom());
    } catch (e) {
      const blockedMsg = e instanceof Object && "message" in e && String((e as { message: unknown }).message).includes("쓸 수 없어요");
      setErr(blockedMsg ? "방장이 이 방에 글을 쓸 수 없게 했어요." : editing ? "고치지 못했어요. 다시 해 주세요." : "보내지 못했어요. 인터넷 연결을 확인해 주세요.");
    }
    setBusy(false);
  }

  return (
    <div className="room" ref={roomRef}>
      <TopBar title="상품 방" />
      <Link href={`/posts/${p.id}`} className="card ch-card">
        <div className="ch-thumb"><Thumb post={p} ratio="1/1" /></div>
        <div style={{ minWidth: 0, flex: 1 }}>
          <div className="badges"><KindBadge post={p} /><StatusBadge post={p} /></div>
          <b className="post-title" style={{ fontSize: 15 }}>{p.title}</b>
          <p className="meta">방장 {p.author} · {postDong(p).name} · 문의한 이웃 {people}명</p>
        </div>
      </Link>
      {p.chosenNickname && <p className="notice" style={{ marginTop: 8 }}><Icon name="check" size={18} />{p.chosenUserId === uid ? "내가 나눔 상대로 선택됐어요! 비밀글로 약속을 정해요." : `${p.chosenNickname}님과 예약중이에요.`}</p>}
      {isHost
        ? <p className="notice" style={{ marginTop: 8 }}><Icon name="user" size={18} />내가 방장이에요. 이웃 이름을 누르면 비밀 답장을 쓰거나 나눔 상대로 고를 수 있어요.</p>
        : <p className="notice warn" style={{ marginTop: 8 }}><Icon name="shield" size={18} />일반글은 방에 들어온 모두가 봐요. 연락처·약속은 🔒 비밀글로(방장과 나만).</p>}
      {isHost && <div style={{ marginTop: 8 }}><PushToggle /></div>}

      <div className="msgs" aria-live="polite">
        {msgs === null && <p className="meta">불러오는 중…</p>}
        {msgs && !msgs.length && <p className="meta" style={{ justifyContent: "center", padding: 20 }}>{isHost ? "아직 문의가 없어요. 이웃이 들어오면 여기서 실시간으로 이야기해요." : "궁금한 점을 방장에게 물어보세요!"}</p>}
        {msgs?.filter((m) => !blocked.has(m.sender_id) && (!m.hidden_at || m.sender_id === uid)).map((m) => {
          const me = m.sender_id === uid, host = m.sender_id === p.ownerId;
          return (
            <div key={m.id} className={`msg ${me ? "me" : "you"}`}>
              {!me && <Avatar name={m.sender_nickname} size={30} />}
              <span style={{ display: "grid", gap: 2, justifyItems: me ? "end" : "start" }}>
                {!me && (isHost && !host
                  ? <button className="ch-name" onClick={() => setPick(m)}>{m.sender_nickname} ▾</button>
                  : <span className="ch-name">{m.sender_nickname}{host && <span className="role give" style={{ marginLeft: 4 }}>방장</span>}</span>)}
                {m.deleted_at ? <span className="bubble deleted">삭제된 메시지예요</span> : m.hidden_at ? <span className="bubble deleted">신고로 운영자가 가린 메시지예요</span> : (
                <span className={`bubble${m.secret_to ? " secret" : ""} tappable`} role="button" tabIndex={0}
                  onClick={() => (me ? setMineMenu(m) : setReport(m))} onKeyDown={(e) => { if (e.key === "Enter") { if (me) setMineMenu(m); else setReport(m); } }}
                  aria-label={me ? "내 메시지: 눌러서 수정·삭제" : "이 메시지 신고·차단"}>
                  {m.secret_to && <span className="secret-tag"><Icon name="shield" size={12} />비밀글{me && isHost ? ` · ${msgs.find((x) => x.sender_id === m.secret_to)?.sender_nickname ?? "이웃"}님에게` : ""}</span>}
                  {m.body}
                  {m.edited_at && <span className="edited">(수정됨)</span>}
                </span>)}
              </span>
              <span className="msg-time">{chatTime(m.created_at)}</span>
            </div>
          );
        })}
        <div ref={endRef} />
      </div>
      {away && <button type="button" className="to-bottom" onClick={() => { stick.current = true; toBottom(true); }} aria-label="맨 아래로"><Icon name="next" size={18} /></button>}
      {err && <p className="err" role="alert">{err}</p>}
      {canWrite ? (
        <form ref={composerRef as React.RefObject<HTMLFormElement>} className="composer" style={{ flexWrap: "wrap" }} onSubmit={(e) => { e.preventDefault(); void send(); }}>
          {editing && (
            <span className="reply-to" style={{ color: "var(--brand)" }}><Icon name="spark" size={14} />메시지 고치는 중
              <button type="button" onClick={() => { setEditing(null); setText(""); }} aria-label="고치기 취소"><Icon name="close" size={14} /></button></span>
          )}
          {!editing && isHost && replyTo && (
            <span className="reply-to"><Icon name="shield" size={14} />{replyTo.sender_nickname}님에게 비밀 답장
              <button type="button" onClick={() => setReplyTo(null)} aria-label="비밀 답장 취소"><Icon name="close" size={14} /></button></span>
          )}
          {!isHost && !editing && (
            <button type="button" className={`secret-btn${secret ? " on" : ""}`} onClick={() => setSecret((v) => !v)} aria-pressed={secret} aria-label="비밀글">
              <Icon name="shield" size={18} /><span>{secret ? "비밀" : "일반"}</span></button>
          )}
          <input className="input" value={text} maxLength={300} onChange={(e) => setText(e.target.value)}
            placeholder={isSecret ? "비밀글: 방장과 나만 보여요" : "방장에게 문의하기"} aria-label="메시지" enterKeyHint="send" />
          <button className="btn btn-primary" disabled={busy || !text.trim() || (phone && !isSecret)} aria-label="보내기"><Icon name="next" /></button>
          {phone && !isSecret && <span className="err" style={{ width: "100%" }}>전화번호는 일반글에 쓸 수 없어요. 🔒 비밀글로 보내 주세요.</span>}
        </form>
      ) : (
        <div ref={composerRef as React.RefObject<HTMLDivElement>} className="composer" style={{ justifyContent: "center" }}>
          {!session ? <Link href={`/login?next=/posts/${p.id}/channel`} className="btn btn-primary btn-block">로그인하고 문의하기</Link>
            : !profile ? <Link href={`/login?next=/posts/${p.id}/channel`} className="btn btn-primary btn-block">프로필 만들고 문의하기</Link>
            : <span className="meta">마감된 글이라 더 쓸 수 없어요</span>}
        </div>
      )}
      {mineMenu && (
        <Sheet title="내 메시지" onClose={() => { setMineMenu(null); setConfirmDel(false); }}>
          <p className="bubble" style={{ display: "block", marginBottom: 12 }}>{mineMenu.body}</p>
          {!confirmDel ? (<>
            <button className="btn btn-secondary btn-block" onClick={() => { setEditing(mineMenu); setText(mineMenu.body); setMineMenu(null); }}><Icon name="spark" size={18} />수정</button>
            <button className="btn btn-danger btn-block" style={{ marginTop: 8 }} onClick={() => setConfirmDel(true)}><Icon name="close" size={18} />삭제</button>
          </>) : (<>
            <p style={{ margin: "0 0 12px" }}>이 메시지를 지울까요? 방에는 “삭제된 메시지예요”로 보여요.</p>
            <div style={{ display: "flex", gap: 8 }}>
              <button className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setConfirmDel(false)}>취소</button>
              <button className="btn btn-danger" style={{ flex: 1 }} disabled={busy} onClick={async () => {
                setBusy(true);
                try { upsert(await deleteChannel(mineMenu.id)); } catch { setErr("지우지 못했어요. 다시 해 주세요."); }
                setBusy(false); setMineMenu(null); setConfirmDel(false);
              }}>지우기</button>
            </div>
          </>)}
        </Sheet>
      )}
      {pick && (
        <Sheet title={`${pick.sender_nickname}님`} onClose={() => setPick(null)}>
          <button className="btn btn-secondary btn-block" onClick={() => { setReplyTo(pick); setPick(null); }}><Icon name="shield" size={18} />비밀 답장 쓰기</button>
          <button className="btn btn-primary btn-block" style={{ marginTop: 8 }} disabled={busy || p.status === "done" || p.chosenUserId === pick.sender_id} onClick={async () => {
            setBusy(true);
            try { await pickUser(p.id, pick.sender_id); refreshServer(); setReplyTo(pick); setPick(null); }
            catch { setErr("선택하지 못했어요. 다시 해 주세요."); setPick(null); }
            setBusy(false);
          }}>{p.chosenUserId === pick.sender_id ? "이미 나눔 상대예요" : "나눔 상대로 선택(예약중)"}</button>
          <p className="meta" style={{ marginTop: 8 }}>선택하면 글이 예약중이 되고, 비밀 답장으로 약속을 정할 수 있어요.</p>
          <button className="btn btn-secondary btn-block" style={{ marginTop: 8 }} onClick={() => { setReport(pick); setPick(null); }}><Icon name="flag" size={18} />신고·차단</button>
        </Sheet>
      )}
      {report && <SafetySheet target={{ type: "message", messageId: report.id }} user={{ id: report.sender_id, nickname: report.sender_nickname }}
        onClose={() => setReport(null)} title={`${report.sender_nickname}님 메시지`}
        extra={<p className="bubble" style={{ display: "block", marginBottom: 12 }}>{report.body}</p>} />}
    </div>
  );
}
