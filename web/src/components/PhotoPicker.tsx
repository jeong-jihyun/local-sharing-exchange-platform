"use client";
/**
 * 상품 사진 넣기 (personal-project-portfolio ScreenshotsPanel 방식 참고)
 * - 이미지 선택(여러 장) / 📋 붙여넣기(클립보드 읽기) / 📷 촬영(폰에서만 보임)
 * - PC: Ctrl+V 붙여넣기, 끌어다 놓기
 * - 붙여넣기가 막히면 '붙여넣기 칸'을 길게 눌러 붙여넣기
 * - 첫 번째 사진이 대표 사진. 사진은 줄여서 저장하며 다시 그리면서 촬영 위치정보(EXIF)가 빠진다.
 */
import { useEffect, useRef, useState, type ClipboardEvent as ReactClipboardEvent, type DragEvent } from "react";
import { Icon } from "./Icon";
import { PhotoCropper } from "./PhotoCropper";

export const MAX_PHOTOS = 5;

function shrink(file: File): Promise<string> {
  return new Promise((res, rej) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const s = Math.min(1, 1000 / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
      c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      res(c.toDataURL("image/jpeg", 0.75));
    };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error(file.name)); };
    img.src = url;
  });
}

const imagesFrom = (items: DataTransferItemList | null | undefined) =>
  Array.from(items ?? []).filter((i) => i.kind === "file" && i.type.startsWith("image/")).map((i) => i.getAsFile()).filter((f): f is File => !!f);

export function PhotoPicker({ photos, onChange }: { photos: string[]; onChange: (p: string[]) => void }) {
  const pickRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const pasteBoxRef = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState<{ done: number; total: number } | null>(null);
  const [msg, setMsg] = useState<{ text: string; warn: boolean } | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [pasteBox, setPasteBox] = useState(false);
  const [cropIdx, setCropIdx] = useState<number | null>(null);
  const remaining = MAX_PHOTOS - photos.length;

  const photosRef = useRef(photos);
  photosRef.current = photos;

  async function handleFiles(list: FileList | File[] | null) {
    const files = Array.from(list ?? []).filter((f) => !f.type || f.type.startsWith("image/"));
    if (!files.length) return;
    const room = MAX_PHOTOS - photosRef.current.length;
    if (room <= 0) { setMsg({ text: `사진은 최대 ${MAX_PHOTOS}장까지예요`, warn: true }); return; }
    const take = files.slice(0, room);
    const notes: string[] = files.length > room ? [`최대 ${MAX_PHOTOS}장이라 ${take.length}장만 골랐어요`] : [];
    setMsg(null);
    setBusy({ done: 0, total: take.length });
    const out: string[] = [];
    let failed = 0;
    for (const [i, f] of take.entries()) {
      try { out.push(await shrink(f)); } catch { failed++; }
      setBusy({ done: i + 1, total: take.length });
    }
    setBusy(null);
    if (failed) notes.push(`${failed}장은 열 수 없는 형식이에요(HEIC 등). JPG·PNG로 바꿔 넣어 주세요`);
    if (notes.length) setMsg({ text: notes.join(" · "), warn: true });
    if (out.length) onChange([...photosRef.current, ...out]);
  }
  const handleRef = useRef(handleFiles);
  handleRef.current = handleFiles;

  // PC Ctrl+V: 글자 입력칸에 붙여넣을 때는 무시
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
      const files = imagesFrom(e.clipboardData?.items);
      if (!files.length) return;
      e.preventDefault();
      void handleRef.current(files);
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, []);

  const openPasteBox = () => { setPasteBox(true); setTimeout(() => pasteBoxRef.current?.focus(), 50); };

  async function pasteFromClipboard() {
    if (!navigator.clipboard?.read) { openPasteBox(); return; }
    try {
      const items = await navigator.clipboard.read();
      const files: File[] = [];
      for (const item of items) {
        const type = item.types.find((t) => t.startsWith("image/"));
        if (type) files.push(new File([await item.getType(type)], `붙여넣은 사진.${type.split("/")[1] || "png"}`, { type }));
      }
      if (files.length) { setPasteBox(false); void handleFiles(files); }
      else setMsg({ text: "복사한 사진이 없어요. 사진을 '복사'한 뒤 다시 눌러 주세요", warn: true });
    } catch {
      setMsg({ text: "아래 칸을 길게 눌러 '붙여넣기'를 골라 주세요", warn: false });
      openPasteBox();
    }
  }

  const onPasteBox = (e: ReactClipboardEvent<HTMLDivElement>) => {
    e.preventDefault();
    const files = imagesFrom(e.clipboardData.items);
    if (!files.length) { setMsg({ text: "붙여넣은 내용에 사진이 없어요", warn: true }); return; }
    setPasteBox(false);
    void handleFiles(files);
  };

  const onDrop = (e: DragEvent) => { e.preventDefault(); setDragOver(false); void handleFiles(e.dataTransfer.files); };
  const move = (i: number) => { const p = [...photos]; const [x] = p.splice(i, 1); onChange([x, ...p]); };
  const remove = (i: number) => onChange(photos.filter((_, j) => j !== i));

  return (
    <div className={`dropzone${dragOver ? " over" : ""}`}
      onDragOver={(e) => { e.preventDefault(); setDragOver(true); }} onDragLeave={() => setDragOver(false)} onDrop={onDrop}>
      {busy ? (
        <p className="meta" role="status" style={{ justifyContent: "center", padding: "12px 0" }}>사진 줄이는 중… {busy.done} / {busy.total}</p>
      ) : (
        <div className="photo-actions">
          <button type="button" className="btn btn-primary btn-sm" onClick={() => pickRef.current?.click()} disabled={remaining <= 0}><Icon name="plus" size={18} />선택</button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={pasteFromClipboard} disabled={remaining <= 0}><Icon name="copy" size={18} />붙여넣기</button>
          <button type="button" className="btn btn-secondary btn-sm only-touch" onClick={() => cameraRef.current?.click()} disabled={remaining <= 0}><Icon name="camera" size={18} />촬영</button>
        </div>
      )}
      {pasteBox && (
        <div ref={pasteBoxRef} className="paste-box" contentEditable suppressContentEditableWarning role="textbox"
          aria-label="사진 붙여넣기 칸" inputMode="none" onPaste={onPasteBox}
          onInput={(e) => { e.currentTarget.textContent = ""; }} onBlur={() => setTimeout(() => setPasteBox(false), 300)} />
      )}
      <p className="meta dz-caption">
        <span className="only-pointer">캡처 후 Ctrl+V 또는 여기로 끌어다 놓기 · </span>
        <span className="only-touch">사진을 “복사”한 뒤 붙여넣기 · </span>
        {photos.length}/{MAX_PHOTOS}장 · 첫 사진이 대표 · 사진마다 자르기 가능
      </p>
      {msg && <p className={msg.warn ? "err" : "meta"} role="status">{msg.text}</p>}

      {photos.length > 0 && (
        <ul className="photo-grid">
          {photos.map((src, i) => (
            <li key={i} className="photo">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt={`첨부 사진 ${i + 1}`} />
              {i === 0 ? <span className="photo-cover">대표</span>
                : <button type="button" className="photo-tocover" onClick={() => move(i)} aria-label={`사진 ${i + 1}을 대표로`}>대표로</button>}
              <button type="button" className="photo-crop" onClick={() => setCropIdx(i)} aria-label={`사진 ${i + 1} 자르기`}><Icon name="crop" size={14} />자르기</button>
              <button type="button" className="photo-del" onClick={() => remove(i)} aria-label={`사진 ${i + 1} 삭제`}><Icon name="close" size={14} /></button>
            </li>
          ))}
        </ul>
      )}
      {cropIdx !== null && photos[cropIdx] && (
        <PhotoCropper src={photos[cropIdx]} onCancel={() => setCropIdx(null)}
          onDone={(url) => { onChange(photos.map((p, j) => (j === cropIdx ? url : p))); setCropIdx(null); }} />
      )}
      <input ref={pickRef} type="file" accept="image/*" multiple hidden onChange={(e) => { void handleFiles(e.target.files); e.target.value = ""; }} />
      <input ref={cameraRef} type="file" accept="image/*" capture="environment" hidden onChange={(e) => { void handleFiles(e.target.files); e.target.value = ""; }} />
    </div>
  );
}
