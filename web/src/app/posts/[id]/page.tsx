"use client";
import Link from "next/link";
import { use, useEffect, useState } from "react";
import { SafetySheet } from "@/components/SafetySheet";
import { shareCount } from "@/lib/history";
import { thanksTo, type Thanks } from "@/lib/extras";
import { MyBand, OwnerPanel } from "@/components/OwnerPanel";
import { InquiryBox } from "@/components/InquiryBox";
import { Icon } from "@/components/Icon";
import { Avatar } from "@/components/Art";
import { Empty, Gallery, KindBadge, StatusBadge, TopBar, useToast } from "@/components/ui";
import { categoryOf, postDong, KIND_LABEL } from "@/lib/data";
import { EXPIRE_DAYS, daysBetween } from "@/lib/engine";
import { fmtKm, likeCount, timeAgo, useStore } from "@/lib/store";

export default function Detail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { posts, favs, toggleFav, distanceTo, today, ready, viewPost } = useStore();
  const toast = useToast();
  const [safety, setSafety] = useState(false);
  const [shares, setShares] = useState<number | null>(null);
  const p = posts.find((x) => x.id === id);
  const pid = p?.id;
  useEffect(() => { if (p) viewPost(p); }, [pid]); // eslint-disable-line react-hooks/exhaustive-deps
  const owner = p?.server ? p.ownerId : undefined;
  const [thanks, setThanks] = useState<Thanks[]>([]);
  useEffect(() => {
    if (!owner) return;
    shareCount(owner).then(setShares).catch(() => setShares(null));
    thanksTo(owner).then(setThanks).catch(() => setThanks([]));
  }, [owner]);
  if (!p) return ready ? (<><TopBar title="게시글" /><Empty icon="box" title="글을 찾을 수 없어요" desc="삭제되었거나 비공개된 글입니다" action={<Link className="btn btn-secondary btn-sm" href="/explore">둘러보기</Link>} /></>) : null;

  const fav = favs.has(p.id);
  const left = EXPIRE_DAYS - daysBetween(p.posted, today);

  return (
    <>
      <TopBar title={KIND_LABEL[p.kind]} right={p.mine ? undefined : <button className="icon-btn" aria-label="신고·차단" onClick={() => (p.server ? setSafety(true) : toast.show("샘플 글은 신고할 수 없어요"))}><Icon name="flag" /></button>} />
      {p.mine && <MyBand post={p} />}
      <div className="detail-layout">
        <div className="detail-hero"><Gallery post={p} /></div>
        <div className="detail-body">
          <div className="badges"><KindBadge post={p} /><StatusBadge post={p} /><span className="badge" style={{ background: "#eef1ef", color: "#4d5a54" }}>{categoryOf(p.category).name}</span></div>
          <h1 className="t-display" style={{ marginTop: 8 }}>{p.title}</h1>
          {p.status === "hidden" && p.mine && (
            <div className="notice warn" style={{ marginTop: 12 }}><Icon name="shield" size={18} /><span>신고를 확인한 운영자가 이 글을 숨겼어요. 이웃에게 보이지 않아요.</span></div>
          )}
          {p.status === "review" && (
            <div className="notice warn" style={{ marginTop: 12 }}>
              <Icon name="shield" size={18} />
              <span>검수 대기 중이에요: {p.review?.join(", ")}. 단어 검사라 잘못 걸렸을 수 있어요. 운영자 확인 후 공개됩니다.</span>
            </div>
          )}
          <p style={{ whiteSpace: "pre-wrap", margin: "16px 0 0" }}>{p.desc || "설명이 없어요."}</p>
          {p.exchangeWant && <p className="notice" style={{ marginTop: 12 }}><Icon name="swap" size={18} /> 원하는 교환품: <b>{p.exchangeWant}</b></p>}
          <ul className="info-list">
            <li><Icon name="pin" size={18} /> {postDong(p).gu} {postDong(p).name} · {fmtKm(distanceTo(p))}</li>
            <li><Icon name="clock" size={18} /> {timeAgo(p.posted, today)} 게시 · {left > 0 ? `${left}일 뒤 만료` : "만료됨"}</li>
            <li><Icon name="eye" size={18} /> 조회 {p.views} · 찜 {likeCount(p, fav)}</li>
          </ul>
          {p.mine && <OwnerPanel post={p} />}
          <div className="card profile" style={{ marginTop: 16 }}>
            <Avatar name={p.author} />
            <span style={{ flex: 1 }}><b>{p.author}</b> <span className="badge st-reserved" style={{ marginLeft: 4 }}>{p.mine ? "나 · 글쓴이" : "글쓴이"}</span><p className="meta">{postDong(p).name} 이웃{shares !== null && ` · 나눔 완료 ${shares}회`}</p></span>
          </div>
          {thanks.length > 0 && (() => {
            const tagCount = new Map<string, number>();
            thanks.forEach((t) => t.tags.forEach((g) => tagCount.set(g, (tagCount.get(g) ?? 0) + 1)));
            return (
              <section className="card" style={{ marginTop: 8, padding: 14 }} aria-label="받은 감사 인사">
                <p className="label" style={{ margin: "0 0 8px" }}>💚 받은 감사 인사 {thanks.length}개</p>
                <div className="chips" style={{ flexWrap: "wrap" }}>{[...tagCount.entries()].sort((x, y) => y[1] - x[1]).map(([g, n]) => <span key={g} className="chip soft on">{g} {n}</span>)}</div>
                {thanks.filter((t) => t.message).slice(0, 3).map((t) => <p key={t.id} className="meta" style={{ marginTop: 6 }}>“{t.message}” — {t.from_nickname ?? "이웃"}</p>)}
              </section>);
          })()}
          <p className="notice" style={{ marginTop: 12 }}><Icon name="shield" size={18} /> 정확한 주소는 공개되지 않아요. 만날 땐 공공장소를 이용해 주세요.</p>
          <div className="action-bar">
            <button className={`action-fav${fav ? " on" : ""}`} onClick={() => toggleFav(p.id)} aria-pressed={fav} aria-label={fav ? "찜 해제" : "찜하기"}><Icon name="heart" /></button>
            {p.mine ? (p.server ? <Link className="btn btn-primary" href={`/posts/${p.id}/channel`}><Icon name="chat" size={18} />내 상품 방 (방장)</Link> : <span className="req-state">내가 쓴 글</span>)
              : <InquiryBox post={p} onDemo={() => toast.show("샘플 글에는 방이 없어요")} />}
          </div>
          <div style={{ height: 96 }} className="spacer-mobile" />
        </div>
      </div>
      {safety && <SafetySheet target={{ type: "post", postId: p.id }} user={p.ownerId ? { id: p.ownerId, nickname: p.author } : null} onClose={() => setSafety(false)} title="이 글 신고·차단" />}
      {toast.node}
    </>
  );
}
