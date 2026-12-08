"use client";
import Link from "next/link";
import { useMemo } from "react";
import { Icon } from "@/components/Icon";
import { Empty, KindBadge, TopBar } from "@/components/ui";
import { dongOf } from "@/lib/data";
import { match } from "@/lib/engine";
import { toEngine } from "@/lib/adapt";
import { useStore } from "@/lib/store";

export default function Matches() {
  const { posts, today } = useStore();
  const byId = useMemo(() => Object.fromEntries(posts.map((p) => [p.id, p])), [posts]);
  const res = useMemo(() => match(posts.filter((p) => p.status === "open").map(toEngine), today).matches, [posts, today]);

  return (
    <>
      <TopBar title="매칭 후보" />
      <p className="notice"><Icon name="spark" size={18} /> 구해요 글과 나눔·교환 글의 <b>제목에 같은 낱말</b>이 있고 <b>2km 안</b>이면 후보로 보여 줘요. 자동 추천일 뿐 거래 확정이 아니니 직접 확인해 주세요.</p>
      <div className="grid cards" style={{ marginTop: 16 }}>
        {res.map((m) => {
          const w = byId[m.want], o = byId[m.offer];
          return (
            <article key={m.want} className="card match-card">
              <div className="match-pair">
                <Link href={`/posts/${w.id}`} className="match-side"><KindBadge post={w} /><p className="post-title">{w.title}</p><p className="meta">{dongOf(w.dongId).name}</p></Link>
                <span className="match-mid"><Icon name="swap" />{m.km}km</span>
                <Link href={`/posts/${o.id}`} className="match-side"><KindBadge post={o} /><p className="post-title">{o.title}</p><p className="meta">{dongOf(o.dongId).name}</p></Link>
              </div>
              <div className="words"><span className="meta">겹친 낱말</span>{m.words.map((x) => <span className="word" key={x}>{x}</span>)}</div>
            </article>
          );
        })}
      </div>
      {!res.length && <Empty icon="swap" title="지금은 매칭 후보가 없어요" desc="구해요 글을 올리면 가까운 나눔 글을 찾아 드려요" />}
    </>
  );
}
