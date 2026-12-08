"use client";
import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/components/Icon";
import { Avatar } from "@/components/Art";
import { Chips, DongPicker, Empty, PostCard, TopBar } from "@/components/ui";
import { useStore } from "@/lib/store";

export default function Me() {
  const { posts, favs } = useStore();
  const [tab, setTab] = useState<"mine" | "fav">("mine");
  const mine = posts.filter((p) => p.mine);
  const favList = posts.filter((p) => favs.has(p.id));
  const shared = mine.filter((p) => p.status === "done").length;
  const list = tab === "mine" ? mine : favList;

  return (
    <>
      <TopBar title="마이" back={false} />
      <div className="card profile">
        <Avatar name="이웃님" size={52} />
        <span style={{ flex: 1 }}><b>이웃님</b><DongPicker /></span>
      </div>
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
      </section>
    </>
  );
}
