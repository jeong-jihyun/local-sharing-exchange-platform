"""앱(lib/watermark.ts)과 같은 모양의 워터마크: 오른쪽 아래 '🌿 초록이웃 · @닉네임'"""
from PIL import Image, ImageDraw, ImageFont

FONT = "/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc"

def stamp(im: Image.Image, nickname: str) -> Image.Image:
    im = im.convert("RGBA")
    fs = max(13, round(min(im.size) * 0.04))
    font = ImageFont.truetype(FONT, fs, index=1)  # index 1 = KR
    text = f"초록이웃 · @{nickname[:12]}"
    icon, pad, gap = fs * 1.1, fs * 0.6, fs * 0.4
    tw = font.getlength(text)
    w, h = pad + icon + gap + tw + pad, fs * 2
    m = round(fs * 0.7); x, y = im.width - w - m, im.height - h - m
    layer = Image.new("RGBA", im.size, (0, 0, 0, 0)); d = ImageDraw.Draw(layer)
    d.rounded_rectangle([x, y, x + w, y + h], radius=h / 2, fill=(23, 72, 61, 184))
    cx, cy = x + pad, y + (h - icon) / 2
    d.polygon([(cx, cy + icon), (cx + icon * 0.15, cy + icon * 0.35), (cx + icon * 0.5, cy + icon * 0.05), (cx + icon, cy),
               (cx + icon * 0.95, cy + icon * 0.55), (cx + icon * 0.6, cy + icon * 0.9)], fill=(217, 242, 122, 255))
    d.text((cx + icon + gap, y + h / 2), text, font=font, fill=(255, 255, 255, 255), anchor="lm")
    return Image.alpha_composite(im, layer).convert("RGB")
