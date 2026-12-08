"use client";
// 1단계: 기기(localStorage)에 찜·내 글·동네를 저장. 2단계부터 Supabase로 옮긴다.
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { SAMPLE_POSTS, dongOf, todaySeoul, type Post } from "./data";
import { check, isExpired, km } from "./engine";

type Store = {
  ready: boolean;
  dongId: string;
  setDongId: (id: string) => void;
  posts: Post[];
  favs: Set<string>;
  toggleFav: (id: string) => void;
  addPost: (p: Omit<Post, "id" | "posted" | "status" | "likes" | "views" | "requests" | "author" | "mine">) => Post;
  distanceTo: (p: Post) => number;
  today: string;
};

const Ctx = createContext<Store | null>(null);
const KEY = "nanum.v1";

function safeLoad(): { dongId?: string; favs?: string[]; mine?: Post[] } {
  try { return JSON.parse(localStorage.getItem(KEY) || "{}"); } catch { return {}; }
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [dongId, setDongIdState] = useState("yeoksam");
  const [favs, setFavs] = useState<Set<string>>(new Set());
  const [mine, setMine] = useState<Post[]>([]);
  const today = todaySeoul();

  useEffect(() => {
    const s = safeLoad();
    if (s.dongId) setDongIdState(s.dongId);
    if (s.favs) setFavs(new Set(s.favs));
    if (s.mine) setMine(s.mine);
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try { localStorage.setItem(KEY, JSON.stringify({ dongId, favs: [...favs], mine })); } catch { /* 저장 공간 부족 등 */ }
  }, [ready, dongId, favs, mine]);

  const posts = useMemo(() => {
    const all = [...mine, ...SAMPLE_POSTS];
    return all.map((p) => (p.status !== "done" && isExpired(p, today) ? { ...p, status: "expired" as const } : p));
  }, [mine, today]);

  const toggleFav = useCallback((id: string) => {
    setFavs((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  }, []);

  const addPost: Store["addPost"] = useCallback((p) => {
    const reasons = check({ title: p.title, desc: p.desc, dong: dongOf(p.dongId).name });
    const post: Post = {
      ...p, id: "m" + Date.now().toString(36), posted: today, author: "나", likes: 0, views: 0, requests: 0, mine: true,
      status: reasons.length ? "review" : "open", review: reasons,
    };
    setMine((m) => [post, ...m]);
    return post;
  }, [today]);

  const distanceTo = useCallback((p: Post) => km(dongOf(dongId), dongOf(p.dongId)), [dongId]);

  const value = { ready, dongId, setDongId: setDongIdState, posts, favs, toggleFav, addPost, distanceTo, today };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error("StoreProvider 밖에서 사용");
  return s;
}

export function timeAgo(posted: string, today: string) {
  const d = Math.round((Date.parse(today) - Date.parse(posted)) / 86400000);
  return d <= 0 ? "오늘" : d === 1 ? "어제" : `${d}일 전`;
}
export function fmtKm(d: number) {
  return d < 0.5 ? "500m 이내" : `약 ${d < 10 ? d.toFixed(1) : Math.round(d)}km`;
}
