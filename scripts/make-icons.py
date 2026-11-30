"""Draws the toolbar icons: a scarlet block with a gray-outlined M struck through."""

from pathlib import Path

from PIL import Image, ImageDraw

SCARLET = (187, 0, 0, 255)
GRAY = (102, 102, 102, 255)
WHITE = (255, 255, 255, 255)
SCALE = 8  # draw large, then downsample for smooth edges


def draw_icon(size: int) -> Image.Image:
    s = size * SCALE
    img = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.rounded_rectangle([0, 0, s - 1, s - 1], radius=s // 6, fill=SCARLET, outline=GRAY, width=s // 14)

    w = s // 9
    left, right, top, bottom, mid = s * 0.25, s * 0.75, s * 0.28, s * 0.72, s * 0.55
    m_points = [(left, bottom), (left, top), (s / 2, mid), (right, top), (right, bottom)]
    d.line(m_points, fill=WHITE, width=w, joint="curve")

    strike_y = s * 0.5
    d.line([(s * 0.14, strike_y + s * 0.08), (s * 0.86, strike_y - s * 0.08)], fill=GRAY, width=int(w * 1.1))
    return img.resize((size, size), Image.LANCZOS)


if __name__ == "__main__":
    out = Path(__file__).resolve().parent.parent / "icons"
    out.mkdir(exist_ok=True)
    for size in (16, 48, 128):
        draw_icon(size).save(out / f"icon{size}.png")
