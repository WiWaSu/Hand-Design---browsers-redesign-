"""Значки файлов для Проводника: цветная страница с белым знаком.
Рисует SVG под каждый размер (в мелких меньше деталей) и собирает .ico из PNG.
    python firefox/tools/gen_file_icons.py          -> firefox/files/file-icons/*.ico
    python firefox/tools/gen_file_icons.py --png    -> ещё и PNG всех размеров рядом, для проверки глазами
"""
import struct
import sys
from pathlib import Path

import pymupdf

OUT = Path(__file__).resolve().parent.parent / "files" / "file-icons"
SIZES = [16, 20, 24, 32, 40, 48, 64, 96, 128, 256]

# цвет страницы, подпись, знак (белые линии в сетке 64x64, центр знака около y=30)
TYPES = {
    "pdf": ("#E0453F", "PDF", "lines"),
    "md": ("#7462E0", "MD", "md"),
    "csv": ("#14936C", "CSV", "table"),
    "html": ("#D9572B", "HTML", "code"),
    "svg": ("#C07A12", "SVG", "curve"),
    "image": ("#D24A7C", "IMG", "picture"),
    "txt": ("#7D7C76", "TXT", "lines"),
    "json": ("#2F7FD6", "JSON", "braces"),
}

GLYPHS = {
    "lines": '<path d="M21 23h16M21 30h22M21 37h19" stroke-width="{w}" stroke-linecap="round"/>',
    "md": '<path d="M19 37V23l6.5 8 6.5-8v14M42 23v13M37.5 31.5 42 36l4.5-4.5" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"/>',
    "table": '<path d="M20 21h24v18H20zM20 30h24M32 21v18" stroke-width="{w}" stroke-linejoin="round"/>',
    "code": '<path d="M26 22l-7 8 7 8M38 22l7 8-7 8M35 20l-6 20" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"/>',
    "curve": '<path d="M20 38C24 22 40 22 44 38" stroke-width="{w}" stroke-linecap="round"/><circle cx="20" cy="38" r="{r}" fill="#fff" stroke="none"/><circle cx="44" cy="38" r="{r}" fill="#fff" stroke="none"/><circle cx="32" cy="22" r="{r}" fill="#fff" stroke="none"/>',
    "picture": '<path d="M19 39l8-10 6 6 4-4 8 8z" fill="#fff" stroke="none"/><circle cx="25" cy="23" r="3.6" fill="#fff" stroke="none"/>',
    "braces": '<path d="M27 21c-4 0-4 2-4 5s0 4-3 4c3 0 3 1 3 4s0 5 4 5M37 21c4 0 4 2 4 5s0 4 3 4c-3 0-3 1-3 4s0 5-4 5" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"/>',
}


def svg(kind, size):
    color, label, glyph = TYPES[kind]
    # страница 44x56 с загнутым углом; на мелких размерах уголок крупнее, чтобы читался
    fold = 14 if size <= 24 else 12
    page = f"M14 4H{50 - fold}L54 {4 + fold}V56a4 4 0 0 1-4 4H14a4 4 0 0 1-4-4V8a4 4 0 0 1 4-4Z"
    corner = f"M{50 - fold} 4V{4 + fold - 4}a4 4 0 0 0 4 4H54Z"
    parts = [
        f'<path d="{page}" fill="{color}"/>',
        f'<path d="{corner}" fill="#fff" fill-opacity=".38"/>',
    ]
    if size >= 24:
        w = 4.2 if size <= 32 else 3.4
        g = GLYPHS[glyph].format(w=w, r=3.2 if size <= 32 else 2.6)
        if size >= 64:
            shift = "translate(0,-3)"
        else:
            # без подписи знак крупнее и ниже, по центру страницы
            shift = "translate(32,33) scale(1.22) translate(-32,-30)"
        parts.append(f'<g transform="{shift}" fill="none" stroke="#fff">{g}</g>')
    if size >= 64:
        fs = 11 if len(label) <= 3 else 9.5
        parts.append(f'<text x="32" y="53" text-anchor="middle" font-family="Helvetica" font-weight="bold" font-size="{fs}" fill="#fff">{label}</text>')
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">{"".join(parts)}</svg>'


def png(kind, size):
    doc = pymupdf.open(stream=svg(kind, size).encode(), filetype="svg")
    pix = doc[0].get_pixmap(matrix=pymupdf.Matrix(size / 64, size / 64), alpha=True)
    assert pix.width == size and pix.height == size, (kind, size, pix.width, pix.height)
    return pix.tobytes("png")


def ico(images):
    head = struct.pack("<HHH", 0, 1, len(images))
    offset = 6 + 16 * len(images)
    dirs, blobs = b"", b""
    for size, data in images:
        b = 0 if size >= 256 else size
        dirs += struct.pack("<BBBBHHII", b, b, 0, 0, 1, 32, len(data), offset + len(blobs))
        blobs += data
    return head + dirs + blobs


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    keep_png = "--png" in sys.argv
    for kind in TYPES:
        images = [(s, png(kind, s)) for s in SIZES]
        (OUT / f"{kind}.ico").write_bytes(ico(images))
        if keep_png:
            for s, data in images:
                (OUT / "png" / f"{kind}-{s}.png").parent.mkdir(exist_ok=True)
                (OUT / "png" / f"{kind}-{s}.png").write_bytes(data)
    print("ok", len(TYPES), "icons ->", OUT)


if __name__ == "__main__":
    main()
