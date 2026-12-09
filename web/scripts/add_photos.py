"""샘플 글 사진 넣기: python scripts/add_photos.py s5 a.png b.png
- 앱과 같은 워터마크(초록이웃 · @작성자)를 찍는다
- 1200x900 안으로 줄여 public/samples/<id>.jpg, <id>-2.jpg … 로 저장(기존 사진 뒤에 이어 붙임)
- src/lib/data.ts 의 SAMPLE_COUNT 장수를 고친다."""
import re, sys
from pathlib import Path
from PIL import Image
sys.path.insert(0, str(Path(__file__).resolve().parent))
from watermark import stamp

root = Path(__file__).resolve().parent.parent
pid, files = sys.argv[1], sys.argv[2:]
data = root / "src/lib/data.ts"
src = data.read_text(encoding="utf-8")
m = re.search(r"const SAMPLE_COUNT: Record<string, number> = \{([^}]*)\};", src)
counts = dict((k, int(v)) for k, v in re.findall(r"(\w+): (\d+)", m.group(1)))
authors = re.findall(r'"([^"]+)"', re.search(r"SAMPLE_AUTHORS = \[([^\]]*)\]", src).group(1))
author = authors[int(pid[1:]) % len(authors)]
n = counts.get(pid, 0)
for f in files:
    im = Image.open(f).convert("RGB"); im.thumbnail((1200, 900)); im = stamp(im, author)
    name = f"{pid}.jpg" if n == 0 else f"{pid}-{n + 1}.jpg"
    im.save(root / "public/samples" / name, "JPEG", quality=80, optimize=True); n += 1
    print("저장", name, im.size)
counts[pid] = n
body = ", ".join(f"{k}: {v}" for k, v in sorted(counts.items(), key=lambda x: int(x[0][1:])))
data.write_text(src.replace(m.group(0), f"const SAMPLE_COUNT: Record<string, number> = {{ {body} }};"), encoding="utf-8")
print("SAMPLE_COUNT =", counts)
