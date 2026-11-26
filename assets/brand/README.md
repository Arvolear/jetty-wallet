# Brand assets

Interim icons until the identity is final. Masters — edit these, never the generated PNGs:

| File                   | What it is                               |
| ---------------------- | ---------------------------------------- |
| `jetty-icon.svg`       | App/extension icon, for 48px and up      |
| `jetty-icon-small.svg` | 16/32px variant                          |

Everything rasterised (`apps/extension/public/icon/*.png`, `apps/web/public/favicon.*`,
`apple-touch-icon.png`, `icon-{192,512}.png`) is generated and committed. Regenerate with:

```sh
brew install librsvg imagemagick
./scripts/generate-icons.sh
```
