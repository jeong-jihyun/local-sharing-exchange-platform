import { NextResponse } from "next/server";
import { vapidKeys } from "@/lib/server/vapid";

// 브라우저가 푸시를 구독할 때 쓰는 공개 키
export async function GET() {
  try { return NextResponse.json({ publicKey: vapidKeys().publicKey }, { headers: { "Cache-Control": "public, max-age=3600" } }); }
  catch { return NextResponse.json({ error: "push not configured" }, { status: 503 }); }
}
