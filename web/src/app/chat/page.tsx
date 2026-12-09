"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Avatar } from "@/components/Art";
import { Empty, TopBar } from "@/components/ui";
import { chatTime, fetchChats, isUnread, otherName, type Chat } from "@/lib/chat";
import { useStore } from "@/lib/store";

export default function ChatList() {
  const { session, authReady } = useStore();
  const [chats, setChats] = useState<Chat[] | null>(null);
  const [err, setErr] = useState(false);
  const uid = session?.user.id;

  useEffect(() => {
    if (!uid) return;
    const load = () => fetchChats().then((c) => { setChats(c); setErr(false); }).catch(() => setErr(true));
    load();
    const t = setInterval(load, 15000); // 목록은 15초마다 새로고침(방 안은 실시간)
    return () => clearInterval(t);
  }, [uid]);

  if (authReady && !session) {
    return (<><TopBar title="채팅" back={false} />
      <Empty icon="chat" title="로그인하면 채팅을 볼 수 있어요" action={<Link href="/login?next=/chat" className="btn btn-primary btn-sm">로그인하기</Link>} /></>);
  }
  return (
    <>
      <TopBar title="채팅" back={false} />
      {err && <p className="notice warn">채팅 목록을 불러오지 못했어요. 잠시 뒤 다시 열어 주세요.</p>}
      {chats === null && !err && <p className="meta">불러오는 중…</p>}
      {chats && !chats.length && (
        <Empty icon="chat" title="아직 대화가 없어요"
          desc="나눔 글에 신청하고 글쓴이가 나를 선택하면, 또는 내 글의 신청자를 선택하면 여기에 채팅방이 생겨요."
          action={<Link href="/explore" className="btn btn-secondary btn-sm">나눔 글 둘러보기</Link>} />
      )}
      <ul className="list card" style={{ padding: "0 12px" }} hidden={!chats?.length}>
        {chats?.map((c) => (
          <li key={c.id}>
            <Link href={`/chat/${c.id}`} className="chat-row">
              <Avatar name={otherName(c, uid!)} size={46} />
              <span className="chat-mid">
                <span className="chat-top"><b>{otherName(c, uid!)}</b><span className="meta">{chatTime(c.last_at)}</span></span>
                <span className="meta chat-sub">{c.post_title}</span>
                <span className="chat-last">{c.last_message}</span>
              </span>
              {isUnread(c, uid!) && <span className="dot" aria-label="안 읽은 메시지" />}
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
