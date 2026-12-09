"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { fetchHistory, type HistoryItem } from "@/lib/history";
import { THANK_TAGS, myThankedPostIds, sendThanks } from "@/lib/extras";
import { Icon } from "@/components/Icon";
import { Avatar } from "@/components/Art";
import { Chips, DongPicker, Empty, PostCard, Sheet, TopBar } from "@/components/ui";
import { useStore } from "@/lib/store";
import { dongOf } from "@/lib/data";
import { PushSetting } from "@/components/PushSetting";
import { EXPIRE_DAYS, daysBetween } from "@/lib/engine";

export default function Me() {
  const { posts, favs, session, profile, signOut, authReady, editPost, today, isAdmin, saveProfile, dongId } = useStore();
  const uid = session?.user.id;
  const [history, setHistory] = useState<HistoryItem[] | null>(null);
  useEffect(() => { if (uid) fetchHistory(uid).then(setHistory).catch(() => setHistory([])); else setHistory(null); }, [uid]);
  const [thanked, setThanked] = useState<Set<string>>(new Set());
  useEffect(() => { if (uid) myThankedPostIds(uid).then(setThanked).catch(() => {}); }, [uid]);
  const [thankFor, setThankFor] = useState<HistoryItem | null>(null);
  const [tTags, setTTags] = useState<string[]>([]);
  const [tMsg, setTMsg] = useState("");
  const [tErr, setTErr] = useState("");
  const [nickOpen, setNickOpen] = useState(false);
  const [nick, setNick] = useState("");
  const [nickErr, setNickErr] = useState("");
  const [nickBusy, setNickBusy] = useState(false);
  const [bumping, setBumping] = useState("");
  const soon = posts.filter((p) => p.mine && p.server && (p.status === "open" || p.status === "reserved") && EXPIRE_DAYS - daysBetween(p.posted, today) <= 3);
  const expiredMine = posts.filter((p) => p.mine && p.server && p.status === "expired");
  const [tab, setTab] = useState<"mine" | "fav" | "history">("mine");
  const mine = posts.filter((p) => p.mine);
  const favList = posts.filter((p) => favs.has(p.id));
  const gave = history ? history.filter((h) => h.role === "gave").length : mine.filter((p) => p.status === "done").length;
  const got = history ? history.filter((h) => h.role === "got").length : 0;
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
      {[...soon, ...expiredMine].length > 0 && (
        <section className="card" style={{ padding: 14, marginTop: 12, borderColor: "#f2d3a8", background: "#fffaf2" }} aria-label="곧 만료되는 글">
          <p className="label" style={{ margin: 0, color: "var(--warn)" }}><Icon name="clock" size={16} /> 곧 만료되거나 만료된 글 {soon.length + expiredMine.length}개</p>
          {[...soon, ...expiredMine].map((p) => {
            const left = EXPIRE_DAYS - daysBetween(p.posted, today);
            return (
              <div key={p.id} className="req-row">
                <Link href={`/posts/${p.id}`} style={{ flex: 1, minWidth: 0 }}><b>{p.title}</b><span className="meta" style={{ display: "block" }}>{left > 0 ? `${left}일 뒤 만료` : left === 0 ? "오늘 만료" : "만료됨"}</span></Link>
                <button className="btn btn-secondary btn-sm" disabled={bumping === p.id} onClick={async () => {
                  setBumping(p.id); try { await editPost(p.id, { posted_on: today, ...(p.status === "expired" ? { status: "open" as const } : {}) }); } catch { /* 아래 목록에서 다시 */ } setBumping("");
                }}>{bumping === p.id ? "올리는 중…" : "다시 올리기"}</button>
              </div>
            );
          })}
          <p className="meta" style={{ marginTop: 6 }}>다시 올리면 오늘부터 14일 동안 다시 보여요.</p>
        </section>
      )}
      <div className="stats" aria-label="나의 나눔 기록">
        <div className="card stat"><b>{mine.length}</b><span>올린 글</span></div>
        <div className="card stat"><b>{gave}</b><span>나눔 완료</span></div>
        <div className="card stat"><b>{got}</b><span>받은 나눔</span></div>
      </div>
      <section className="section">
        <Chips label="내 활동" value={tab} onChange={setTab} items={[{ id: "mine", name: `내 글 ${mine.length}` }, { id: "fav", name: `찜 ${favList.length}` }, { id: "history", name: `나눔 기록 ${gave + got}` }]} />
        {tab === "history" ? (!session ? <Empty icon="leaf" title="로그인하면 나눔 기록이 쌓여요" action={<Link href="/login" className="btn btn-primary btn-sm">로그인</Link>} />
          : history === null ? <p className="meta" style={{ marginTop: 12 }}>불러오는 중…</p>
          : !history.length ? <Empty icon="leaf" title="아직 나눔 기록이 없어요" desc="내 글을 나눔완료로 바꾸거나, 이웃에게 나눔 상대로 선택되면 여기에 남아요." />
          : <ol className="card history" style={{ marginTop: 12 }}>
            {history.map((h) => (
              <li key={h.role + h.id}>
                <span className={`role ${h.role === "gave" ? "give" : "take"}`}>{h.role === "gave" ? "나눔" : "받음"}</span>
                <Link href={`/posts/${h.id}`} className="grow"><b>{h.title}</b>
                  <span className="meta" style={{ display: "block" }}>{h.role === "gave" ? (h.other ? `${h.other}님에게` : "나눔 상대 기록 없음") : `${h.other ?? "이웃"}님에게 받음`} · {h.at.slice(0, 10).replaceAll("-", ".")}</span></Link>
                {h.role === "got" && (thanked.has(h.id)
                  ? <span className="meta">감사 완료</span>
                  : <button className="btn btn-primary btn-sm" onClick={() => { setThankFor(h); setTTags([]); setTMsg(""); setTErr(""); }}>감사 인사</button>)}
              </li>))}
          </ol>) : <>
        <div className="grid cards" style={{ marginTop: 12 }}>{list.map((p) => <PostCard key={p.id} post={p} />)}</div>
        {!list.length && (tab === "mine"
          ? <Empty icon="leaf" title="아직 올린 글이 없어요" action={<Link href="/new" className="btn btn-primary btn-sm">첫 나눔 올리기</Link>} />
          : <Empty icon="heart" title="찜한 글이 없어요" desc="마음에 드는 글의 하트를 눌러 보세요" />)}
        </>}
      </section>
      <section className="section card" aria-label="설정">
        <Link href="/matches" className="menu-row"><Icon name="swap" /><span className="grow">매칭 후보 보기</span><Icon name="next" size={18} /></Link>
        <PushSetting />
        <Link href="/me/keywords" className="menu-row"><Icon name="bell" /><span className="grow">키워드 알림</span><Icon name="next" size={18} /></Link>
        {profile && <button className="menu-row" style={{ width: "100%", textAlign: "left" }} onClick={() => { setNick(profile.nickname); setNickErr(""); setNickOpen(true); }}><Icon name="user" /><span className="grow">닉네임 바꾸기</span><span className="meta">{profile.nickname}</span></button>}
        <Link href="/guide" className="menu-row"><Icon name="leaf" /><span className="grow">이용 안내·안전 수칙</span><Icon name="next" size={18} /></Link>
        <Link href="/me/safety" className="menu-row"><Icon name="shield" /><span className="grow">차단·신고 내역</span><Icon name="next" size={18} /></Link>
        {isAdmin && <Link href="/admin" className="menu-row"><Icon name="flag" /><span className="grow">운영 검수 (관리자)</span><Icon name="next" size={18} /></Link>}
        {session && <button className="menu-row" style={{ width: "100%", textAlign: "left" }} onClick={signOut}><Icon name="back" /><span className="grow">로그아웃</span><span className="meta">{session.user.email}</span></button>}
      </section>
      {thankFor && (
        <Sheet title={`${thankFor.other ?? "이웃"}님께 감사 인사`} onClose={() => setThankFor(null)}>
          <p className="meta" style={{ margin: "0 0 8px" }}>「{thankFor.title}」 나눔은 어땠나요? 글쓴이 프로필에 보여요.</p>
          <div className="chips" style={{ flexWrap: "wrap" }}>
            {THANK_TAGS.map((t) => <button key={t} type="button" aria-pressed={tTags.includes(t)} className={`chip${tTags.includes(t) ? " on" : ""}`}
              onClick={() => setTTags((l) => (l.includes(t) ? l.filter((x) => x !== t) : [...l, t]))}>{t}</button>)}
          </div>
          <textarea className="input" style={{ marginTop: 10, minHeight: 80, padding: 10, width: "100%" }} maxLength={200} value={tMsg}
            onChange={(e) => setTMsg(e.target.value)} placeholder="감사 한마디 (선택, 200자)" aria-label="감사 한마디" />
          {tErr && <p className="err" role="alert">{tErr}</p>}
          <button className="btn btn-primary btn-block" style={{ marginTop: 10 }} disabled={!tTags.length && !tMsg.trim()} onClick={async () => {
            const e = await sendThanks(thankFor.id, tTags, tMsg);
            if (e) setTErr(e); else { setThanked((s) => new Set([...s, thankFor.id])); setThankFor(null); }
          }}>감사 인사 보내기</button>
        </Sheet>
      )}
      {nickOpen && profile && (
        <Sheet title="닉네임 바꾸기" onClose={() => setNickOpen(false)}>
          <input className="input" value={nick} maxLength={12} onChange={(e) => setNick(e.target.value)} aria-label="새 닉네임" />
          <p className="meta" style={{ marginTop: 6 }}>2~12자. 이미 올린 글·메시지에는 예전 닉네임이 그대로 남아요.</p>
          {nickErr && <p className="err" role="alert">{nickErr}</p>}
          <button className="btn btn-primary btn-block" style={{ marginTop: 10 }} disabled={nickBusy || nick.trim().length < 2 || nick.trim() === profile.nickname} onClick={async () => {
            setNickBusy(true); setNickErr("");
            const d = { id: profile.dong_id, name: profile.dong_name ?? "", gu: profile.dong_area ?? "", lat: Number(profile.dong_lat), lon: Number(profile.dong_lon) };
            const e = await saveProfile({ nickname: nick.trim(), dong: profile.dong_name ? d : dongOf(dongId), setBy: profile.dong_set_by });
            setNickBusy(false);
            if (e) setNickErr(e); else setNickOpen(false);
          }}>저장</button>
        </Sheet>
      )}
    </>
  );
}
