# Brand assets

Interim icons until the identity is final. Masters — edit these, never the generated PNGs:

| File             | What it is                                     |
| ---------------- | ---------------------------------------------- |
| `jetty-icon.svg` | The mark, cropped edge to edge, for every size |

Everything rasterised (`apps/extension/public/icon/*.png`, `apps/web/public/favicon.*`,
`apple-touch-icon.png`, `icon-{192,512}.png`) is generated and committed. Regenerate with:

```sh
brew install librsvg imagemagick
./scripts/generate-icons.sh
```
