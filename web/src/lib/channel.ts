// 상품(글)마다 공개 단체 채널. 방장 = 글쓴이.
import { supabase } from "./supabase";

export type CMsg = { id: number; post_id: string; sender_id: string; sender_nickname: string; body: string; created_at: string };
const COLS = "id,post_id,sender_id,sender_nickname,body,created_at";

export async function fetchChannel(postId: string): Promise<CMsg[]> {
  const { data, error } = await supabase.from("nanum_channel_messages").select(COLS).eq("post_id", postId).order("id", { ascending: false }).limit(300);
  if (error) throw error;
  return ((data ?? []) as CMsg[]).reverse();
}
export async function channelCount(postId: string): Promise<number> {
  const { data } = await supabase.from("nanum_channel_messages").select("sender_id").eq("post_id", postId).limit(500);
  return new Set((data ?? []).map((r: { sender_id: string }) => r.sender_id)).size;
}
export async function sendChannel(postId: string, uid: string, body: string): Promise<CMsg> {
  const { data, error } = await supabase.from("nanum_channel_messages").insert({ post_id: postId, sender_id: uid, sender_nickname: "-", body }).select(COLS).single();
  if (error) throw error;
  return data as CMsg;
}
export function subscribeChannel(postId: string, onMsg: (m: CMsg) => void) {
  const ch = supabase.channel(`channel-${postId}`)
    .on("postgres_changes", { event: "INSERT", schema: "public", table: "nanum_channel_messages", filter: `post_id=eq.${postId}` }, (p) => onMsg(p.new as CMsg))
    .subscribe();
  return () => { void supabase.removeChannel(ch); };
}
// 방장이 참여자를 나눔 상대로 선택 → 1:1 방 id
export async function chooseUser(postId: string, userId: string): Promise<string> {
  const { data, error } = await supabase.rpc("nanum_choose_user", { p_post: postId, p_user: userId });
  if (error) throw error;
  return data as string;
}
