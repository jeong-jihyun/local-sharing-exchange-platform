"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Icon } from "@/components/Icon";
import { Chips, DongPicker, Empty, PostCard } from "@/components/ui";
import { CATEGORIES, type Kind } from "@/lib/data";
import { recentKey, useStore } from "@/lib/store";
import { dongStats, type DongStats } from "@/lib/extras";
import { dongOf } from "@/lib/data";
import { match } from "@/lib/engine";
import { toEngine } from "@/lib/adapt";

type F = "all" | Kind;
const FILTERS: { id: F; name: string }[] = [
  { id: "all", name: "전체" }, { id: "share", name: "나눔" }, { id: "exchange", name: "교환" }, { id: "want", name: "구해요" },
];

export default function Home() {
  const { posts, distanceTo, today, profile, serverState, refreshServer, dongId } = useStore();
  const [stats, setStats] = useState<DongStats | null>(null);
  const here = dongOf(dongId);
  useEffect(() => { dongStats(here.lat, here.lon).then(setStats).catch(() => setStats(null)); }, [here.lat, here.lon]);
  const router = useRouter();
  const [f, setF] = useState<F>("all");
  const [q, setQ] = useState("");
  const near = useMemo(
    () => posts
      .filter((p) => (p.status === "open" || p.status === "reserved") && distanceTo(p) <= 5 && (f === "all" || p.kind === f))
      .sort((a, b) => recentKey(b).localeCompare(recentKey(a))),
    [posts, distanceTo, f],
  );
  const matchCount = useMemo(() => match(posts.filter((p) => p.status === "open").map(toEngine), today).matches.length, [posts, today]);

  return (
    <>
      <div className="home-head">
        <div>
          <h1 className="t-display">안녕하세요, {profile?.nickname ?? "이웃"}님 👋</h1>
          <DongPicker />
        </div>
        <Link href="/me" className="icon-btn" aria-label="알림"><Icon name="bell" /></Link>
      </div>
      <form className="search-box" role="search" onSubmit={(e) => { e.preventDefault(); router.push(`/explore?q=${encodeURIComponent(q)}`); }}>
        <Icon name="search" size={20} />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="동네 물건을 찾아보세요" aria-label="검색어" enterKeyHint="search" />
      </form>

      {stats && (
        <section className="card dong-stats" aria-label="우리 동네 나눔 지표">
          <p className="label" style={{ margin: 0 }}>🌿 이번 달 {here.name} 근처</p>
          <div className="dong-stats-row">
            <span><b>{stats.done_month}</b>나눔 완료</span>
            <span><b>{stats.thanks_month}</b>감사 인사</span>
            <span><b>{stats.open_now}</b>지금 나눔 중</span>
          </div>
        </section>
      )}
      <Link href="/matches" className="banner">
        <span className="banner-ico"><Icon name="swap" /></span>
        <span>
          <span className="t-heading">근처 매칭 후보 {matchCount}쌍</span>
          <p>구해요 글과 나눔 글을 이어 봤어요</p>
        </span>
        <span className="go"><Icon name="next" /></span>
      </Link>

      <section className="section" aria-labelledby="cat-h">
        <h2 id="cat-h" className="t-heading" style={{ marginBottom: 12 }}>카테고리</h2>
        <div className="cats">
          {CATEGORIES.map((c) => (
            <Link key={c.id} href={`/explore?cat=${c.id}`} className="cat">
              <span className={`ico thumb-${c.id}`}><Icon name={c.icon} /></span>{c.name}
            </Link>
          ))}
        </div>
      </section>

      <section className="section" aria-labelledby="near-h">
        <div className="section-head">
          <h2 id="near-h" className="t-heading">우리 동네 새 글</h2>
          <Link href="/explore" className="link-more">더보기 <Icon name="next" size={14} /></Link>
        </div>
        <Chips items={FILTERS} value={f} onChange={setF} label="글 종류" />
        {serverState === "error" && (
          <p className="notice warn" style={{ marginTop: 10, alignItems: "center" }} role="status">
            이웃 글을 불러오지 못했어요. 지금은 샘플 글만 보여요.
            <button className="btn btn-secondary btn-sm" style={{ marginLeft: "auto" }} onClick={refreshServer}>다시</button>
          </p>
        )}
        <div className="grid cards" style={{ marginTop: 12 }}>
          {near.slice(0, 9).map((p) => <PostCard key={p.id} post={p} />)}
        </div>
        {!near.length && <Empty icon="leaf" title="5km 안에 새 글이 없어요" desc="동네를 바꾸거나 탐색에서 거리를 넓혀 보세요" />}
      </section>
      <p className="demo-note">1단계 미리보기: 글은 샘플이고 찜·내 글은 이 기기에만 저장됩니다. 위치는 동 단위(약 1km)로만 표시합니다.</p>
    </>
  );
}
