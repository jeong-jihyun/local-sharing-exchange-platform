"use client";
// 새 메시지 알림 켜기 카드
import { useEffect, useState } from "react";
import { Icon } from "./Icon";
import { enablePush, pushState, type PushState } from "@/lib/push";
import { useStore } from "@/lib/store";

export function PushToggle() {
  const { session } = useStore();
  const [st, setSt] = useState<PushState | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  useEffect(() => { pushState().then(setSt).catch(() => setSt("unsupported")); }, []);
  if (!session || st === null || st === "on") return null;
  return (
    <div className="notice" style={{ marginBottom: 12, alignItems: "center", flexWrap: "wrap" }}>
      <Icon name="bell" size={18} />
      <span style={{ flex: 1, minWidth: 180 }}>
        {st === "off" && "새 메시지가 오면 폰으로 알려 드릴까요?"}
        {st === "denied" && "알림이 막혀 있어요. 브라우저 설정 → 사이트 설정 → 알림에서 허용해 주세요."}
        {st === "ios-needs-install" && "아이폰은 사파리 공유 버튼 → '홈 화면에 추가'로 앱을 설치한 뒤 그 앱에서 알림을 켤 수 있어요."}
        {st === "unsupported" && "이 브라우저는 알림을 지원하지 않아요. 크롬에서 열어 주세요."}
        {err && <span className="err" style={{ display: "block" }}>{err}</span>}
      </span>
      {st === "off" && <button className="btn btn-primary btn-sm" disabled={busy} onClick={async () => {
        setBusy(true); setErr("");
        try { setSt(await enablePush(session.user.id)); } catch { setErr("알림을 켜지 못했어요. 다시 눌러 주세요."); }
        setBusy(false);
      }}>{busy ? "켜는 중…" : "알림 켜기"}</button>}
    </div>
  );
}
