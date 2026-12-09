// 7단계: 신고·차단·운영 검수 (서버 규칙은 Supabase 트리거·RLS가 지킨다)
import { supabase } from "./supabase";
import { rowToPost } from "./posts";
import type { Post } from "./data";

export const REASONS = ["금지 품목", "사기 의심", "욕설·비방", "광고·도배", "개인정보 노출", "기타"] as const;
export type Reason = (typeof REASONS)[number];
export type ReportTarget =
  | { type: "post"; postId: string }
  | { type: "message"; messageId: number }
  | { type: "user"; userId: string };

export type Report = {
  id: number; target_type: "post" | "message" | "user"; post_id: string | null; message_id: number | null;
  target_user_id: string | null; target_nickname: string | null; reason: Reason; memo: string | null;
  snapshot: string | null; status: "open" | "hidden" | "dismissed"; created_at: string; handled_at: string | null;
};
export type Block = { blocked_id: string; blocked_nickname: string | null; created_at: string };

const RCOLS = "id,target_type,post_id,message_id,target_user_id,target_nickname,reason,memo,snapshot,status,created_at,handled_at";

/** 신고하기. 이미 신고한 대상이면 "already"를 돌려준다. */
export async function sendReport(t: ReportTarget, reason: Reason, memo: string): Promise<"ok" | "already"> {
  const row = {
    target_type: t.type,
    post_id: t.type === "post" ? t.postId : null,
    message_id: t.type === "message" ? t.messageId : null,
    target_user_id: t.type === "user" ? t.userId : null,
    reason, memo: memo.trim() || null,
  };
  const { error } = await supabase.from("nanum_reports").insert(row);
  if (error) { if (error.code === "23505") return "already"; throw error; }
  return "ok";
}
export async function myReports(): Promise<Report[]> {
  const { data, error } = await supabase.from("nanum_reports").select(RCOLS).order("id", { ascending: false }).limit(100);
  if (error) throw error;
  return (data ?? []) as Report[];
}

export async function fetchBlocks(): Promise<Block[]> {
  const { data, error } = await supabase.from("nanum_blocks").select("blocked_id,blocked_nickname,created_at").order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as Block[];
}
export async function addBlock(userId: string) {
  const { error } = await supabase.from("nanum_blocks").insert({ blocked_id: userId });
  if (error && error.code !== "23505") throw error;
}
export async function removeBlock(userId: string) {
  const { error } = await supabase.from("nanum_blocks").delete().eq("blocked_id", userId);
  if (error) throw error;
}

// 관리자
export async function amIAdmin(): Promise<boolean> {
  const { data } = await supabase.rpc("nanum_is_admin");
  return data === true;
}
export async function adminReports(status: "open" | "done"): Promise<Report[]> {
  let q = supabase.from("nanum_reports").select(RCOLS).order("id", { ascending: false }).limit(200);
  q = status === "open" ? q.eq("status", "open") : q.neq("status", "open");
  const { data, error } = await q;
  if (error) throw error;
  return (data ?? []) as Report[];
}
export async function adminReviewPosts(): Promise<Post[]> {
  const { data, error } = await supabase.from("nanum_posts").select("*").in("status", ["review", "hidden"]).order("created_at", { ascending: false }).limit(100);
  if (error) throw error;
  return (data ?? []).map((r) => rowToPost(r as Parameters<typeof rowToPost>[0], undefined));
}
export async function adminAct(kind: "post" | "message" | "report", id: string | number, action: "hide" | "approve" | "unhide" | "dismiss") {
  const { error } = await supabase.rpc("nanum_admin_act", { p_kind: kind, p_id: String(id), p_action: action });
  if (error) throw error;
}
