"use client";
// 사진 자르기: 끌어서 위치, 두 손가락·슬라이더로 확대, 비율(4:3 카드 / 1:1 / 3:4 세로) 선택
import { useState } from "react";
import Cropper, { type Area } from "react-easy-crop";
import { Icon } from "./Icon";

const RATIOS = [
  { id: "4/3", name: "4:3 (목록 카드)", v: 4 / 3 },
  { id: "1/1", name: "1:1", v: 1 },
  { id: "3/4", name: "3:4 세로", v: 3 / 4 },
] as const;

function cropToDataUrl(src: string, a: Area): Promise<string> {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => {
      const s = Math.min(1, 1000 / Math.max(a.width, a.height));
      const c = document.createElement("canvas");
      c.width = Math.round(a.width * s); c.height = Math.round(a.height * s);
      c.getContext("2d")!.drawImage(img, a.x, a.y, a.width, a.height, 0, 0, c.width, c.height);
      res(c.toDataURL("image/jpeg", 0.8));
    };
    img.onerror = rej;
    img.src = src;
  });
}

export function PhotoCropper({ src, onDone, onCancel }: { src: string; onDone: (url: string) => void; onCancel: () => void }) {
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [ratio, setRatio] = useState<(typeof RATIOS)[number]["id"]>("4/3");
  const [area, setArea] = useState<Area | null>(null);
  const [busy, setBusy] = useState(false);

  async function apply() {
    if (!area) return;
    setBusy(true);
    try { onDone(await cropToDataUrl(src, area)); } finally { setBusy(false); }
  }

  return (
    <div className="crop-wrap" role="dialog" aria-modal="true" aria-label="사진 자르기">
      <div className="crop-head">
        <button type="button" className="icon-btn crop-light" onClick={onCancel} aria-label="취소"><Icon name="close" /></button>
        <b>사진 자르기</b>
        <button type="button" className="btn btn-primary btn-sm" onClick={apply} disabled={busy || !area}>{busy ? "적용 중…" : "적용"}</button>
      </div>
      <div className="crop-area">
        <Cropper image={src} crop={crop} zoom={zoom} aspect={RATIOS.find((r) => r.id === ratio)!.v} maxZoom={4}
          onCropChange={setCrop} onZoomChange={setZoom} onCropComplete={(_, px) => setArea(px)} showGrid />
      </div>
      <div className="crop-foot">
        <div className="chips" role="radiogroup" aria-label="자르기 비율">
          {RATIOS.map((r) => (
            <button key={r.id} type="button" role="radio" aria-checked={ratio === r.id} className={`chip${ratio === r.id ? " on" : ""}`} onClick={() => setRatio(r.id)}>{r.name}</button>
          ))}
        </div>
        <label className="crop-zoom">
          <Icon name="search" size={18} />
          <input type="range" min={1} max={4} step={0.01} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} aria-label="확대" />
        </label>
        <p className="crop-hint">사진을 끌어서 위치를 맞추고, 두 손가락이나 막대로 확대하세요</p>
      </div>
    </div>
  );
}
