"use client";
// 글 상세 아래 버튼: 상품 채널 입장(공개 단체 채널) · 선택된 경우 1:1 대화
import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon } from "./Icon";
import type { Post } from "@/lib/data";
import { fetchChats, type Chat } from "@/lib/chat";
import { useStore } from "@/lib/store";

export function InquiryBox({ post, onDemo }: { post: Post; onDemo: () => void }) {
  const { session } = useStore();
  const [mine, setMine] = useState<Chat | null>(null);
  const uid = session?.user.id;

  useEffect(() => {
    if (!uid || !post.server) return;
    fetchChats().then((c) => setMine(c.find((x) => x.post_id === post.id && x.requester_id === uid) ?? null)).catch(() => {});
  }, [uid, post.id, post.server]);

  if (!post.server) return <button className="btn btn-primary" onClick={onDemo}><Icon name="chat" size={18} />채널 입장해서 문의하기</button>;
  if (mine?.chosen) return <Link className="btn btn-primary" href={`/chat/${mine.id}`}><Icon name="chat" size={18} />선택됐어요 · 1:1 대화</Link>;
  if (post.status === "done" || post.status === "expired") return <span className="req-state">마감된 글</span>;
  return <Link className="btn btn-primary" href={`/posts/${post.id}/channel`}><Icon name="chat" size={18} />채널 입장해서 문의하기</Link>;
}
