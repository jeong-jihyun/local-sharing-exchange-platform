// 채팅: 선택된 신청자 ↔ 글쓴이. Supabase Realtime으로 새 메시지를 바로 받는다.
import { supabase } from "./supabase";

export type Chat = {
  id: string; post_id: string; owner_id: string; requester_id: string; post_title: string;
  owner_nickname: string; requester_nickname: string; last_message: string; last_at: string;
  owner_read_at: string; requester_read_at: string; chosen: boolean;
};
export type Msg = { id: number; chat_id: string; sender_id: string; body: string; created_at: string };

const CCOLS = "id,post_id,owner_id,requester_id,post_title,owner_nickname,requester_nickname,last_message,last_at,owner_read_at,requester_read_at,chosen";

export async function fetchChats(): Promise<Chat[]> {
  const { data, error } = await supabase.from("nanum_chats").select(CCOLS).order("last_at", { ascending: false }).limit(100);
  if (error) throw error;
  return (data ?? []) as Chat[];
}
export async function fetchChat(id: string): Promise<Chat | null> {
  const { data, error } = await supabase.from("nanum_chats").select(CCOLS).eq("id", id).maybeSingle();
  if (error) throw error;
  return data as Chat | null;
}
export async function fetchMessages(chatId: string): Promise<Msg[]> {
  const { data, error } = await supabase.from("nanum_messages").select("id,chat_id,sender_id,body,created_at").eq("chat_id", chatId).order("id", { ascending: false }).limit(200);
  if (error) throw error;
  return ((data ?? []) as Msg[]).reverse();
}
export async function sendMessage(chatId: string, uid: string, body: string): Promise<Msg> {
  const { data, error } = await supabase.from("nanum_messages").insert({ chat_id: chatId, sender_id: uid, body }).select("id,chat_id,sender_id,body,created_at").single();
  if (error) throw error;
  return data as Msg;
}
export async function markRead(chatId: string) { await supabase.rpc("nanum_mark_read", { c: chatId }); }

export function subscribeMessages(chatId: string, onMsg: (m: Msg) => void) {
  const ch = supabase.channel(`chat-${chatId}`)
    .on("postgres_changes", { event: "INSERT", schema: "public", table: "nanum_messages", filter: `chat_id=eq.${chatId}` }, (p) => onMsg(p.new as Msg))
    .subscribe();
  return () => { void supabase.removeChannel(ch); };
}

export const isUnread = (c: Chat, uid: string) =>
  new Date(c.last_at) > new Date(uid === c.owner_id ? c.owner_read_at : c.requester_read_at);
export const otherName = (c: Chat, uid: string) => (uid === c.owner_id ? c.requester_nickname : c.owner_nickname);

export function chatTime(iso: string) {
  const d = new Date(iso), now = new Date();
  const same = d.toDateString() === now.toDateString();
  return same ? d.toLocaleTimeString("ko-KR", { hour: "numeric", minute: "2-digit" }) : d.toLocaleDateString("ko-KR", { month: "numeric", day: "numeric" });
}

// 글 상세에서 '채팅으로 문의하기' → 방 만들기(이미 있으면 그 방)
export async function startChat(postId: string): Promise<string> {
  const { data, error } = await supabase.rpc("nanum_start_chat", { p_post: postId });
  if (error) throw error;
  return data as string;
}
// 글쓴이가 이 대화 상대를 나눔 상대로 선택(글은 예약중)
export async function chooseChat(chatId: string) {
  const { error } = await supabase.rpc("nanum_choose", { p_chat: chatId });
  if (error) throw error;
}
export const roleOf = (c: Chat, uid: string) => (uid === c.owner_id ? "give" : "take");
