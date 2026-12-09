"use client";
// 채팅 탭: 내 상품 방 + 내가 문의한 방 바로가기(목록은 보조, 방은 상품 상세에서 들어가는 게 기본)
import Link from "next/link";
import { useEffect, useState } from "react";
import { PushToggle } from "@/components/PushToggle";
import { Empty, KindBadge, StatusBadge, Thumb, TopBar } from "@/components/ui";
import { myRoomPostIds } from "@/lib/channel";
import type { Post } from "@/lib/data";
import { useStore } from "@/lib/store";

export default function Rooms() {
  const { session, authReady, posts } = useStore();
  const uid = session?.user.id;
  const [joined, setJoined] = useState<string[] | null>(null);
  useEffect(() => { if (uid) myRoomPostIds(uid).then(setJoined).catch(() => setJoined([])); }, [uid]);

  if (authReady && !session) {
    return (<><TopBar title="채팅" back={false} />
      <Empty icon="chat" title="로그인하면 내 방을 모아 볼 수 있어요" action={<Link href="/login?next=/chat" className="btn btn-primary btn-sm">로그인하기</Link>} /></>);
  }
  const mine = posts.filter((p) => p.mine && p.server);
  const asked = (joined ?? []).map((id) => posts.find((p) => p.id === id)).filter((p): p is Post => !!p && !p.mine);
  const card = (p: Post, label: string) => (
    <li key={p.id}>
      <Link href={`/posts/${p.id}/channel`} className="chat-row">
        <div style={{ width: 52, flex: "none" }}><Thumb post={p} ratio="1/1" /></div>
        <span className="chat-mid">
          <span className="chat-top"><b style={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{p.title}</b><span className={`role ${label === "방장" ? "give" : "take"}`}>{label}</span></span>
          <span className="badges"><KindBadge post={p} /><StatusBadge post={p} /></span>
          {p.chosenNickname && <span className="meta">{p.chosenUserId === uid ? "내가 나눔 상대로 선택됨" : `${p.chosenNickname}님과 예약중`}</span>}
        </span>
      </Link>
    </li>
  );
  return (
    <>
      <TopBar title="채팅" back={false} />
      <PushToggle />
      <p className="meta" style={{ marginBottom: 8 }}>상품마다 방이 있어요. 상품 상세에서 들어가거나, 여기서 바로 들어가요.</p>
      <section className="section" style={{ marginTop: 8 }}>
        <h2 className="t-heading">내 상품 방 {mine.length}</h2>
        {mine.length ? <ul className="list card" style={{ padding: "0 12px", marginTop: 8 }}>{mine.map((p) => card(p, "방장"))}</ul>
          : <p className="meta" style={{ marginTop: 6 }}>상품을 올리면 방이 자동으로 생겨요. <Link href="/new" style={{ color: "var(--brand)", fontWeight: 700 }}>올리기</Link></p>}
      </section>
      <section className="section">
        <h2 className="t-heading">내가 문의한 방 {joined === null ? "" : asked.length}</h2>
        {joined === null ? <p className="meta">불러오는 중…</p>
          : asked.length ? <ul className="list card" style={{ padding: "0 12px", marginTop: 8 }}>{asked.map((p) => card(p, "문의"))}</ul>
          : <p className="meta" style={{ marginTop: 6 }}>아직 문의한 방이 없어요. 마음에 드는 상품 상세에서 “방에 들어가 문의하기”를 눌러 보세요.</p>}
      </section>
    </>
  );
}
