// 서버(Supabase nanum_posts + nanum-photos) 글 읽기·쓰기
import type { Dong, Post, CategoryId, Kind, Status } from "./data";
import { supabase } from "./supabase";

const BUCKET = "nanum-photos";
const COLS = "id,owner_id,kind,title,description,category,exchange_want,dong_id,dong_name,dong_area,dong_lat,dong_lon,photos,status,review_reasons,author_nickname,posted_on,view_count,fav_count,request_count,chosen_user_id,chosen_nickname,bumped_at";

type Row = {
  id: string; owner_id: string; kind: Kind; title: string; description: string; category: CategoryId; exchange_want: string | null;
  dong_id: string; dong_name: string; dong_area: string; dong_lat: number; dong_lon: number; photos: string[];
  status: Status; review_reasons: string[]; author_nickname: string; posted_on: string; view_count: number; fav_count: number; request_count: number; chosen_user_id: string | null; chosen_nickname: string | null; bumped_at?: string | null;
};

const photoUrl = (path: string) => supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;

export function rowToPost(r: Row, uid?: string): Post {
  const dong: Dong = { id: r.dong_id, name: r.dong_name, gu: r.dong_area, lat: Number(r.dong_lat), lon: Number(r.dong_lon) };
  return {
    id: r.id, kind: r.kind, title: r.title, desc: r.description, category: r.category, dongId: r.dong_id, dong,
    posted: r.posted_on, status: r.status, exchangeWant: r.exchange_want ?? undefined,
    author: r.author_nickname, likes: r.fav_count, views: r.view_count, requests: r.request_count, photos: r.photos.map(photoUrl), photoPaths: r.photos, ownerId: r.owner_id, chosenUserId: r.chosen_user_id ?? undefined, chosenNickname: r.chosen_nickname ?? undefined, bumpedAt: r.bumped_at ?? undefined,
    mine: !!uid && r.owner_id === uid, review: r.review_reasons, server: true,
  };
}

// 내 동네 중심 약 15km 사각형 안의 글 + 내 글(검수중 포함)
export async function fetchNearby(dong: Dong, uid?: string): Promise<Post[]> {
  const dLat = 0.14, dLon = 0.17;
  const { data, error } = await supabase.from("nanum_posts").select(COLS)
    .gte("dong_lat", dong.lat - dLat).lte("dong_lat", dong.lat + dLat)
    .gte("dong_lon", dong.lon - dLon).lte("dong_lon", dong.lon + dLon)
    .order("created_at", { ascending: false }).limit(200);
  if (error) throw error;
  const rows = (data ?? []) as Row[];
  if (uid) {
    const mine = await supabase.from("nanum_posts").select(COLS).eq("owner_id", uid).order("created_at", { ascending: false }).limit(100);
    for (const r of (mine.data ?? []) as Row[]) if (!rows.some((x) => x.id === r.id)) rows.push(r);
  }
  return rows.map((r) => rowToPost(r, uid));
}

async function dataUrlToBlob(u: string) { return (await fetch(u)).blob(); }

export async function createPost(input: {
  uid: string; nickname: string; dong: Dong; kind: Kind; title: string; desc: string; category: CategoryId; exchangeWant?: string; photos: string[];
}, onProgress?: (done: number, total: number) => void): Promise<Post> {
  const id = crypto.randomUUID();
  const paths: string[] = [];
  try {
    for (const [i, p] of input.photos.entries()) {
      const path = `${input.uid}/${id}/${i + 1}.jpg`;
      const { error } = await supabase.storage.from(BUCKET).upload(path, await dataUrlToBlob(p), { contentType: "image/jpeg", upsert: false });
      if (error) throw error;
      paths.push(path);
      onProgress?.(i + 1, input.photos.length);
    }
    const { data, error } = await supabase.from("nanum_posts").insert({
      id, owner_id: input.uid, kind: input.kind, title: input.title, description: input.desc, category: input.category,
      exchange_want: input.exchangeWant ?? null, dong_id: input.dong.id, dong_name: input.dong.name, dong_area: input.dong.gu,
      dong_lat: input.dong.lat, dong_lon: input.dong.lon, photos: paths, author_nickname: input.nickname,
    }).select(COLS).single();
    if (error) throw error;
    return rowToPost(data as Row, input.uid);
  } catch (e) {
    if (paths.length) await supabase.storage.from(BUCKET).remove(paths); // 올리다 실패하면 사진도 지움
    throw e;
  }
}

// ── 찜·조회수·내 글 고치기 ──
export async function fetchFavIds(uid: string): Promise<string[]> {
  const { data, error } = await supabase.from("nanum_favorites").select("post_id").eq("user_id", uid).limit(500);
  if (error) throw error;
  return (data ?? []).map((r: { post_id: string }) => r.post_id);
}

export async function setFavServer(uid: string, postId: string, on: boolean) {
  const q = on
    ? supabase.from("nanum_favorites").insert({ user_id: uid, post_id: postId })
    : supabase.from("nanum_favorites").delete().eq("user_id", uid).eq("post_id", postId);
  const { error } = await q;
  if (error && error.code !== "23505") throw error; // 이미 찜한 경우는 무시
}

export async function addView(postId: string) {
  await supabase.rpc("nanum_view", { p_id: postId });
}

export async function updatePost(id: string, fields: Partial<{ status: Status; title: string; description: string; category: CategoryId; exchange_want: string | null; posted_on: string }>, uid?: string): Promise<Post> {
  const { data, error } = await supabase.from("nanum_posts").update(fields).eq("id", id).select(COLS).single();
  if (error) throw error;
  return rowToPost(data as Row, uid);
}

export async function deletePost(p: Post) {
  const { error } = await supabase.from("nanum_posts").delete().eq("id", p.id);
  if (error) throw error;
  if (p.photoPaths?.length) await supabase.storage.from(BUCKET).remove(p.photoPaths);
}

// ── 받고 싶어요 신청 ──
export type ReqStatus = "pending" | "chosen" | "declined" | "cancelled";
export type Req = { id: string; post_id: string; requester_id: string; requester_nickname: string; message: string; status: ReqStatus; created_at: string };
const RCOLS = "id,post_id,requester_id,requester_nickname,message,status,created_at";

export async function fetchRequests(postId: string): Promise<Req[]> {
  const { data, error } = await supabase.from("nanum_requests").select(RCOLS).eq("post_id", postId).order("created_at");
  if (error) throw error;
  return (data ?? []) as Req[];
}
export async function fetchMyRequests(uid: string): Promise<Req[]> {
  const { data, error } = await supabase.from("nanum_requests").select(RCOLS).eq("requester_id", uid).order("created_at", { ascending: false }).limit(100);
  if (error) throw error;
  return (data ?? []) as Req[];
}
export async function sendRequest(postId: string, uid: string, nickname: string, message: string, existing?: Req): Promise<Req> {
  const q = existing
    ? supabase.from("nanum_requests").update({ status: "pending", message }).eq("id", existing.id)
    : supabase.from("nanum_requests").insert({ post_id: postId, requester_id: uid, requester_nickname: nickname, message });
  const { data, error } = await q.select(RCOLS).single();
  if (error) throw error;
  return data as Req;
}
export async function setRequestStatus(id: string, status: ReqStatus): Promise<Req> {
  const { data, error } = await supabase.from("nanum_requests").update({ status }).eq("id", id).select(RCOLS).single();
  if (error) throw error;
  return data as Req;
}
