"use client";
// 글 상세 아래 버튼: 상품 방에 들어가 문의
import Link from "next/link";
import { Icon } from "./Icon";
import type { Post } from "@/lib/data";
import { useStore } from "@/lib/store";

export function InquiryBox({ post, onDemo }: { post: Post; onDemo: () => void }) {
  const { session } = useStore();
  const uid = session?.user.id;
  const chosenMe = !!uid && post.chosenUserId === uid;

  if (!post.server) return <button className="btn btn-primary" onClick={onDemo}><Icon name="chat" size={18} />방에 들어가 문의하기</button>;
  if (chosenMe) return <Link className="btn btn-primary" href={`/posts/${post.id}/channel`}><Icon name="check" size={18} />선택됐어요 · 방에서 약속 정하기</Link>;
  if (post.status === "done" || post.status === "expired") return <span className="req-state">마감된 글</span>;
  return <Link className="btn btn-primary" href={`/posts/${post.id}/channel`}><Icon name="chat" size={18} />방에 들어가 문의하기</Link>;
}
