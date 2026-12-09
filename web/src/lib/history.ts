// 8단계: 나의 나눔 기록 (나눔완료된 글 기준)
import { supabase } from "./supabase";

export type HistoryItem = { id: string; title: string; kind: string; other: string | null; at: string; role: "gave" | "got" };

export async function fetchHistory(uid: string): Promise<HistoryItem[]> {
  const cols = "id,title,kind,author_nickname,chosen_nickname,updated_at";
  const [gave, got] = await Promise.all([
    supabase.from("nanum_posts").select(cols).eq("owner_id", uid).eq("status", "done").order("updated_at", { ascending: false }).limit(100),
    supabase.from("nanum_posts").select(cols).eq("chosen_user_id", uid).eq("status", "done").order("updated_at", { ascending: false }).limit(100),
  ]);
  if (gave.error) throw gave.error;
  type R = { id: string; title: string; kind: string; author_nickname: string; chosen_nickname: string | null; updated_at: string };
  const a = ((gave.data ?? []) as R[]).map((r) => ({ id: r.id, title: r.title, kind: r.kind, other: r.chosen_nickname, at: r.updated_at, role: "gave" as const }));
  const b = ((got.data ?? []) as R[]).map((r) => ({ id: r.id, title: r.title, kind: r.kind, other: r.author_nickname, at: r.updated_at, role: "got" as const }));
  return [...a, ...b].sort((x, y) => y.at.localeCompare(x.at));
}

/** 글쓴이가 나눔완료한 횟수(공개 정보) */
export async function shareCount(ownerId: string): Promise<number> {
  const { count } = await supabase.from("nanum_posts").select("id", { count: "exact", head: true }).eq("owner_id", ownerId).eq("status", "done");
  return count ?? 0;
}
