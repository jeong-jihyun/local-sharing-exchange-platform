"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Avatar } from "@/components/Art";
import { PushToggle } from "@/components/PushToggle";
import { Chips, Empty, TopBar } from "@/components/ui";
import { chatTime, fetchChats, isUnread, otherName, roleOf, type Chat } from "@/lib/chat";
import { useStore } from "@/lib/store";

type Tab = "all" | "mine" | "asked";

export default function ChatList() {
  const { session, authReady, posts } = useStore();
  const [chats, setChats] = useState<Chat[] | null>(null);
  const [err, setErr] = useState(false);
  const [tab, setTab] = useState<Tab>("all");
  const uid = session?.user.id;

  useEffect(() => {
    if (!uid) return;
    const load = () => fetchChats().then((c) => { setChats(c); setErr(false); }).catch(() => setErr(true));
    load();
    const t = setInterval(load, 15000);
    return () => clearInterval(t);
  }, [uid]);

  const statusOf = (postId: string) => posts.find((p) => p.id === postId)?.status;
  const myPosts = useMemo(() => {
    const m = new Map<string, Chat[]>();
    (chats ?? []).filter((c) => c.owner_id === uid).forEach((c) => m.set(c.post_id, [...(m.get(c.post_id) ?? []), c]));
    return [...m.values()];
  }, [chats, uid]);
  const asked = (chats ?? []).filter((c) => c.requester_id === uid);

  if (authReady && !session) {
    return (<><TopBar title="채팅" back={false} />
      <Empty icon="chat" title="로그인하면 채팅을 볼 수 있어요" action={<Link href="/login?next=/chat" className="btn btn-primary btn-sm">로그인하기</Link>} /></>);
  }

  const row = (c: Chat) => (
    <li key={c.id}>
      <Link href={`/chat/${c.id}`} className="chat-row">
        <Avatar name={otherName(c, uid!)} size={46} />
        <span className="chat-mid">
          <span className="chat-top">
            <span><span className={`role ${roleOf(c, uid!)}`}>{roleOf(c, uid!) === "give" ? "내 나눔" : c.chosen ? "받을 예정" : "문의중"}</span> <b>{otherName(c, uid!)}</b></span>
            <span className="meta">{chatTime(c.last_at)}</span>
          </span>
          <span className="meta chat-sub">{c.post_title}</span>
          <span className="chat-last">{c.last_message}</span>
        </span>
        {isUnread(c, uid!) && <span className="dot" aria-label="안 읽은 메시지" />}
      </Link>
    </li>
  );

  return (
    <>
      <TopBar title="채팅" back={false} />
      <PushToggle />
      <Chips label="채팅 보기" value={tab} onChange={setTab} items={[
        { id: "all", name: `대화 ${chats?.length ?? 0}` }, { id: "mine", name: `내 글 문의 ${myPosts.length}` }, { id: "asked", name: `내가 문의한 글 ${asked.length}` },
      ]} />
      {err && <p className="notice warn" style={{ marginTop: 10 }}>채팅 목록을 불러오지 못했어요. 잠시 뒤 다시 열어 주세요.</p>}
      {chats === null && !err && <p className="meta" style={{ marginTop: 10 }}>불러오는 중…</p>}

      {tab === "all" && chats && (chats.length
        ? <ul className="list card" style={{ padding: "0 12px", marginTop: 10 }}>{chats.map(row)}</ul>
        : <Empty icon="chat" title="아직 대화가 없어요" desc="마음에 드는 글에서 '채팅으로 문의하기'를 누르면 대화가 시작돼요. 내 글에 이웃이 문의해도 여기에 생겨요."
            action={<Link href="/explore" className="btn btn-secondary btn-sm">문의할 글 찾기</Link>} />)}

      {tab === "mine" && chats && (myPosts.length ? myPosts.map((list) => {
        const chosen = list.find((c) => c.chosen);
        return (
          <section key={list[0].post_id} className="card" style={{ padding: "12px 14px", marginTop: 10 }}>
            <Link href={`/posts/${list[0].post_id}`} className="chat-top"><b>{list[0].post_title}</b><span className="meta">{chosen ? `${chosen.requester_nickname}님과 예약중` : `대기 ${list.length}명`}</span></Link>
            <ul className="list">{list.map(row)}</ul>
          </section>
        );
      }) : <Empty icon="chat" title="내 글에 온 문의가 없어요" desc="이웃이 내 글에서 문의하면 글별로 대기자가 모여요." action={<Link href="/new" className="btn btn-secondary btn-sm">나눔 글 올리기</Link>} />)}

      {tab === "asked" && chats && (asked.length ? (
        <ul className="list card" style={{ padding: "0 12px", marginTop: 10 }}>
          {asked.map((c) => {
            const st = statusOf(c.post_id);
            const label = c.chosen ? "선택됐어요" : st === "reserved" || st === "done" ? "다른 이웃에게 나눔" : "대기중";
            return (
              <li key={c.id}>
                <Link href={`/chat/${c.id}`} className="chat-row">
                  <span className="chat-mid"><span className="chat-top"><b>{c.post_title}</b><span className={`badge ${c.chosen ? "st-reserved" : label === "대기중" ? "kind-want" : "st-done"}`}>{label}</span></span>
                    <span className="meta chat-sub">글쓴이 {c.owner_nickname} · {chatTime(c.last_at)}</span></span>
                </Link>
              </li>
            );
          })}
        </ul>
      ) : <Empty icon="search" title="문의한 글이 없어요" action={<Link href="/explore" className="btn btn-secondary btn-sm">문의할 글 찾기</Link>} />)}
    </>
  );
}
