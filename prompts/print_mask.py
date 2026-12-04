"""Turn a black-on-white spray-paint image into a wall print mask.

The result is black paint with the paint's density in the alpha channel, cropped to
the artwork, so the wall shows through thin spray when it is multiplied onto the room.

    python3 prompts/print_mask.py gemini-output.jpg public/img/prints/print-name.webp

Needs Pillow and NumPy.
"""
import sys

import numpy as np
from PIL import Image


def make_mask(src, dst, longest=800):
    grey = np.asarray(Image.open(src).convert('L')).astype(np.float32)
    white = np.percentile(grey, 60)  # the wall is most of the frame
    black = np.percentile(grey, 0.5)
    alpha = np.clip((white - 2 - grey) / (white - 2 - black), 0, 1)
    alpha[alpha < 0.06] = 0  # jpeg noise on the white

    # crop to the paint, with a little room for the overspray
    ys, xs = np.where(alpha > 0.35)
    h, w = alpha.shape
    y0, y1, x0, x1 = ys.min(), ys.max(), xs.min(), xs.max()
    m = int(0.035 * max(y1 - y0, x1 - x0))
    alpha = alpha[max(0, y0 - m):min(h, y1 + m), max(0, x0 - m):min(w, x1 + m)]

    rgba = np.zeros(alpha.shape + (4,), np.uint8)
    rgba[..., 3] = (alpha * 255).round()
    out = Image.fromarray(rgba, 'RGBA')
    scale = longest / max(out.size)
    if scale < 1:
        out = out.resize((round(out.width * scale), round(out.height * scale)), Image.LANCZOS)
    out.save(dst, 'WEBP', quality=72, alpha_quality=55, method=6)
    print(dst, out.size, 'aspect', round(out.width / out.height, 4))


if __name__ == '__main__':
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    make_mask(sys.argv[1], sys.argv[2])
