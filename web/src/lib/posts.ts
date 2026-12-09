// 서버(Supabase nanum_posts + nanum-photos) 글 읽기·쓰기
import type { Dong, Post, CategoryId, Kind, Status } from "./data";
import { supabase } from "./supabase";

const BUCKET = "nanum-photos";
const COLS = "id,owner_id,kind,title,description,category,exchange_want,dong_id,dong_name,dong_area,dong_lat,dong_lon,photos,status,review_reasons,author_nickname,posted_on";

type Row = {
  id: string; owner_id: string; kind: Kind; title: string; description: string; category: CategoryId; exchange_want: string | null;
  dong_id: string; dong_name: string; dong_area: string; dong_lat: number; dong_lon: number; photos: string[];
  status: Status | "hidden"; review_reasons: string[]; author_nickname: string; posted_on: string;
};

const photoUrl = (path: string) => supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;

export function rowToPost(r: Row, uid?: string): Post {
  const dong: Dong = { id: r.dong_id, name: r.dong_name, gu: r.dong_area, lat: Number(r.dong_lat), lon: Number(r.dong_lon) };
  return {
    id: r.id, kind: r.kind, title: r.title, desc: r.description, category: r.category, dongId: r.dong_id, dong,
    posted: r.posted_on, status: r.status === "hidden" ? "done" : r.status, exchangeWant: r.exchange_want ?? undefined,
    author: r.author_nickname, likes: 0, views: 0, requests: 0, photos: r.photos.map(photoUrl),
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
