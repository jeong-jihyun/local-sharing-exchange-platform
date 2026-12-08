// 직접 그린 SVG: 일러스트 아바타, 빈 화면 일러스트, 로고
const AV = [
  { bg: "#E7F3EE", skin: "#F6D2B8", hair: "#3B2A20", style: 0 },
  { bg: "#FDECEF", skin: "#F1C6A8", hair: "#6B3E26", style: 1 },
  { bg: "#E9EEF8", skin: "#E8B996", hair: "#1F1F1F", style: 2 },
  { bg: "#F6EFD9", skin: "#F6D2B8", hair: "#9A5B2E", style: 1 },
  { bg: "#EEF6DD", skin: "#D9A57F", hair: "#2B2B2B", style: 0 },
  { bg: "#F1ECE6", skin: "#F3CFB3", hair: "#5A3A2A", style: 2 },
];

export function Avatar({ name, size = 44 }: { name: string; size?: number }) {
  const a = AV[[...name].reduce((s, c) => s + c.charCodeAt(0), 0) % AV.length];
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" role="img" aria-label={`${name} 프로필`} style={{ borderRadius: "50%", flex: "none" }}>
      <rect width="48" height="48" fill={a.bg} />
      <path d="M10 48c1-9 7-14 14-14s13 5 14 14z" fill="#236B58" opacity=".85" />
      <circle cx="24" cy="23" r="10" fill={a.skin} />
      {a.style === 0 && <path d="M14 22c0-7 4.5-10.5 10-10.5S34 15 34 22c-2-3-5-5-10-5s-8 2-10 5z" fill={a.hair} />}
      {a.style === 1 && <path d="M13 26c-1-9 3.5-14.5 11-14.5S36 17 35 26l-2-1c0-5-3-8.5-9-8.5S15 20 15 25z" fill={a.hair} />}
      {a.style === 2 && <><circle cx="24" cy="12" r="4.5" fill={a.hair} /><path d="M14 22c0-6 4.5-9 10-9s10 3 10 9c-3-2.5-6-3.5-10-3.5S17 19.5 14 22z" fill={a.hair} /></>}
      <circle cx="20.5" cy="24" r="1.1" fill="#2A2A2A" /><circle cx="27.5" cy="24" r="1.1" fill="#2A2A2A" />
      <path d="M21.5 28c1.5 1.3 3.5 1.3 5 0" stroke="#B5664A" strokeWidth="1.3" fill="none" strokeLinecap="round" />
    </svg>
  );
}

export function Logo({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden>
      <rect width="64" height="64" rx="16" fill="#236B58" />
      <path d="M18 44c0-15 9-24 28-25 0 18-9 27-25 27" fill="#D9F27A" />
      <path d="M18 46 36 28" stroke="#17483D" strokeWidth="3.5" strokeLinecap="round" />
    </svg>
  );
}

// 빈 화면용 단순 도형 일러스트 (동네·순환 느낌)
export function Illust({ name }: { name: "town" | "chat" | "heart" | "search" | "swap" }) {
  return (
    <svg width="168" height="112" viewBox="0 0 168 112" aria-hidden>
      <ellipse cx="84" cy="100" rx="72" ry="8" fill="#E7F3EE" />
      {name === "town" && <>
        <rect x="30" y="50" width="34" height="46" rx="4" fill="#E7F3EE" stroke="#236B58" strokeWidth="2" />
        <path d="M26 52 47 34l21 18" fill="none" stroke="#236B58" strokeWidth="2.5" strokeLinejoin="round" />
        <rect x="42" y="72" width="10" height="24" rx="2" fill="#236B58" />
        <rect x="88" y="40" width="44" height="56" rx="4" fill="#fff" stroke="#236B58" strokeWidth="2" />
        {[0, 1, 2].map((r) => [0, 1].map((c) => <rect key={`${r}${c}`} x={96 + c * 18} y={48 + r * 14} width="10" height="8" rx="2" fill="#D9F27A" />))}
        <circle cx="146" cy="70" r="12" fill="#236B58" opacity=".85" /><rect x="145" y="80" width="2.5" height="16" fill="#17483D" />
        <circle cx="18" cy="74" r="9" fill="#D9F27A" /><rect x="17" y="82" width="2.5" height="14" fill="#17483D" />
      </>}
      {name === "chat" && <>
        <rect x="28" y="26" width="70" height="44" rx="14" fill="#fff" stroke="#236B58" strokeWidth="2" />
        <path d="M44 70v14l14-14" fill="#fff" stroke="#236B58" strokeWidth="2" strokeLinejoin="round" />
        <rect x="74" y="46" width="66" height="40" rx="14" fill="#236B58" />
        <path d="M124 86v12l-12-12" fill="#236B58" />
        <circle cx="50" cy="48" r="4" fill="#236B58" /><circle cx="63" cy="48" r="4" fill="#236B58" /><circle cx="76" cy="48" r="4" fill="#236B58" />
        <rect x="88" y="60" width="38" height="5" rx="2.5" fill="#D9F27A" /><rect x="88" y="70" width="24" height="5" rx="2.5" fill="#D9F27A" opacity=".7" />
      </>}
      {name === "heart" && <>
        <rect x="46" y="46" width="76" height="50" rx="6" fill="#fff" stroke="#236B58" strokeWidth="2" />
        <path d="M46 58h76" stroke="#236B58" strokeWidth="2" />
        <path d="M84 40s-20-12-20-25a10 10 0 0 1 20-3 10 10 0 0 1 20 3c0 13-20 25-20 25z" fill="#D9F27A" stroke="#236B58" strokeWidth="2" />
        <rect x="74" y="66" width="20" height="6" rx="3" fill="#E7F3EE" />
      </>}
      {name === "search" && <>
        <circle cx="74" cy="52" r="28" fill="#fff" stroke="#236B58" strokeWidth="3" />
        <path d="m94 72 22 22" stroke="#236B58" strokeWidth="7" strokeLinecap="round" />
        <path d="M60 52c0-8 6-14 14-14" stroke="#D9F27A" strokeWidth="5" strokeLinecap="round" fill="none" />
        <circle cx="132" cy="30" r="5" fill="#D9F27A" /><circle cx="30" cy="40" r="4" fill="#236B58" opacity=".4" />
      </>}
      {name === "swap" && <>
        <circle cx="50" cy="54" r="24" fill="#fff" stroke="#236B58" strokeWidth="2" />
        <circle cx="118" cy="54" r="24" fill="#E7F3EE" stroke="#236B58" strokeWidth="2" />
        <path d="M70 40c8-8 20-8 28 0m-4-6 4 6-7 1M98 68c-8 8-20 8-28 0m4 6-4-6 7-1" stroke="#236B58" strokeWidth="2.5" fill="none" strokeLinecap="round" />
        <path d="M42 50h16M50 42v16" stroke="#236B58" strokeWidth="3" strokeLinecap="round" />
        <rect x="108" y="46" width="20" height="16" rx="3" fill="#D9F27A" />
      </>}
    </svg>
  );
}
