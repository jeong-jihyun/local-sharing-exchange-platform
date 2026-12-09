"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { Illust, Logo } from "./Art";
import { DongSelect } from "./DongSelect";
import { Icon } from "./Icon";
import { KIND_LABEL, STATUS_LABEL, categoryOf, dongOf, postDong, type Post } from "@/lib/data";
import { fmtKm, likeCount, timeAgo, useStore } from "@/lib/store";

const TABS = [
  { href: "/", label: "홈", icon: "home" },
  { href: "/explore", label: "탐색", icon: "search" },
  { href: "/new", label: "등록", icon: "plus", primary: true },
  { href: "/chat", label: "채팅", icon: "chat" },
  { href: "/me", label: "마이", icon: "user" },
];

export function SaveErrorBar() {
  const { saveError, favError } = useStore();
  const m = saveError || favError;
  return m ? <div className="save-error" role="alert"><Icon name="shield" size={18} />{m}</div> : null;
}

export function BottomNav() {
  const path = usePathname();
  return (
    <nav className="nav" aria-label="주요 메뉴">
      <div className="nav-brand"><Logo size={32} />초록이웃</div>
      {TABS.map((t) => {
        const on = t.href === "/" ? path === "/" : path.startsWith(t.href);
        return (
          <Link key={t.href} href={t.href} className={`nav-item${on ? " on" : ""}${t.primary ? " primary" : ""}`} aria-current={on ? "page" : undefined}>
            <span className="nav-ico"><Icon name={t.icon} size={t.primary ? 24 : 22} /></span>
            <span className="nav-label">{t.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

export function TopBar({ title, back = true, right }: { title: string; back?: boolean; right?: React.ReactNode }) {
  const router = useRouter();
  return (
    <header className="topbar">
      {back ? (
        <button className="icon-btn" onClick={() => (history.length > 1 ? router.back() : router.push("/"))} aria-label="뒤로">
          <Icon name="back" />
        </button>
      ) : <span className="icon-btn-space" />}
      <h1 className="t-title">{title}</h1>
      <span className="topbar-right">{right ?? <span className="icon-btn-space" />}</span>
    </header>
  );
}

export function Thumb({ post, ratio = "4/3" }: { post: Post; ratio?: string }) {
  const c = categoryOf(post.category);
  const [failed, setFailed] = useState(false);
  const src = post.photos?.[0] ?? (failed ? undefined : post.samples?.[0]);
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img className="thumb" style={{ aspectRatio: ratio }} src={src} alt={post.title} loading="lazy" onError={() => setFailed(true)} />;
  }
  return (
    <div className={`thumb thumb-${c.id}`} style={{ aspectRatio: ratio }} aria-hidden>
      <Icon name={c.icon} size={40} />
    </div>
  );
}

export function Gallery({ post }: { post: Post }) {
  const list = post.photos?.length ? post.photos : post.samples ?? [];
  const [i, setI] = useState(0);
  if (list.length <= 1) return <Thumb post={post} />;
  return (
    <div className="gallery">
      <div className="gallery-track" onScroll={(e) => { const el = e.currentTarget; setI(Math.round(el.scrollLeft / el.clientWidth)); }}>
        {list.map((src, k) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={k} src={src} alt={`${post.title} 사진 ${k + 1}`} className="thumb" loading={k ? "lazy" : "eager"} />
        ))}
      </div>
      <span className="gallery-count" aria-live="polite">{i + 1}/{list.length}</span>
      <div className="gallery-dots" aria-hidden>{list.map((_, k) => <span key={k} className={k === i ? "on" : ""} />)}</div>
    </div>
  );
}

export function KindBadge({ post }: { post: Post }) {
  return <span className={`badge kind-${post.kind}`}>{KIND_LABEL[post.kind]}</span>;
}
export function StatusBadge({ post }: { post: Post }) {
  if (post.status === "open") return null;
  return <span className={`badge st-${post.status}`}>{STATUS_LABEL[post.status]}</span>;
}

export function PostCard({ post }: { post: Post }) {
  const { favs, toggleFav, distanceTo, today } = useStore();
  const fav = favs.has(post.id);
  return (
    <article className={`card post-card${post.status === "expired" || post.status === "done" ? " dim" : ""}`}>
      <Link href={`/posts/${post.id}`} className="post-link">
        <Thumb post={post} />
        <div className="post-body">
          <div className="badges"><KindBadge post={post} /><StatusBadge post={post} /></div>
          <h3 className="post-title">{post.title}</h3>
          <p className="meta">{postDong(post).name} · {fmtKm(distanceTo(post))} · {timeAgo(post.posted, today)}</p>
          <p className="meta meta-sm"><Icon name="heart" size={14} /> {likeCount(post, fav)}{post.kind !== "want" && <> · 신청 {post.requests}</>}</p>
        </div>
      </Link>
      <button className={`fav-btn${fav ? " on" : ""}`} onClick={() => toggleFav(post.id)} aria-pressed={fav} aria-label={fav ? "찜 해제" : "찜하기"}>
        <Icon name="heart" size={20} />
      </button>
    </article>
  );
}

export function Chips<T extends string>({ items, value, onChange, label }: {
  items: { id: T; name: string }[]; value: T; onChange: (v: T) => void; label: string;
}) {
  return (
    <div className="chips" role="radiogroup" aria-label={label}>
      {items.map((i) => (
        <button key={i.id} role="radio" aria-checked={value === i.id} className={`chip${value === i.id ? " on" : ""}`} onClick={() => onChange(i.id)}>
          {i.name}
        </button>
      ))}
    </div>
  );
}

const ART: Record<string, "town" | "chat" | "heart" | "search" | "swap"> = { chat: "chat", heart: "heart", search: "search", swap: "swap" };
export function Empty({ icon, title, desc, action }: { icon: string; title: string; desc?: string; action?: React.ReactNode }) {
  return (
    <div className="empty">
      <Illust name={ART[icon] ?? "town"} />
      <p className="t-heading">{title}</p>
      {desc && <p className="meta" style={{ justifyContent: "center" }}>{desc}</p>}
      {action}
    </div>
  );
}

export function DongPicker() {
  const { dongId, saveProfile, session, profile } = useStore();
  const [open, setOpen] = useState(false);
  const [err, setErr] = useState("");
  const d = dongOf(dongId);
  return (
    <>
      <button className="dong-btn" onClick={() => setOpen(true)} aria-haspopup="dialog">
        <Icon name="pin" size={16} /> {d.gu} {d.name} <Icon name="down" size={16} />
      </button>
      {open && (
        <Sheet title="내 동네 설정" onClose={() => setOpen(false)}>
          {(!session || !profile) && <p className="meta" style={{ marginBottom: 10 }}>{!session ? "로그인하지 않으면 이 기기에만 저장돼요." : "프로필을 만들 때 함께 저장돼요."}</p>}
          {err && <p className="err" role="alert">{err}</p>}
          <DongSelect value={dongId} onPick={async (d, by) => {
            setErr("");
            const e = await saveProfile({ dong: d, setBy: by });
            if (e) setErr(e); else setOpen(false);
          }} />
        </Sheet>
      )}
    </>
  );
}

export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="sheet-wrap" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div className="sheet-handle" />
        <div className="sheet-head">
          <h2 className="t-title">{title}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="닫기"><Icon name="close" /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function useToast() {
  const [msg, setMsg] = useState<string | null>(null);
  const show = (m: string) => { setMsg(m); setTimeout(() => setMsg(null), 2400); };
  const node = msg ? <div className="toast" role="status">{msg}</div> : null;
  return { show, node };
}
