"use client";
// 1단계: 기기(localStorage)에 찜·내 글·동네를 저장. 2단계부터 Supabase로 옮긴다.
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { SAMPLE_POSTS, dongOf, todaySeoul, type Post } from "./data";
import { check, isExpired, km } from "./engine";
import { supabase, supabaseReady } from "./supabase";
import type { Session } from "@supabase/supabase-js";

export type Profile = { id: string; nickname: string; dong_id: string; dong_set_by: "gps" | "manual" };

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
  session: Session | null;
  profile: Profile | null;
  authReady: boolean;
  saveProfile: (p: { nickname?: string; dongId: string; setBy: "gps" | "manual" }) => Promise<string | null>;
  signOut: () => Promise<void>;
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
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [authReady, setAuthReady] = useState(!supabaseReady);

  // 로그인 상태와 프로필 불러오기
  useEffect(() => {
    if (!supabaseReady) return;
    let alive = true;
    const load = async (s: Session | null) => {
      if (!alive) return;
      setSession(s);
      if (!s) { setProfile(null); setAuthReady(true); return; }
      const { data } = await supabase.from("nanum_profiles").select("id,nickname,dong_id,dong_set_by").eq("id", s.user.id).maybeSingle();
      if (!alive) return;
      setProfile(data as Profile | null);
      if (data?.dong_id) setDongIdState(data.dong_id);
      setAuthReady(true);
    };
    supabase.auth.getSession().then(({ data }) => load(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => { setTimeout(() => load(s), 0); });
    return () => { alive = false; sub.subscription.unsubscribe(); };
  }, []);

  const saveProfile: Store["saveProfile"] = useCallback(async ({ nickname, dongId: d, setBy }) => {
    setDongIdState(d);
    if (!session) return null; // 로그인 전에는 기기에만 저장
    const row = { id: session.user.id, dong_id: d, dong_set_by: setBy, dong_set_at: new Date().toISOString(), ...(nickname ? { nickname } : {}) };
    const q = profile
      ? supabase.from("nanum_profiles").update(row).eq("id", session.user.id)
      : supabase.from("nanum_profiles").insert({ ...row, nickname: nickname ?? "" });
    const { data, error } = await q.select("id,nickname,dong_id,dong_set_by").single();
    if (error) return error.code === "23505" ? "이미 쓰고 있는 닉네임이에요" : error.code === "23514" ? "닉네임은 2~12자로 써 주세요" : "저장하지 못했어요. 잠시 뒤 다시 해 주세요";
    setProfile(data as Profile);
    return null;
  }, [session, profile]);

  const signOut = useCallback(async () => { await supabase.auth.signOut(); setProfile(null); }, []);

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

  const value = { ready, dongId, setDongId: setDongIdState, posts, favs, toggleFav, addPost, distanceTo, today, session, profile, authReady, saveProfile, signOut };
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
