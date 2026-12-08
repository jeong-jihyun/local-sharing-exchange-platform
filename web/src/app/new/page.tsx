"use client";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { PhotoPicker } from "@/components/PhotoPicker";
import { applyWatermark, watermarkText } from "@/lib/watermark";
import { Icon } from "@/components/Icon";
import { TopBar } from "@/components/ui";
import { CATEGORIES, dongOf, type CategoryId, type Kind } from "@/lib/data";
import { check } from "@/lib/engine";
import { useStore } from "@/lib/store";

export default function NewPost() {
  const { dongId, addPost, profile } = useStore();
  const [saving, setSaving] = useState(false);
  const router = useRouter();
  const [kind, setKind] = useState<Kind>("share");
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<CategoryId | "">("");
  const [desc, setDesc] = useState("");
  const [exchangeWant, setExchangeWant] = useState("");
  const [photos, setPhotos] = useState<string[]>([]);
  const [tried, setTried] = useState(false);

  const warn = useMemo(() => check({ title, desc, dong: dongOf(dongId).name }), [title, desc, dongId]);
  const errs = {
    title: !title.trim() ? "제목을 입력해 주세요" : title.length > 80 ? "제목은 80자 이내로 써 주세요" : "",
    category: !category ? "카테고리를 골라 주세요" : "",
    exchangeWant: kind === "exchange" && !exchangeWant.trim() ? "원하는 교환품을 적어 주세요" : "",
    desc: desc.length > 1000 ? "설명은 1,000자 이내로 써 주세요" : "",
  };
  const firstErr = Object.entries(errs).find(([, v]) => v)?.[0];

  async function submit() {
    setTried(true);
    if (firstErr) { document.getElementById(`f-${firstErr}`)?.focus(); return; }
    setSaving(true);
    let marked = photos;
    try { marked = await Promise.all(photos.map((p) => applyWatermark(p, profile?.nickname))); } catch { /* 워터마크 실패 시 원본 */ }
    setSaving(false);
    const p = addPost({ kind, title: title.trim(), desc: desc.trim(), category: category as CategoryId, dongId, photos: marked, exchangeWant: kind === "exchange" ? exchangeWant.trim() : undefined });
    router.replace(`/posts/${p.id}`);
  }

  const E = (k: keyof typeof errs) => tried && errs[k] ? <span className="err" id={`e-${k}`}>{errs[k]}</span> : null;

  return (
    <>
      <TopBar title="우리 동네에 글쓰기" />
      <div className="seg" role="radiogroup" aria-label="글 종류">
        {([["share", "나눔", "leaf"], ["exchange", "교환", "swap"], ["want", "구해요", "search"]] as const).map(([k, n, ic]) => (
          <button key={k} role="radio" aria-checked={kind === k} className={kind === k ? "on" : ""} onClick={() => setKind(k)}><Icon name={ic} size={18} />{n}</button>
        ))}
      </div>

      <div className="field">
        <span className="label">사진</span>
        <PhotoPicker photos={photos} onChange={setPhotos} />
        {photos.length > 0 && <span className="hint">올릴 때 사진 오른쪽 아래에 「{watermarkText(profile?.nickname)}」 표시가 들어가요</span>}
      </div>

      <label className="field">
        <span className="label">제목</span>
        <input id="f-title" className="input" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={90}
          placeholder={kind === "want" ? "예) 아기 침대 구해요" : "예) 유아 장난감 나눠요"} aria-invalid={!!(tried && errs.title)} aria-describedby="e-title" />
        {E("title")}
      </label>

      <label className="field">
        <span className="label">카테고리</span>
        <select id="f-category" className="select" value={category} onChange={(e) => setCategory(e.target.value as CategoryId)} aria-invalid={!!(tried && errs.category)}>
          <option value="">선택해 주세요</option>
          {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        {E("category")}
      </label>

      {kind === "exchange" && (
        <label className="field">
          <span className="label">원하는 교환품</span>
          <input id="f-exchangeWant" className="input" value={exchangeWant} onChange={(e) => setExchangeWant(e.target.value)} placeholder="예) 작은 수납장" aria-invalid={!!(tried && errs.exchangeWant)} />
          {E("exchangeWant")}
        </label>
      )}

      <label className="field">
        <span className="label">설명</span>
        <textarea id="f-desc" className="textarea" value={desc} onChange={(e) => setDesc(e.target.value)} maxLength={1100}
          placeholder="상태, 크기, 나눔 가능한 시간대를 적어 주세요. 전화번호·주소는 적지 마세요." />
        <span className="hint" style={{ textAlign: "right" }}>{desc.length}/1,000</span>
        {E("desc")}
      </label>

      <div className="field">
        <span className="label">위치 공개 범위</span>
        <p className="notice"><Icon name="pin" size={18} /> {dongOf(dongId).gu} <b>{dongOf(dongId).name}</b>까지만 보여요. 정확한 주소·좌표는 공개하지 않아요.</p>
      </div>

      {warn.length > 0 && (
        <p className="notice warn" style={{ marginTop: 16 }} role="alert">
          <Icon name="shield" size={18} />
          <span>{warn.join(", ")} — 올리면 운영자 검수 후 공개돼요. 단어 검사라 잘못 걸렸을 수도 있어요.</span>
        </p>
      )}

      <div className="sticky-submit">
        <button className="btn btn-primary btn-block" onClick={submit} disabled={saving}>{saving ? "사진 정리 중…" : warn.length ? "검수 요청하고 올리기" : "게시글 올리기"}</button>
      </div>
    </>
  );
}
