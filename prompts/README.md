# Image prompts

`image-prompts.json` holds every prompt used to make the site's images with Google's Gemini image models (Nano Banana), so the dashboard can make the same assets for new products and offers.

- **Stands** use the shared `style_lock`: send `prompt` + a space + `style_lock`, with the listed reference image. They come out on flat grey and are cut out afterwards.
- **Lights** come out on pure black and are layered over the scene with screen blending, so they need no cutout.
- **Wall prints** come out black on white. `print_mask.py` turns each one into black paint with the density in the alpha channel; the offers wall multiplies it into the plaster. A new print also needs a line in `PRINTS` (src/offers.jsx) and a place in the CSS.
- **Products** are relit from the original product photo (placed on flat grey #808080 as the only reference). Check every result against the original: if a logo, word or stitch changed, keep the original photo.

Defaults: model `gemini-3-pro-image`, size `2K`. The images are made through the private repo `badawyy-A/gemini-images`, which holds the API key.
