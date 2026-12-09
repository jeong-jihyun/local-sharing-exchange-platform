"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Logo } from "@/components/Art";
import { Icon } from "@/components/Icon";
import { dongOf } from "@/lib/data";
import { DongSelect } from "@/components/DongSelect";
import { TopBar } from "@/components/ui";
import { supabase, supabaseReady } from "@/lib/supabase";
import { useStore } from "@/lib/store";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const RESEND_SEC = 60;
const OTP_LEN = 6; // 이 Supabase 프로젝트의 인증번호 길이(대시보드 설정값)

function authError(msg: string) {
  if (/rate limit|too many|security purposes/i.test(msg)) return "요청이 너무 많아요. 1분쯤 뒤에 다시 시도해 주세요.";
  if (/expired|invalid|otp/i.test(msg)) return "인증번호가 맞지 않거나 시간이 지났어요. 다시 확인해 주세요.";
  if (/fetch|network/i.test(msg)) return "인터넷 연결을 확인해 주세요.";
  return "잠시 문제가 생겼어요. 다시 시도해 주세요.";
}

export default function Login() {
  const router = useRouter();
  const { session, profile, authReady, dongId, saveProfile, signOut } = useStore();
  const [step, setStep] = useState<"email" | "code">("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [left, setLeft] = useState(0);
  const codeRef = useRef<HTMLInputElement>(null);

  // 프로필 만들기 상태
  const [nick, setNick] = useState("");
  const [pickDong, setPickDong] = useState(dongOf(dongId));
  const [pickBy, setPickBy] = useState<"gps" | "manual">("manual");

  useEffect(() => { if (left <= 0) return; const t = setTimeout(() => setLeft(left - 1), 1000); return () => clearTimeout(t); }, [left]);
  const next = () => { const n = typeof window !== "undefined" ? new URLSearchParams(location.search).get("next") : null; return n && n.startsWith("/") && !n.startsWith("//") ? n : null; };
  useEffect(() => { if (authReady && session && profile) router.replace(next() ?? "/me"); }, [authReady, session, profile, router]);
  useEffect(() => { setPickDong(dongOf(dongId)); }, [dongId]);

  async function send() {
    setErr("");
    const e = email.trim().toLowerCase();
    if (!EMAIL_RE.test(e)) { setErr("이메일 주소를 다시 확인해 주세요"); return; }
    setBusy(true);
    const { error } = await supabase.auth.signInWithOtp({ email: e, options: { shouldCreateUser: true } });
    setBusy(false);
    if (error) { setErr(authError(error.message)); return; }
    setStep("code"); setLeft(RESEND_SEC); setCode("");
    setTimeout(() => codeRef.current?.focus(), 50);
  }

  async function verify(c = code) {
    setErr("");
    if (!/^\d{6,10}$/.test(c)) { setErr(`메일로 받은 숫자 ${OTP_LEN}자리를 입력해 주세요`); return; }
    setBusy(true);
    const { error } = await supabase.auth.verifyOtp({ email: email.trim().toLowerCase(), token: c, type: "email" });
    setBusy(false);
    if (error) setErr(authError(error.message));
  }

  async function finish() {
    setErr("");
    const n = nick.trim();
    if (n.length < 2 || n.length > 12) { setErr("닉네임은 2~12자로 써 주세요"); return; }
    setBusy(true);
    const e = await saveProfile({ nickname: n, dong: pickDong, setBy: pickBy });
    setBusy(false);
    if (e) setErr(e); else router.replace(next() ?? "/");
  }

  if (!supabaseReady) return <><TopBar title="로그인" /><p className="notice warn">로그인 서버 설정이 아직 없어요.</p></>;
  if (!authReady) return <><TopBar title="로그인" /><p className="meta">불러오는 중…</p></>;

  // 로그인은 했고 프로필이 없으면: 닉네임 + 동네
  if (session && !profile) {
    return (
      <div className="auth-wrap">
        <TopBar title="이웃 프로필 만들기" back={false} />
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
          <p className="meta" style={{ margin: 0 }}>{session.user.email} 로 로그인했어요</p>
          <button type="button" className="link-more" onClick={async () => { await signOut(); setStep("email"); setCode(""); setErr(""); }}>다른 이메일로 로그인</button>
        </div>
        <label className="field">
          <span className="label">닉네임</span>
          <input className="input" value={nick} onChange={(e) => setNick(e.target.value)} maxLength={12} placeholder="예) 초록이웃" autoComplete="nickname" aria-invalid={!!err} />
          <span className="hint">이웃에게 보이는 이름이에요 (2~12자). 실명·연락처는 쓰지 마세요.</span>
        </label>
        <div className="field">
          <span className="label">내 동네</span>
          <p className="notice" style={{ marginBottom: 10 }}><Icon name="pin" size={18} /> 고른 동네: <b>{pickDong.gu} {pickDong.name}</b></p>
          <DongSelect value={pickDong.id} onPick={(d, by) => { setPickDong(d); setPickBy(by); }} />
        </div>
        {err && <p className="err" role="alert" style={{ marginTop: 12 }}>{err}</p>}
        <div className="sticky-submit"><button className="btn btn-primary btn-block" onClick={finish} disabled={busy}>{busy ? "저장 중…" : "시작하기"}</button></div>
      </div>
    );
  }

  return (
    <div className="auth-wrap">
      <TopBar title="로그인" />
      <div className="auth-hero">
        <Logo size={56} />
        <h1 className="t-display">우리 동네 나눔,<br />초록이웃</h1>
        <p className="meta">비밀번호 없이 이메일 인증번호로 시작해요</p>
      </div>
      {step === "email" ? (
        <form noValidate onSubmit={(e) => { e.preventDefault(); send(); }}>
          <label className="field">
            <span className="label">이메일</span>
            <input className="input" type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@example.com" aria-invalid={!!err} />
          </label>
          {err && <p className="err" role="alert" style={{ marginTop: 8 }}>{err}</p>}
          <button className="btn btn-primary btn-block" style={{ marginTop: 16 }} disabled={busy}>{busy ? "보내는 중…" : "인증번호 받기"}</button>
        </form>
      ) : (
        <form onSubmit={(e) => { e.preventDefault(); verify(); }}>
          <p className="notice" style={{ marginTop: 8 }}><b>{email}</b> 로 인증번호를 보냈어요. 메일이 안 보이면 스팸함도 확인해 주세요.</p>
          <label className="field">
            <span className="label">인증번호</span>
            <input ref={codeRef} className="input code-input" inputMode="numeric" autoComplete="one-time-code" value={code}
              onChange={(e) => { const v = e.target.value.replace(/\D/g, "").slice(0, 10); setCode(v); if (v.length === OTP_LEN && !busy) verify(v); }} placeholder={`숫자 ${OTP_LEN}자리`} aria-invalid={!!err} />
          </label>
          {err && <p className="err" role="alert" style={{ marginTop: 8 }}>{err}</p>}
          <button className="btn btn-primary btn-block" style={{ marginTop: 16 }} disabled={busy}>{busy ? "확인 중…" : "확인"}</button>
          <div style={{ display: "flex", justifyContent: "space-between", marginTop: 8 }}>
            <button type="button" className="link-more" onClick={() => { setStep("email"); setErr(""); }}>이메일 바꾸기</button>
            <button type="button" className="link-more" onClick={send} disabled={left > 0 || busy}>{left > 0 ? `다시 보내기 (${left}초)` : "인증번호 다시 보내기"}</button>
          </div>
        </form>
      )}
      <p className="meta" style={{ marginTop: 24, justifyContent: "center" }}>로그인 없이도 글을 둘러볼 수 있어요</p>
    </div>
  );
}
