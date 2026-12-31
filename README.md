# Finki

Finki is a community fork of [Terraink](https://github.com/yousifamanuel/terraink), independently branded and developed. It is not the upstream project's official service.

Finki is a browser-based map poster and wallpaper generator. Search for a place, style its map, and export print-ready art as PNG, PDF, or layered SVG. Map rendering and poster exports happen in the browser.

## Features

- Search for cities, regions, and addresses, or enter coordinates directly
- Style roads, water, parks, buildings, and other map layers
- Choose a theme or build a custom palette
- Set city and country labels in bundled typefaces
- Add markers, routes, and poster effects
- Export at optimized or full requested resolution

## Development

```bash
bun install
bun run dev
```

Create a production build with `bun run build`. Optional environment variables are listed in [`.env.example`](./.env.example).

## Upstream and license

Finki is based on Terraink. Keep the upstream license and copyright notices when modifying or distributing the code. The upstream README describes AGPL-3.0 licensing for newer code and MIT licensing for earlier code; see [`LICENSE`](./LICENSE) and [`LICENSE-OLD`](./LICENSE-OLD).

[`CLA.md`](./CLA.md) and [`TRADEMARK.md`](./TRADEMARK.md) are retained upstream documents. The Terraink name, logo, and visual identity are not Finki branding. See [`TRADEMARK.md`](./TRADEMARK.md) for the upstream trademark policy.

Finki uses map data from [OpenStreetMap](https://www.openstreetmap.org/copyright), tiles from [OpenFreeMap](https://openfreemap.org/), and [MapLibre](https://maplibre.org/) for rendering.
