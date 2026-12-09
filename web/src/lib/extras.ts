// 벤치마킹 기능: 키워드 알림(당근·번개장터), 감사 인사(Buy Nothing·당근 후기), 동네 지표(Buy Nothing), 끌어올리기(당근)
import { supabase } from "./supabase";

export const THANK_TAGS = ["친절해요", "약속을 잘 지켜요", "설명과 같아요", "물건 상태가 좋아요", "응답이 빨라요"] as const;
export type Thanks = { id: number; post_id: string; from_user: string; from_nickname: string | null; tags: string[]; message: string | null; created_at: string };

const errText = (e: unknown, fallback: string) => {
  const m = e && typeof e === "object" && "message" in e ? String((e as { message: unknown }).message) : "";
  return /[가-힣]/.test(m) ? m : fallback;
};

// 키워드
export async function fetchKeywords(): Promise<string[]> {
  const { data, error } = await supabase.from("nanum_keywords").select("keyword").order("created_at");
  if (error) throw error;
  return (data ?? []).map((r) => (r as { keyword: string }).keyword);
}
export async function addKeyword(k: string): Promise<string | null> {
  const { error } = await supabase.from("nanum_keywords").insert({ keyword: k.trim() });
  if (!error) return null;
  return error.code === "23505" ? "이미 등록한 키워드예요" : errText(error, "등록하지 못했어요");
}
export async function removeKeyword(k: string) {
  const { error } = await supabase.from("nanum_keywords").delete().eq("keyword", k);
  if (error) throw error;
}

// 감사 인사
export async function thanksTo(userId: string): Promise<Thanks[]> {
  const { data, error } = await supabase.from("nanum_thanks").select("id,post_id,from_user,from_nickname,tags,message,created_at").eq("to_user", userId).order("id", { ascending: false }).limit(50);
  if (error) throw error;
  return (data ?? []) as Thanks[];
}
export async function myThankedPostIds(uid: string): Promise<Set<string>> {
  const { data } = await supabase.from("nanum_thanks").select("post_id").eq("from_user", uid);
  return new Set((data ?? []).map((r) => (r as { post_id: string }).post_id));
}
export async function sendThanks(postId: string, tags: string[], message: string): Promise<string | null> {
  const { error } = await supabase.from("nanum_thanks").insert({ post_id: postId, tags, message: message.trim() || null });
  if (!error) return null;
  return error.code === "23505" ? "이미 감사 인사를 남겼어요" : errText(error, "남기지 못했어요. 다시 해 주세요");
}

// 동네 지표
export type DongStats = { done_month: number; open_now: number; thanks_month: number };
export async function dongStats(lat: number, lon: number): Promise<DongStats | null> {
  const { data, error } = await supabase.rpc("nanum_dong_stats", { p_lat: lat, p_lon: lon });
  return error ? null : (data as DongStats);
}

// 끌어올리기
export async function bumpPost(id: string): Promise<string | null> {
  const { error } = await supabase.rpc("nanum_bump", { p_post: id });
  return error ? errText(error, "끌어올리지 못했어요") : null;
}
