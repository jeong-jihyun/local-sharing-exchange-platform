"use client";
// 찜·동네는 기기(localStorage), 로그인 전 내 글은 IndexedDB, 로그인 후 글은 서버(Supabase)
import { addBlock, amIAdmin, fetchBlocks, removeBlock } from "./safety";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { SAMPLE_KM, SAMPLE_POSTS, dongOf, postDong, registerDong, todaySeoul, type Dong, type Post } from "./data";
import { check, isExpired, km } from "./engine";
import { supabase, supabaseReady } from "./supabase";
import { addView, createPost, deletePost, fetchFavIds, fetchNearby, setFavServer, updatePost } from "./posts";
import { get as idbGet, set as idbSet } from "idb-keyval";
import type { Session } from "@supabase/supabase-js";

export type Profile = { id: string; nickname: string; dong_id: string; dong_set_by: "gps" | "manual"; dong_name: string | null; dong_area: string | null; dong_lat: number | null; dong_lon: number | null };
const PROFILE_COLS = "id,nickname,dong_id,dong_set_by,dong_name,dong_area,dong_lat,dong_lon";
function profileDong(p: Profile): Dong | null {
  return p.dong_name && p.dong_area && p.dong_lat != null && p.dong_lon != null ? { id: p.dong_id, name: p.dong_name, gu: p.dong_area, lat: Number(p.dong_lat), lon: Number(p.dong_lon) } : null;
}

type Store = {
  ready: boolean;
  dongId: string;
  setDong: (d: Dong) => void;
  posts: Post[];
  favs: Set<string>;
  toggleFav: (id: string) => void;
  addPost: (p: Omit<Post, "id" | "posted" | "status" | "likes" | "views" | "requests" | "author" | "mine">) => Post;
  publishPost: (p: { kind: Post["kind"]; title: string; desc: string; category: Post["category"]; exchangeWant?: string; photos: string[] }, onProgress?: (d: number, t: number) => void) => Promise<Post>;
  serverState: "idle" | "loading" | "ok" | "error";
  editPost: (id: string, fields: Parameters<typeof updatePost>[1]) => Promise<void>;
  removePost: (p: Post) => Promise<void>;
  viewPost: (p: Post) => void;
  favError: string;
  refreshServer: () => void;
  distanceTo: (p: Post) => number;
  today: string;
  saveError: string;
  session: Session | null;
  profile: Profile | null;
  authReady: boolean;
  saveProfile: (p: { nickname?: string; dong: Dong; setBy: "gps" | "manual" }) => Promise<string | null>;
  signOut: () => Promise<void>;
  blocked: Set<string>;
  block: (userId: string) => Promise<void>;
  unblock: (userId: string) => Promise<void>;
  isAdmin: boolean;
};

const Ctx = createContext<Store | null>(null);
const KEY = "nanum.v1";
const IDB_MINE = "nanum.mine"; // 내 글(사진 포함)은 용량이 큰 기기 저장소(IndexedDB)에 둔다

function safeLoad(): { dongId?: string; dong?: Dong; favs?: string[]; mine?: Post[] } {
  try { return JSON.parse(localStorage.getItem(KEY) || "{}"); } catch { return {}; }
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [dong, setDongState] = useState<Dong>(dongOf("yeoksam"));
  const dongId = dong.id;
  const setDong = useCallback((d: Dong) => { registerDong(d); setDongState(d); }, []);
  const [favs, setFavs] = useState<Set<string>>(new Set());
  const [mine, setMine] = useState<Post[]>([]);
  const [saveError, setSaveError] = useState("");
  const [server, setServer] = useState<Post[]>([]);
  const [serverState, setServerState] = useState<Store["serverState"]>("idle");
  const [reload, setReload] = useState(0);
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
      const { data } = await supabase.from("nanum_profiles").select(PROFILE_COLS).eq("id", s.user.id).maybeSingle();
      if (!alive) return;
      setProfile(data as Profile | null);
      const pd = data ? profileDong(data as Profile) : null;
      if (pd) setDong(pd); else if (data?.dong_id) setDong(dongOf(data.dong_id));
      setAuthReady(true);
    };
    supabase.auth.getSession().then(({ data }) => load(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => { setTimeout(() => load(s), 0); });
    return () => { alive = false; sub.subscription.unsubscribe(); };
  }, [setDong]);

  const saveProfile: Store["saveProfile"] = useCallback(async ({ nickname, dong: d, setBy }) => {
    setDong(d);
    if (!session) return null; // 로그인 전에는 기기에만 저장
    if (!profile && !nickname) return null; // 프로필을 만들기 전이면 기기에만 두고, 프로필 만들 때 함께 저장
    const row = { id: session.user.id, dong_id: d.id, dong_name: d.name, dong_area: d.gu, dong_lat: d.lat, dong_lon: d.lon, dong_set_by: setBy, dong_set_at: new Date().toISOString(), ...(nickname ? { nickname } : {}) };
    const q = profile
      ? supabase.from("nanum_profiles").update(row).eq("id", session.user.id)
      : supabase.from("nanum_profiles").insert({ ...row, nickname: nickname ?? "" });
    const { data, error } = await q.select(PROFILE_COLS).single();
    if (error) return error.code === "23505" ? "이미 쓰고 있는 닉네임이에요" : error.code === "23514" ? "닉네임은 2~12자로 써 주세요" : "저장하지 못했어요. 잠시 뒤 다시 해 주세요";
    setProfile(data as Profile);
    return null;
  }, [session, profile, setDong]);

  const signOut = useCallback(async () => { await supabase.auth.signOut(); setProfile(null); }, []);

  useEffect(() => {
    const s = safeLoad();
    if (s.dong?.id) setDong(s.dong); else if (s.dongId) setDong(dongOf(s.dongId));
    if (s.favs) setFavs(new Set(s.favs));
    (async () => {
      let m: Post[] | undefined;
      try { m = await idbGet<Post[]>(IDB_MINE); } catch { /* 사생활 보호 모드 등 */ }
      if (!m && s.mine?.length) m = s.mine; // 예전 방식(localStorage)에 있던 글 옮기기
      if (m) setMine(m);
      try { await navigator.storage?.persist?.(); } catch { /* 지원 안 함 */ }
      setReady(true);
    })();
  }, [setDong]);

  useEffect(() => {
    if (!ready) return;
    try { localStorage.setItem(KEY, JSON.stringify({ dong, favs: [...favs] })); } catch { /* 작은 값이라 거의 실패 안 함 */ }
  }, [ready, dong, favs]);

  useEffect(() => {
    if (!ready) return;
    idbSet(IDB_MINE, mine)
      .then(() => setSaveError(""))
      .catch(() => setSaveError("이 기기에 글을 저장하지 못했어요. 저장 공간이 부족하거나 사생활 보호 모드일 수 있어요. 사진 수를 줄여 다시 올려 주세요."));
  }, [ready, mine]);

  // 서버 글: 동네·로그인이 바뀌면 다시 불러온다
  const uid = session?.user.id;
  useEffect(() => {
    if (!ready || !supabaseReady) return;
    let alive = true;
    setServerState("loading");
    fetchNearby(dong, uid).then((p) => { if (alive) { setServer(p); setServerState("ok"); } })
      .catch(() => { if (alive) setServerState("error"); });
    return () => { alive = false; };
  }, [ready, dong, uid, reload]);
  const refreshServer = useCallback(() => setReload((n) => n + 1), []);

  // 7단계: 차단한 이웃과 관리자 여부
  const [blocked, setBlocked] = useState<Set<string>>(new Set());
  const [isAdmin, setIsAdmin] = useState(false);
  useEffect(() => {
    if (!uid) { setBlocked(new Set()); setIsAdmin(false); return; }
    fetchBlocks().then((b) => setBlocked(new Set(b.map((x) => x.blocked_id)))).catch(() => {});
    amIAdmin().then(setIsAdmin).catch(() => setIsAdmin(false));
  }, [uid]);
  const block = useCallback(async (id: string) => { await addBlock(id); setBlocked((s) => new Set([...s, id])); }, []);
  const unblock = useCallback(async (id: string) => { await removeBlock(id); setBlocked((s) => { const n = new Set(s); n.delete(id); return n; }); }, []);

  const posts = useMemo(() => {
    const samples = SAMPLE_POSTS.map((p) => ({ ...p, dongId: dong.id, dong, demoKm: SAMPLE_KM[p.id] ?? 1 }));
    const all = [...server.filter((p) => p.mine || (p.status !== "hidden" && !(p.ownerId && blocked.has(p.ownerId)))), ...mine, ...samples];
    return all.map((p) => (p.status !== "done" && isExpired(p, today) ? { ...p, status: "expired" as const } : p));
  }, [server, mine, today, dong, blocked]);

  const [favError, setFavError] = useState("");
  useEffect(() => { if (!favError) return; const t = setTimeout(() => setFavError(""), 3500); return () => clearTimeout(t); }, [favError]);
  // 로그인하면 서버 찜 목록을 합친다(샘플·기기 글 찜은 기기에)
  useEffect(() => {
    if (!uid) return;
    fetchFavIds(uid).then((ids) => setFavs((s) => new Set([...s, ...ids]))).catch(() => {});
  }, [uid]);

  const toggleFav = useCallback((id: string) => {
    const on = !favs.has(id);
    setFavs((s) => { const n = new Set(s); if (on) n.add(id); else n.delete(id); return n; });
    const sp = server.find((p) => p.id === id);
    if (!sp) return;
    if (!uid) { setFavError("로그인하면 찜이 저장돼요"); return; }
    setServer((list) => list.map((p) => (p.id === id ? { ...p, likes: Math.max(0, p.likes + (on ? 1 : -1)) } : p)));
    setFavServer(uid, id, on).then(() => setFavError("")).catch(() => {
      // 실패하면 되돌림
      setFavs((s) => { const n = new Set(s); if (on) n.delete(id); else n.add(id); return n; });
      setServer((list) => list.map((p) => (p.id === id ? { ...p, likes: Math.max(0, p.likes + (on ? -1 : 1)) } : p)));
      setFavError("찜을 저장하지 못했어요. 다시 눌러 주세요");
    });
  }, [favs, server, uid]);

  const editPost: Store["editPost"] = useCallback(async (id, fields) => {
    const p = await updatePost(id, fields, uid);
    setServer((list) => list.map((x) => (x.id === id ? { ...p } : x)));
  }, [uid]);

  const removePost: Store["removePost"] = useCallback(async (p) => {
    if (p.server) { await deletePost(p); setServer((list) => list.filter((x) => x.id !== p.id)); }
    else setMine((m) => m.filter((x) => x.id !== p.id));
  }, []);

  const viewPost = useCallback((p: Post) => {
    if (!p.server || p.mine) return;
    const k = "nanum.viewed";
    try {
      const seen: string[] = JSON.parse(sessionStorage.getItem(k) || "[]");
      if (seen.includes(p.id)) return;
      sessionStorage.setItem(k, JSON.stringify([...seen, p.id].slice(-200)));
    } catch { /* 저장 안 되면 그냥 셈 */ }
    addView(p.id).catch(() => {});
  }, []);

  const addPost: Store["addPost"] = useCallback((p) => {
    const reasons = check({ title: p.title, desc: p.desc, dong: dong.name });
    const post: Post = {
      ...p, dongId: dong.id, dong, id: "m" + Date.now().toString(36), posted: today, author: profile?.nickname ?? "나", likes: 0, views: 0, requests: 0, mine: true,
      status: reasons.length ? "review" : "open", review: reasons,
    };
    setMine((m) => [post, ...m]);
    return post;
  }, [today, profile, dong]);

  const publishPost: Store["publishPost"] = useCallback(async (p, onProgress) => {
    if (!session || !profile) throw new Error("로그인과 프로필이 필요해요");
    const post = await createPost({ uid: session.user.id, nickname: profile.nickname, dong, ...p }, onProgress);
    setServer((s) => [post, ...s]);
    return post;
  }, [session, profile, dong]);

  const distanceTo = useCallback((p: Post) => p.demoKm ?? km(dong, postDong(p)), [dong]);

  const value = { ready, dongId, setDong, posts, favs, toggleFav, addPost, publishPost, serverState, refreshServer, editPost, removePost, viewPost, favError, distanceTo, today, saveError, session, profile, authReady, saveProfile, signOut, blocked, block, unblock, isAdmin };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

/** 최신순 정렬 키: 끌어올린 시각(같은 날 안에서 위로) → 게시일 */
export const recentKey = (p: Post) => p.posted + (p.bumpedAt ? "~" + p.bumpedAt : "");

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

// 서버 글은 찜 수에 내 찜이 이미 들어 있고, 샘플·기기 글은 내 찜을 더해 보여 준다
export function likeCount(p: Post, fav: boolean) {
  return p.server ? p.likes : p.likes + (fav ? 1 : 0);
}
