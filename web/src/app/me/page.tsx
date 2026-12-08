"use client";
import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/components/Icon";
import { Avatar } from "@/components/Art";
import { Chips, DongPicker, Empty, PostCard, TopBar } from "@/components/ui";
import { useStore } from "@/lib/store";

export default function Me() {
  const { posts, favs, session, profile, signOut, authReady } = useStore();
  const [tab, setTab] = useState<"mine" | "fav">("mine");
  const mine = posts.filter((p) => p.mine);
  const favList = posts.filter((p) => favs.has(p.id));
  const shared = mine.filter((p) => p.status === "done").length;
  const list = tab === "mine" ? mine : favList;

  return (
    <>
      <TopBar title="마이" back={false} />
      <div className="card profile">
        <Avatar name={profile?.nickname ?? "이웃님"} size={52} />
        <span style={{ flex: 1, minWidth: 0 }}>
          <b>{profile?.nickname ?? "이웃님"}</b>
          {profile && <span className="badge st-reserved" style={{ marginLeft: 6 }}>{profile.dong_set_by === "gps" ? "위치로 설정" : "직접 선택"}</span>}
          <DongPicker />
        </span>
        {authReady && !session && <Link href="/login" className="btn btn-primary btn-sm">로그인</Link>}
      </div>
      {authReady && session && !profile && <Link href="/login" className="notice warn" style={{ marginTop: 12 }}>프로필(닉네임·동네)을 아직 만들지 않았어요. 눌러서 마저 만들기</Link>}
      <div className="stats" aria-label="나의 나눔 기록">
        <div className="card stat"><b>{mine.length}</b><span>올린 글</span></div>
        <div className="card stat"><b>{shared}</b><span>나눔 완료</span></div>
        <div className="card stat"><b>{favs.size}</b><span>찜</span></div>
      </div>
      <section className="section">
        <Chips label="내 활동" value={tab} onChange={setTab} items={[{ id: "mine", name: `내 글 ${mine.length}` }, { id: "fav", name: `찜 ${favList.length}` }]} />
        <div className="grid cards" style={{ marginTop: 12 }}>{list.map((p) => <PostCard key={p.id} post={p} />)}</div>
        {!list.length && (tab === "mine"
          ? <Empty icon="leaf" title="아직 올린 글이 없어요" action={<Link href="/new" className="btn btn-primary btn-sm">첫 나눔 올리기</Link>} />
          : <Empty icon="heart" title="찜한 글이 없어요" desc="마음에 드는 글의 하트를 눌러 보세요" />)}
      </section>
      <section className="section card" aria-label="설정">
        <Link href="/matches" className="menu-row"><Icon name="swap" /><span className="grow">매칭 후보 보기</span><Icon name="next" size={18} /></Link>
        <div className="menu-row"><Icon name="bell" /><span className="grow">알림 설정</span><span className="meta">2단계</span></div>
        <div className="menu-row"><Icon name="shield" /><span className="grow">차단·신고 내역</span><span className="meta">7단계</span></div>
        {session && <button className="menu-row" style={{ width: "100%", textAlign: "left" }} onClick={signOut}><Icon name="back" /><span className="grow">로그아웃</span><span className="meta">{session.user.email}</span></button>}
      </section>
    </>
  );
}
