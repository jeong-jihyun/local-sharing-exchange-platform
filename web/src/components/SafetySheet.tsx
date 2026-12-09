"use client";
// 신고·차단 시트: 글·메시지·이웃 어디서나 같은 모양으로 쓴다
import Link from "next/link";
import { useState } from "react";
import { Icon } from "./Icon";
import { Sheet } from "./ui";
import { REASONS, sendReport, type Reason, type ReportTarget } from "@/lib/safety";
import { useStore } from "@/lib/store";

export function SafetySheet({ target, user, onClose, title = "신고·차단", extra }: {
  target: ReportTarget; user?: { id: string; nickname: string } | null; onClose: () => void; title?: string; extra?: React.ReactNode;
}) {
  const { session, blocked, block, unblock } = useStore();
  const [mode, setMode] = useState<"menu" | "report" | "block" | "done">("menu");
  const [reason, setReason] = useState<Reason | null>(null);
  const [memo, setMemo] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const isBlocked = !!user && blocked.has(user.id);

  if (!session) return (
    <Sheet title={title} onClose={onClose}>
      <p style={{ margin: "0 0 12px" }}>신고·차단은 로그인한 뒤 할 수 있어요.</p>
      <Link href="/login" className="btn btn-primary btn-block">로그인</Link>
    </Sheet>
  );

  async function submit() {
    if (!reason) return;
    setBusy(true); setMsg("");
    try {
      const r = await sendReport(target, reason, memo);
      setMsg(r === "already" ? "이미 신고한 내용이에요. 운영자가 확인하고 있어요." : "신고했어요. 운영자가 확인한 뒤 처리해요. 처리 결과는 마이 › 차단·신고 내역에서 볼 수 있어요.");
      setMode("done");
    } catch { setMsg("신고하지 못했어요. 잠시 뒤 다시 해 주세요."); }
    setBusy(false);
  }
  async function toggleBlock() {
    if (!user) return;
    setBusy(true); setMsg("");
    try {
      if (isBlocked) { await unblock(user.id); setMsg(`${user.nickname}님 차단을 풀었어요.`); }
      else { await block(user.id); setMsg(`${user.nickname}님을 차단했어요. 이 이웃의 글과 메시지가 보이지 않고, 내 상품 방에도 글을 쓸 수 없어요.`); }
      setMode("done");
    } catch { setMsg("처리하지 못했어요. 다시 해 주세요."); }
    setBusy(false);
  }

  return (
    <Sheet title={title} onClose={onClose}>
      {mode === "menu" && (<>
        {extra}
        <button className="btn btn-secondary btn-block" onClick={() => setMode("report")}><Icon name="flag" size={18} />신고하기</button>
        {user && <button className={`btn btn-block ${isBlocked ? "btn-secondary" : "btn-danger"}`} style={{ marginTop: 8 }} onClick={() => setMode("block")}>
          <Icon name="shield" size={18} />{isBlocked ? `${user.nickname}님 차단 풀기` : `${user.nickname}님 차단하기`}</button>}
      </>)}
      {mode === "report" && (<>
        <p className="meta" style={{ margin: "0 0 8px" }}>어떤 문제인가요? 운영자가 직접 확인해요.</p>
        <div className="chips" style={{ flexWrap: "wrap" }} role="radiogroup" aria-label="신고 사유">
          {REASONS.map((r) => <button key={r} type="button" role="radio" aria-checked={reason === r} className={`chip${reason === r ? " on" : ""}`} onClick={() => setReason(r)}>{r}</button>)}
        </div>
        <textarea className="input" style={{ marginTop: 10, minHeight: 80, padding: 10, width: "100%" }} maxLength={200} value={memo}
          onChange={(e) => setMemo(e.target.value)} placeholder="자세한 내용 (선택, 200자)" aria-label="자세한 내용" />
        {msg && <p className="err" role="alert">{msg}</p>}
        <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
          <button className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setMode("menu")}>뒤로</button>
          <button className="btn btn-primary" style={{ flex: 2 }} disabled={!reason || busy} onClick={() => void submit()}>신고 보내기</button>
        </div>
      </>)}
      {mode === "block" && user && (<>
        <p style={{ margin: "0 0 12px" }}>{isBlocked ? `${user.nickname}님 차단을 풀까요? 다시 글과 메시지가 보여요.` : `${user.nickname}님을 차단할까요? 이 이웃의 글·메시지가 나에게 보이지 않고, 내 상품 방에 글을 쓸 수 없어요. 상대에게 알리지 않아요.`}</p>
        {msg && <p className="err" role="alert">{msg}</p>}
        <div style={{ display: "flex", gap: 8 }}>
          <button className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setMode("menu")}>취소</button>
          <button className={`btn ${isBlocked ? "btn-primary" : "btn-danger"}`} style={{ flex: 1 }} disabled={busy} onClick={() => void toggleBlock()}>{isBlocked ? "차단 풀기" : "차단"}</button>
        </div>
      </>)}
      {mode === "done" && (<>
        <p className="notice" style={{ margin: "0 0 12px" }}><Icon name="check" size={18} />{msg}</p>
        <button className="btn btn-primary btn-block" onClick={onClose}>확인</button>
      </>)}
    </Sheet>
  );
}
