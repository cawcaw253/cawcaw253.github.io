#!/usr/bin/env python3
"""어두운 선화 아이콘의 다크모드 변형을 만든다. 1회성 스크립트.

왜 필요한가
-----------
AWS 아이콘 중 일반(General) 분류는 검은 선화다 (User, Internet Gateway 등).
밝은 배경에서는 잘 보이지만 다크모드 다이어그램에서는 배경에 묻혀 사라진다.
서비스 아이콘(그라데이션 타일)과 리소스 아이콘(보라 선화)은 둘 다 유채색이라
그대로 쓸 수 있고, 검은 선화만 밝게 뒤집어 줘야 한다.

동작
----
투명하지 않은 픽셀의 평균 밝기를 재고, 어두우면(= 검은 선화) 밝기를 반전해
`<name>.dark.png` 로 저장한다. 알파는 그대로 둔다. 이미 밝거나 유채색인
아이콘은 건너뛴다.

결과물은 커밋한다. 빌드 때 실행하지 않으므로 Python 은 빌드 의존성이 아니다.

    python3 tools/drawio/make-dark-icons.py
"""

from __future__ import annotations

import sys
from pathlib import Path

try:
    from PIL import Image
except ImportError:
    sys.exit("Pillow 가 필요합니다: python3 -m pip install Pillow")

ICONS = Path(__file__).resolve().parent / "icons"

# 이 값보다 평균 밝기가 낮으면 "어두운 선화" 로 보고 반전한다.
DARK_THRESHOLD = 110
# 채도가 이 값보다 높으면 유채색 아이콘이므로 건드리지 않는다.
SATURATION_THRESHOLD = 40


def stats(img: Image.Image) -> tuple[float, float]:
    """불투명 픽셀의 (평균 밝기, 평균 채도) 를 돌려준다."""
    rgba = img.convert("RGBA")
    px = rgba.load()
    w, h = rgba.size
    total_lum = total_sat = count = 0
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a < 32:
                continue
            total_lum += 0.299 * r + 0.587 * g + 0.114 * b
            total_sat += max(r, g, b) - min(r, g, b)
            count += 1
    if count == 0:
        return 255.0, 0.0
    return total_lum / count, total_sat / count


def invert_luminance(img: Image.Image) -> Image.Image:
    """알파를 유지하면서 밝기만 반전한다."""
    rgba = img.convert("RGBA")
    px = rgba.load()
    w, h = rgba.size
    result = Image.new("RGBA", rgba.size)
    rpx = result.load()
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            rpx[x, y] = (255 - r, 255 - g, 255 - b, a)
    return result


def main() -> None:
    made = skipped = 0
    for src in sorted(ICONS.glob("*.png")):
        if src.stem.endswith(".dark"):
            continue

        with Image.open(src) as img:
            lum, sat = stats(img)

            if lum >= DARK_THRESHOLD or sat >= SATURATION_THRESHOLD:
                print(f"  건너뜀 {src.name:<16} 밝기 {lum:5.1f} 채도 {sat:5.1f}")
                skipped += 1
                continue

            dst = src.with_suffix(".dark.png")
            invert_luminance(img).save(dst)
            print(f"  생성   {dst.name:<16} 밝기 {lum:5.1f} 채도 {sat:5.1f}")
            made += 1

    print(f"\n  다크 변형 {made}개 생성, {skipped}개 건너뜀")


if __name__ == "__main__":
    main()
