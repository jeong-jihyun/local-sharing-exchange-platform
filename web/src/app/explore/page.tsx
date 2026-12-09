"use client";
import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Suspense, useMemo, useState } from "react";
import { Icon } from "@/components/Icon";
import { Chips, Empty, PostCard, TopBar } from "@/components/ui";
import { CATEGORIES, dongOf, type Kind } from "@/lib/data";
import { recentKey, useStore } from "@/lib/store";

const MapView = dynamic(() => import("@/components/MapView"), { ssr: false, loading: () => <div className="map-box map-loading">지도를 불러오는 중…</div> });

type F = "all" | Kind;
type R = "1" | "2" | "5";
type S = "recent" | "distance";

function Explore() {
  const sp = useSearchParams();
  const { posts, distanceTo, dongId } = useStore();
  const [q, setQ] = useState(sp.get("q") ?? "");
  const [kind, setKind] = useState<F>("all");
  const [cat, setCat] = useState<string>(sp.get("cat") ?? "all");
  const [radius, setRadius] = useState<R>("2");
  const [sort, setSort] = useState<S>("recent");
  const [showDone, setShowDone] = useState(false);
  const [view, setView] = useState<"list" | "map">("list");
  const [pickDong, setPickDong] = useState<string | null>(null);

  const base = useMemo(() => {
    const words = q.trim().split(/\s+/).filter(Boolean);
    return posts
      .filter((p) => showDone || p.status === "open" || p.status === "reserved")
      .filter((p) => p.status !== "review" || p.mine)
      .filter((p) => kind === "all" || p.kind === kind)
      .filter((p) => cat === "all" || p.category === cat)
      .filter((p) => distanceTo(p) <= +radius + 0.05)
      .filter((p) => words.every((w) => (p.title + " " + p.desc).includes(w)))
      .sort((a, b) => sort === "recent" ? recentKey(b).localeCompare(recentKey(a)) : distanceTo(a) - distanceTo(b) || recentKey(b).localeCompare(recentKey(a)));
  }, [posts, q, kind, cat, radius, sort, showDone, distanceTo]);
  const list = pickDong && view === "map" ? base.filter((p) => p.dongId === pickDong) : base;

  const reset = () => { setQ(""); setKind("all"); setCat("all"); setRadius("5"); };

  return (
    <>
      <TopBar title="동네 둘러보기" back={false} right={
        <Chips label="보기 방식" value={view} onChange={(v) => { setView(v); setPickDong(null); }} items={[{ id: "list", name: "목록" }, { id: "map", name: "지도" }]} />
      } />
      <div className="search-box" style={{ marginTop: 0 }}>
        <Icon name="search" size={20} />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="검색어를 입력하세요" aria-label="검색어" enterKeyHint="search" />
        {q && <button className="icon-btn" style={{ width: 36, height: 36 }} onClick={() => setQ("")} aria-label="검색어 지우기"><Icon name="close" size={18} /></button>}
      </div>
      {q.trim() && <Link href="/me/keywords" className="meta" style={{ display: "inline-flex", alignItems: "center", gap: 4, marginTop: 8, color: "var(--brand)", fontWeight: 600 }}
        onClick={() => { try { sessionStorage.setItem("nanum.kw", q.trim()); } catch { /* 무시 */ } }}><Icon name="bell" size={16} />&lsquo;{q.trim()}&rsquo; 새 글 알림 받기</Link>}
      <div style={{ display: "grid", gap: 8, marginTop: 12 }}>
        <Chips label="글 종류" value={kind} onChange={setKind}
          items={[{ id: "all", name: "전체" }, { id: "share", name: "나눔" }, { id: "exchange", name: "교환" }, { id: "want", name: "구해요" }]} />
        <Chips label="카테고리" value={cat} onChange={setCat} items={[{ id: "all", name: "모든 카테고리" }, ...CATEGORIES.map((c) => ({ id: c.id, name: c.name }))]} />
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <Chips label="거리" value={radius} onChange={setRadius} items={[{ id: "1", name: "1km" }, { id: "2", name: "2km" }, { id: "5", name: "5km" }]} />
          <Chips label="정렬" value={sort} onChange={setSort} items={[{ id: "recent", name: "최신순" }, { id: "distance", name: "가까운순" }]} />
        </div>
      </div>
      {view === "map" && <MapView posts={base} dongId={dongId} radiusKm={+radius} selected={pickDong} onSelect={setPickDong} />}
      <div className="section-head" style={{ marginTop: 16 }}>
        <p className="meta"><b style={{ color: "var(--text)" }}>{dongOf(dongId).name}</b> 주변 {radius}km{pickDong && view === "map" ? ` · ${dongOf(pickDong).name}만` : ""} · {list.length}개</p>
        <label className="meta" style={{ minHeight: 44, cursor: "pointer" }}>
          <input type="checkbox" checked={showDone} onChange={(e) => setShowDone(e.target.checked)} /> 완료·만료 글 보기
        </label>
      </div>
      <div className="grid cards">{list.map((p) => <PostCard key={p.id} post={p} />)}</div>
      {!list.length && (
        <Empty icon="search" title="조건에 맞는 글이 없어요" desc="거리를 넓히거나 필터를 초기화해 보세요"
          action={<button className="btn btn-secondary btn-sm" onClick={reset}>필터 초기화 (5km)</button>} />
      )}
    </>
  );
}

export default function Page() {
  return <Suspense><Explore /></Suspense>;
}
