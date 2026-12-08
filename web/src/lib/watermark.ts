// 사진 오른쪽 아래에 '🌿 초록이웃 · @닉네임' 워터마크를 넣는다 (글을 올릴 때 한 번만)
export function watermarkText(nickname?: string | null) {
  return `초록이웃 · @${(nickname || "이웃").slice(0, 12)}`;
}

export function applyWatermark(src: string, nickname?: string | null): Promise<string> {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement("canvas");
      c.width = img.width; c.height = img.height;
      const g = c.getContext("2d")!;
      g.drawImage(img, 0, 0);
      const fs = Math.max(13, Math.round(Math.min(c.width, c.height) * 0.04));
      g.font = `700 ${fs}px Pretendard, -apple-system, "Noto Sans KR", sans-serif`;
      const text = watermarkText(nickname);
      const icon = fs * 1.1, pad = fs * 0.6, gap = fs * 0.4;
      const w = pad + icon + gap + g.measureText(text).width + pad, h = fs * 2;
      const m = Math.round(fs * 0.7), x = c.width - w - m, y = c.height - h - m;
      g.fillStyle = "rgba(23,72,61,0.72)";
      g.beginPath(); g.roundRect(x, y, w, h, h / 2); g.fill();
      // 잎 로고
      const cx = x + pad, cy = y + (h - icon) / 2;
      g.fillStyle = "#D9F27A";
      g.beginPath(); g.moveTo(cx, cy + icon); g.bezierCurveTo(cx, cy + icon * 0.3, cx + icon * 0.4, cy, cx + icon, cy);
      g.bezierCurveTo(cx + icon, cy + icon * 0.7, cx + icon * 0.6, cy + icon, cx, cy + icon); g.fill();
      g.fillStyle = "#fff"; g.textBaseline = "middle";
      g.fillText(text, cx + icon + gap, y + h / 2 + fs * 0.05);
      res(c.toDataURL("image/jpeg", 0.82));
    };
    img.onerror = rej;
    img.src = src;
  });
}
