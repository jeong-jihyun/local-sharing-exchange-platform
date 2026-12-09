// 1단계 샘플 데이터. 좌표는 모두 공개용(동 중심, 소수 둘째 자리)만 담는다.
export type Kind = "share" | "exchange" | "want";
export type Status = "open" | "reserved" | "done" | "review" | "expired" | "hidden";

export const KIND_LABEL: Record<Kind, string> = { share: "무료나눔", exchange: "교환", want: "구해요" };
export const STATUS_LABEL: Record<Status, string> = {
  open: "진행중", reserved: "예약중", done: "나눔완료", review: "검수중", expired: "만료", hidden: "운영자 숨김",
};

export const CATEGORIES = [
  { id: "furniture", name: "가구", icon: "sofa" },
  { id: "kids", name: "유아·아동", icon: "baby" },
  { id: "clothes", name: "의류", icon: "shirt" },
  { id: "books", name: "도서", icon: "book" },
  { id: "plants", name: "식물", icon: "leaf" },
  { id: "kitchen", name: "생활·주방", icon: "cup" },
  { id: "digital", name: "디지털", icon: "monitor" },
  { id: "sports", name: "스포츠", icon: "ball" },
  { id: "etc", name: "기타", icon: "box" },
] as const;
export type CategoryId = (typeof CATEGORIES)[number]["id"];
export const categoryOf = (id: string) => CATEGORIES.find((c) => c.id === id) ?? CATEGORIES[8];

export type Dong = { id: string; name: string; gu: string; lat: number; lon: number };
export const DONGS: Dong[] = [
  { id: "yeoksam", name: "역삼동", gu: "서울 강남구", lat: 37.5, lon: 127.04 },
  { id: "nonhyeon", name: "논현동", gu: "서울 강남구", lat: 37.51, lon: 127.03 },
  { id: "samsung", name: "삼성동", gu: "서울 강남구", lat: 37.51, lon: 127.06 },
  { id: "daechi", name: "대치동", gu: "서울 강남구", lat: 37.5, lon: 127.06 },
  { id: "jeongja", name: "정자동", gu: "성남 분당구", lat: 37.37, lon: 127.11 },
  { id: "sunae", name: "수내동", gu: "성남 분당구", lat: 37.38, lon: 127.12 },
  { id: "seohyeon", name: "서현동", gu: "성남 분당구", lat: 37.38, lon: 127.14 },
  { id: "baekhyeon", name: "백현동", gu: "성남 분당구", lat: 37.39, lon: 127.11 },
];
// 전국 행정동에서 고른 동네도 이름·좌표를 알 수 있게 등록해 둔다
const EXTRA = new Map<string, Dong>();
export function registerDong(d: Dong) { if (!DONGS.some((x) => x.id === d.id)) EXTRA.set(d.id, d); }
export const dongOf = (id: string) => DONGS.find((d) => d.id === id) ?? EXTRA.get(id) ?? DONGS[0];

export type Post = {
  id: string;
  kind: Kind;
  title: string;
  desc: string;
  category: CategoryId;
  dongId: string;
  posted: string; // YYYY-MM-DD
  status: Status;
  exchangeWant?: string;
  author: string;
  likes: number;
  views: number;
  requests: number;
  photos?: string[]; // data URL (기기 저장 글만)
  samples?: string[]; // public/samples 사진 (없으면 아이콘)
  mine?: boolean;
  review?: string[];
  dong?: Dong; // 올릴 때의 동네(이름·중심 좌표)
  demoKm?: number; // 샘플 글: 내 동네에서의 보기용 거리
  server?: boolean; // 서버에 저장된 글
  photoPaths?: string[]; // 서버 사진 경로(삭제용)
  ownerId?: string; // 서버 글 작성자 id(방장 표시)
  chosenUserId?: string; chosenNickname?: string; // 방장이 고른 나눔 상대
  bumpedAt?: string; // 끌어올린 시각
};

export const postDong = (p: Post) => p.dong ?? dongOf(p.dongId);

export function todaySeoul(d = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(d);
}
export function daysAgo(n: number) {
  const t = new Date(Date.now() - n * 86400000);
  return todaySeoul(t);
}

// public/samples 에 실제로 있는 사진만 등록 (없는 파일 요청 방지). 사진 받으면 숫자만 늘리면 됨.
const SAMPLE_COUNT: Record<string, number> = { s1: 4, s2: 2, s3: 4, s5: 2, s8: 2 };
function samplePhotos(id: string) {
  const n = SAMPLE_COUNT[id] ?? 0;
  return n ? Array.from({ length: n }, (_, i) => `/samples/${id}${i ? `-${i + 1}` : ""}.jpg`) : undefined;
}

export const SAMPLE_AUTHORS = ["초록이웃", "온기님", "햇살맘", "책벌레", "자전거씨", "모닝커피"];

const S = (
  id: string, kind: Kind, title: string, category: CategoryId, dongId: string, ago: number,
  desc: string, extra: Partial<Post> = {},
): Post => ({
  id, kind, title, category, dongId, desc, posted: daysAgo(ago), status: "open",
  author: SAMPLE_AUTHORS[Number(id.slice(1)) % SAMPLE_AUTHORS.length],
  likes: (id.charCodeAt(1) * 7) % 23, views: (id.charCodeAt(1) * 13) % 90 + 10, requests: (id.charCodeAt(1) * 3) % 5,
  samples: samplePhotos(id),
  ...extra,
});

// 샘플 글은 어느 동네를 고르든 내 동네 주변 글로 보이게 한다(보기용 거리)
export const SAMPLE_KM: Record<string, number> = { s1: 0.3, s2: 1.4, s3: 0.6, s4: 1.8, s5: 0.9, s6: 2.1, s7: 1.2, s8: 1.5, s9: 1.9, s10: 3.2, s11: 0.8, s12: 2.6, s13: 4.1, s14: 1.0 };

export const SAMPLE_POSTS: Post[] = [
  S("s1", "share", "몬스테라 화분 나눔", "plants", "yeoksam", 0, "건강한 몬스테라 화분이에요. 새 주인에게 가면 좋겠어요 :)"),
  S("s2", "exchange", "원목 책장 교환 원해요", "furniture", "nonhyeon", 1, "5단 원목 책장입니다. 작은 수납장과 바꾸고 싶어요.", { exchangeWant: "작은 수납장" }),
  S("s3", "share", "어린이 자전거 나눔", "kids", "yeoksam", 2, "16인치, 보조바퀴 포함. 아이가 커서 나눠요."),
  S("s4", "want", "아기 침대 구해요", "kids", "daechi", 1, "깨끗한 아기 침대면 좋겠습니다."),
  S("s5", "share", "아기 침대 나눔", "kids", "yeoksam", 3, "거의 새것이에요. 분해되어 있어요.", { status: "reserved" }),
  S("s6", "share", "스탠드 조명 나눔", "kitchen", "samsung", 4, "LED 스탠드, 밝기 3단계."),
  S("s7", "want", "책상 의자 찾아요", "furniture", "nonhyeon", 2, "공부용 의자 필요해요."),
  S("s8", "share", "책상 의자 나눔", "furniture", "nonhyeon", 5, "바퀴 달린 의자, 조금 사용감 있어요."),
  S("s9", "share", "그림책 20권 나눔", "books", "daechi", 6, "유아 그림책 묶음입니다."),
  S("s10", "exchange", "겨울 코트 교환", "clothes", "jeongja", 1, "여성 66 사이즈 코트, 남성 패딩과 교환 원해요.", { exchangeWant: "남성 패딩" }),
  S("s11", "share", "전기포트 나눔", "kitchen", "sunae", 3, "1.7L, 잘 작동합니다."),
  S("s12", "want", "요가 매트 구해요", "sports", "seohyeon", 0, "두꺼운 매트면 좋아요."),
  S("s13", "share", "모니터 받침대 나눔", "digital", "jeongja", 8, "원목 받침대."),
  S("s14", "share", "유모차 나눔", "kids", "samsung", 16, "기간이 지난 글 예시입니다."),
];
