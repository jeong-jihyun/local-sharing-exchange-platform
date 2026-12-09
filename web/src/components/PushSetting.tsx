"use client";
// 마이 > 설정: 새 메시지 알림 켜기·끄기
import { useEffect, useState } from "react";
import { Icon } from "./Icon";
import { disablePush, enablePush, pushState, type PushState } from "@/lib/push";
import { useStore } from "@/lib/store";

const NOTE: Record<PushState, string> = {
  on: "켜짐 · 내 상품 방 문의와 비밀 답장이 오면 알려 드려요",
  off: "꺼짐",
  denied: "브라우저에서 막혀 있어요 · 사이트 설정 → 알림 → 허용",
  "ios-needs-install": "아이폰은 사파리 공유 → '홈 화면에 추가' 후 그 앱에서 켜요",
  unsupported: "이 브라우저는 지원하지 않아요 · 크롬에서 열어 주세요",
};

export function PushSetting() {
  const { session } = useStore();
  const [st, setSt] = useState<PushState | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  useEffect(() => { pushState().then(setSt).catch(() => setSt("unsupported")); }, []);
  const can = st === "on" || st === "off";
  return (
    <div className="menu-row" style={{ alignItems: "center", minHeight: 64 }}>
      <Icon name="bell" />
      <span className="grow" style={{ minWidth: 0 }}>
        새 메시지 알림
        <span className="meta" style={{ display: "block" }}>{!session ? "로그인하면 켤 수 있어요" : st ? NOTE[st] : "확인 중…"}</span>
        {err && <span className="err" style={{ display: "block" }}>{err}</span>}
      </span>
      <button className={`switch${st === "on" ? " on" : ""}`} role="switch" aria-checked={st === "on"} aria-label="새 메시지 알림"
        disabled={!session || !can || busy} onClick={async () => {
          if (!session) return;
          setBusy(true); setErr("");
          try { if (st === "on") { await disablePush(); setSt("off"); } else setSt(await enablePush(session.user.id)); }
          catch { setErr("바꾸지 못했어요. 다시 눌러 주세요."); }
          setBusy(false);
        }}><span /></button>
    </div>
  );
}
