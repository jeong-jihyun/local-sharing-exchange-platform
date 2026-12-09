"use client";
import Link from "next/link";
import { use, useEffect } from "react";
import { OwnerPanel } from "@/components/OwnerPanel";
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
  const p = posts.find((x) => x.id === id);
  const pid = p?.id;
  useEffect(() => { if (p) viewPost(p); }, [pid]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!p) return ready ? (<><TopBar title="게시글" /><Empty icon="box" title="글을 찾을 수 없어요" desc="삭제되었거나 비공개된 글입니다" action={<Link className="btn btn-secondary btn-sm" href="/explore">둘러보기</Link>} /></>) : null;

  const fav = favs.has(p.id);
  const left = EXPIRE_DAYS - daysBetween(p.posted, today);
  const closed = p.status === "done" || p.status === "expired";
  const cta = p.kind === "want" ? "가지고 있어요" : p.kind === "exchange" ? "교환 신청하기" : "받고 싶어요 신청";

  return (
    <>
      <TopBar title={KIND_LABEL[p.kind]} right={<button className="icon-btn" aria-label="신고하기" onClick={() => toast.show("신고는 7단계에서 연결됩니다")}><Icon name="flag" /></button>} />
      <div className="detail-layout">
        <div className="detail-hero"><Gallery post={p} /></div>
        <div className="detail-body">
          <div className="badges"><KindBadge post={p} /><StatusBadge post={p} /><span className="badge" style={{ background: "#eef1ef", color: "#4d5a54" }}>{categoryOf(p.category).name}</span></div>
          <h1 className="t-display" style={{ marginTop: 8 }}>{p.title}</h1>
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
            <li><Icon name="eye" size={18} /> 조회 {p.views} · 찜 {likeCount(p, fav)}{p.kind !== "want" && ` · 신청 ${p.requests}명`}</li>
          </ul>
          {p.mine && <OwnerPanel post={p} />}
          <div className="card profile" style={{ marginTop: 16 }}>
            <Avatar name={p.author} />
            <span style={{ flex: 1 }}><b>{p.author}</b><p className="meta">{postDong(p).name} 이웃 · 나눔 {(p.author.length * 3) % 11}회</p></span>
          </div>
          <p className="notice" style={{ marginTop: 12 }}><Icon name="shield" size={18} /> 정확한 주소는 공개되지 않아요. 만날 땐 공공장소를 이용해 주세요.</p>
          <div className="action-bar">
            <button className={`action-fav${fav ? " on" : ""}`} onClick={() => toggleFav(p.id)} aria-pressed={fav} aria-label={fav ? "찜 해제" : "찜하기"}><Icon name="heart" /></button>
            <button className="btn btn-primary" disabled={closed || p.mine} onClick={() => toast.show("신청·채팅은 5~6단계에서 연결됩니다")}>
              {p.mine ? "내가 쓴 글" : closed ? "마감된 글" : cta}
            </button>
          </div>
          <div style={{ height: 96 }} className="spacer-mobile" />
        </div>
      </div>
      {toast.node}
    </>
  );
}
