import { Icon } from "@/components/Icon";
import { TopBar } from "@/components/ui";

const RULES: [string, string, string][] = [
  ["leaf", "무료 나눔·물물교환만", "초록이웃은 돈을 받거나 맡아 주는 거래 중개를 하지 않아요. 돈이 오가는 약속은 하지 마세요."],
  ["pin", "동네까지만 보여요", "글에는 행정동과 대략적인 거리만 보여요. 정확한 주소나 좌표는 공개하지 않아요."],
  ["shield", "연락처·약속은 비밀글로", "상품 방의 일반글은 방에 들어온 누구나 봐요. 전화번호·만날 곳은 🔒 비밀글로 방장과만 나눠요."],
  ["clock", "만날 땐 밝은 공공장소에서", "낮 시간, 사람 많은 곳에서 만나고, 처음 보는 이웃 집에는 들어가지 마세요."],
  ["flag", "이상하면 신고·차단", "글 상세의 깃발, 상품 방의 메시지를 누르면 신고·차단할 수 있어요. 운영자가 직접 확인해 처리해요."],
  ["box", "금지 품목", "의약품·주류·담배·무기·동물·상품권·현금 등은 올릴 수 없어요. 자동 단어 검사는 완전하지 않아서, 걸러지지 않은 글은 신고로 알려 주세요."],
  ["bell", "새 메시지 알림", "마이 › 새 메시지 알림을 켜면 내 상품 방 문의를 폰으로 받아요. 아이폰은 홈 화면에 추가한 뒤에만 켤 수 있어요."],
];

export default function Guide() {
  return (
    <>
      <TopBar title="이용 안내·안전 수칙" />
      <section className="card" style={{ padding: 0 }}>
        {RULES.map(([icon, t, d]) => (
          <div key={t} className="menu-row" style={{ alignItems: "flex-start" }}>
            <Icon name={icon as "leaf"} />
            <span className="grow"><b>{t}</b><span className="meta" style={{ display: "block", whiteSpace: "normal" }}>{d}</span></span>
          </div>
        ))}
      </section>
    </>
  );
}
