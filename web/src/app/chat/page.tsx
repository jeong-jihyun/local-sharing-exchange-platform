import { Empty, TopBar } from "@/components/ui";
import Link from "next/link";

export default function Chat() {
  return (
    <>
      <TopBar title="채팅" back={false} />
      <Empty icon="chat" title="아직 대화가 없어요"
        desc="나눔 글에서 '받고 싶어요'를 신청하면 이곳에서 이웃과 이야기할 수 있어요. (실시간 채팅은 6단계에서 열립니다)"
        action={<Link href="/explore" className="btn btn-secondary btn-sm">나눔 글 둘러보기</Link>} />
    </>
  );
}
