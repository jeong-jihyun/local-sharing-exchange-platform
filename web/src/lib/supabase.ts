import { createClient } from "@supabase/supabase-js";

// 공개용(publishable) 키만 사용. 테이블은 RLS로 보호.
const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const key = process.env.NEXT_PUBLIC_SUPABASE_KEY ?? "";
export const supabaseReady = Boolean(url && key);
export const supabase = createClient(url || "http://localhost", key || "missing", {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: "nanum.auth" },
});
