import { NextResponse } from "next/server";
import webpush from "web-push";
import { createClient } from "@supabase/supabase-js";
import { vapidKeys } from "@/lib/server/vapid";

type Sub = { endpoint: string; keys: { p256dh: string; auth: string } };

// Supabase 트리거(nanum_push_on_message)가 비밀값과 함께 호출 → 받는 사람 기기로 알림 전송
export async function POST(req: Request) {
  const secret = process.env.PUSH_SECRET;
  if (!secret || req.headers.get("x-push-secret") !== secret) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const { subs, title, body, url } = (await req.json()) as { subs: Sub[]; title: string; body: string; url: string };
  const k = vapidKeys();
  webpush.setVapidDetails("mailto:noreply@chorok.local", k.publicKey, k.privateKey);
  const payload = JSON.stringify({ title, body, url });
  const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_KEY!);
  let sent = 0;
  await Promise.all((subs ?? []).slice(0, 10).map(async (s) => {
    try { await webpush.sendNotification(s, payload, { TTL: 3600 }); sent++; }
    catch (e) {
      const code = (e as { statusCode?: number }).statusCode;
      if (code === 404 || code === 410) await sb.rpc("nanum_drop_sub", { p_endpoint: s.endpoint, p_secret: secret });
    }
  }));
  return NextResponse.json({ sent });
}
