"use client";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import { TopBar } from "@/components/ui";
import { CATEGORIES, dongOf, type CategoryId, type Kind } from "@/lib/data";
import { check } from "@/lib/engine";
import { useStore } from "@/lib/store";

const MAX_PHOTOS = 5;

// 사진을 줄여서 저장(EXIF 위치정보도 캔버스로 다시 그리며 사라짐)
function shrink(file: File): Promise<string> {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => {
      const s = Math.min(1, 900 / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
      c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(img.src);
      res(c.toDataURL("image/jpeg", 0.78));
    };
    img.onerror = rej;
    img.src = URL.createObjectURL(file);
  });
}

export default function NewPost() {
  const { dongId, addPost } = useStore();
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [kind, setKind] = useState<Kind>("share");
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<CategoryId | "">("");
  const [desc, setDesc] = useState("");
  const [exchangeWant, setExchangeWant] = useState("");
  const [photos, setPhotos] = useState<string[]>([]);
  const [tried, setTried] = useState(false);
  const [photoErr, setPhotoErr] = useState("");

  const warn = useMemo(() => check({ title, desc, dong: dongOf(dongId).name }), [title, desc, dongId]);
  const errs = {
    title: !title.trim() ? "제목을 입력해 주세요" : title.length > 80 ? "제목은 80자 이내로 써 주세요" : "",
    category: !category ? "카테고리를 골라 주세요" : "",
    exchangeWant: kind === "exchange" && !exchangeWant.trim() ? "원하는 교환품을 적어 주세요" : "",
    desc: desc.length > 1000 ? "설명은 1,000자 이내로 써 주세요" : "",
  };
  const firstErr = Object.entries(errs).find(([, v]) => v)?.[0];

  async function onFiles(files: FileList | null) {
    if (!files) return;
    setPhotoErr("");
    const room = MAX_PHOTOS - photos.length;
    const list = [...files].filter((f) => f.type.startsWith("image/")).slice(0, room);
    if (files.length > room) setPhotoErr(`사진은 최대 ${MAX_PHOTOS}장까지예요`);
    try {
      const urls = await Promise.all(list.map(shrink));
      setPhotos((p) => [...p, ...urls]);
    } catch { setPhotoErr("사진을 읽지 못했어요. 다른 사진을 골라 주세요"); }
  }

  function submit() {
    setTried(true);
    if (firstErr) { document.getElementById(`f-${firstErr}`)?.focus(); return; }
    const p = addPost({ kind, title: title.trim(), desc: desc.trim(), category: category as CategoryId, dongId, photos, exchangeWant: kind === "exchange" ? exchangeWant.trim() : undefined });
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
        <span className="label">사진 <span className="hint">({photos.length}/{MAX_PHOTOS})</span></span>
        <div className="photos">
          {photos.length < MAX_PHOTOS && (
            <button className="photo-add" onClick={() => fileRef.current?.click()}><Icon name="camera" />사진 추가</button>
          )}
          {photos.map((src, i) => (
            <div className="photo" key={i}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt={`첨부 사진 ${i + 1}`} />
              <button onClick={() => setPhotos((p) => p.filter((_, j) => j !== i))} aria-label={`사진 ${i + 1} 삭제`}><Icon name="close" size={14} /></button>
            </div>
          ))}
        </div>
        <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => { onFiles(e.target.files); e.target.value = ""; }} />
        {photoErr && <span className="err">{photoErr}</span>}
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
        <button className="btn btn-primary btn-block" onClick={submit}>{warn.length ? "검수 요청하고 올리기" : "게시글 올리기"}</button>
      </div>
    </>
  );
}
