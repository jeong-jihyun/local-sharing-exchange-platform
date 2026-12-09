// 상품(글)마다 공개 단체 채널. 방장 = 글쓴이.
import { supabase } from "./supabase";

export type CMsg = { id: number; post_id: string; sender_id: string; sender_nickname: string; body: string; created_at: string; secret_to: string | null; edited_at: string | null; deleted_at: string | null; hidden_at?: string | null };
const COLS = "id,post_id,sender_id,sender_nickname,body,created_at,secret_to,edited_at,deleted_at,hidden_at";

export async function fetchChannel(postId: string): Promise<CMsg[]> {
  const { data, error } = await supabase.from("nanum_channel_messages").select(COLS).eq("post_id", postId).order("id", { ascending: false }).limit(300);
  if (error) throw error;
  return ((data ?? []) as CMsg[]).reverse();
}
export async function channelCount(postId: string): Promise<number> {
  const { data } = await supabase.from("nanum_channel_messages").select("sender_id").eq("post_id", postId).limit(500);
  return new Set((data ?? []).map((r: { sender_id: string }) => r.sender_id)).size;
}
// secretTo: 비밀글 받는 사람(이웃이 쓰면 서버가 방장으로 바꿈)
export async function sendChannel(postId: string, uid: string, body: string, secretTo?: string | null): Promise<CMsg> {
  const { data, error } = await supabase.from("nanum_channel_messages").insert({ post_id: postId, sender_id: uid, sender_nickname: "-", body, secret_to: secretTo ?? null }).select(COLS).single();
  if (error) throw error;
  return data as CMsg;
}
export function subscribeChannel(postId: string, onMsg: (m: CMsg) => void) {
  const ch = supabase.channel(`channel-${postId}`)
    .on("postgres_changes", { event: "INSERT", schema: "public", table: "nanum_channel_messages", filter: `post_id=eq.${postId}` }, (p) => onMsg(p.new as CMsg))
    .on("postgres_changes", { event: "UPDATE", schema: "public", table: "nanum_channel_messages", filter: `post_id=eq.${postId}` }, (p) => onMsg(p.new as CMsg))
    .subscribe();
  return () => { void supabase.removeChannel(ch); };
}
// 방장이 방에 글을 남긴 이웃을 나눔 상대로 선택(→ 예약중)
export async function pickUser(postId: string, userId: string) {
  const { error } = await supabase.rpc("nanum_pick", { p_post: postId, p_user: userId });
  if (error) throw error;
}
// 내가 글을 남긴 방(상품) id들
export async function myRoomPostIds(uid: string): Promise<string[]> {
  const { data } = await supabase.from("nanum_channel_messages").select("post_id").eq("sender_id", uid).order("id", { ascending: false }).limit(300);
  return [...new Set((data ?? []).map((r: { post_id: string }) => r.post_id))];
}

// 내 메시지 고치기·지우기(지우면 '삭제된 메시지'로 남음)
export async function editChannel(id: number, body: string): Promise<CMsg> {
  const { data, error } = await supabase.from("nanum_channel_messages").update({ body }).eq("id", id).select(COLS).single();
  if (error) throw error;
  return data as CMsg;
}
export async function deleteChannel(id: number): Promise<CMsg> {
  const { data, error } = await supabase.from("nanum_channel_messages").update({ deleted_at: new Date().toISOString() }).eq("id", id).select(COLS).single();
  if (error) throw error;
  return data as CMsg;
}
