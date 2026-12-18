# Design System — Surko

## Visual Philosophy

Surko pairs a **sunlit, geographically authentic 3D Valle de Tambo digital twin** (Operate + Experience mode) with a **restrained basalt-and-parchment HUD** engineered for high legibility on bright auditorium projectors, judge laptops (`1280×720+`), and outdoor smartphones (`390×844`).

- **Spatial priority:** The 3D field leads. Camera presets offset the target slightly east (`+X`) so all 4 agricultural zones sit unobstructed in the left ~72% of desktop viewports clear of the Right Dock.
- **Zero-scroll discipline:** Every primary surface (`/` 4-tab Right Dock, `/unirse` adoption flow, `/productor` stage cockpit) is engineered to fit above the fold without vertical scrolling.
- **Flat hierarchy:** Never nest cards inside cards. Separate sections inside panels with hairline borders (`border-white/10` on basalt, `border-[#dfd4bd]` on parchment) and spacing rhythm.
- **Physical artifacts in parchment:** Tangible provenance and financial instruments (`SelloDeOrigenCard`, `ValeDeInsumosCard`, `QrStageModal`, `/sello/:code`) render on warm parchment (`#f8f4ea`) so they read as verifiable field certificates rather than generic dark widgets.

## Typography

| Role | Family | Usage |
|---|---|---|
| Display / Wordmark | `Bricolage Grotesque` (600, 700, 800) | `SURKO` wordmark, Sello de Origen headlines, modal & card titles (`tracking: -0.02em`) |
| UI & Body | `Onest` (400, 500, 600, 700) | Controls, labels, descriptions, navigation, forms |
| Data & Telemetry | `JetBrains Mono` (500, 600, 700) | Currency (`S/`), weights (`kg`), Surco codes (`S-001`), GPS coordinates, WebMCP JSON — always paired with `tabular-nums` |

## Color Tokens

### Basalt HUD Neutrals
- `--color-basalt-950`: `#151913` — Primary app & HUD backdrop
- `--color-basalt-900`: `#1d231a` — Elevated containers, mobile tabs, inspector rows
- `--color-basalt-800`: `#283024` — Hover & secondary control fill
- Primary foreground: `#f8f4ea` · Secondary foreground: `#dfd4bd` (tinted warm sand, never neutral gray)

### Warm Parchment Certificates
- `--color-parchment-50`: `#f8f4ea` — Provenance & Vale de Insumos paper surface
- `--color-parchment-100`: `#efe8d8` — Certificate headers & secondary inset tint
- `--color-parchment-200`: `#dfd4bd` — Structural hairline borders
- Ink foreground: `#181f15` · Muted ink: `#3a4536`

### Semantic & Agricultural Role Colors
- **Valle Emerald** (`#2d6a4f`, `#3fa374`, `#52b788`): Primary actions, active tabs, Productor 70% earnings, Fondo de Respaldo 15% protection
- **Harvest Ochre** (`#d97706`, `#f59e0b`): B2B Ajo Napurí, Stage QR, Local Exploration mode indicator, Estrés Hídrico warning trigger
- **Río Teal** (`#0891b2`, `#22d3ee`): Arroz IR43 flooded *pozas*, Río Tambo canal, consolidated freight 12% split, GPS Hito 2 beacon
- **Terracotta Earth** (`#c85a28`): Canasta Mixta / Papa Única sector, Punto de Recojo pins

## 3D Scene Rules (Valle de Tambo)

- **Scale:** `20 × 10` = `200` interactive Surcos (`30` Fondo de Respaldo = `15.0%` west strip beside *Acequia Madre* + `80` Ajo Napurí *camellones* + `50` Arroz IR43 flooded *pozas* + `40` Canasta Mixta hilled ridges), representing Cuadrante 1 de 4 (`1,246 m²`) of the `0.5 ha` pilot parcel, surrounded by the remaining 3 quadrants, neighboring valley hectares, procedural coastal *cerros*, Río Tambo with *bocatoma* intake, adobe *Casa de Chacra*, and Hito 3 consolidated harvest truck.
- **Performance:** All 200 soil beds, furrow ridges, rice *poza* bunds/water, crop stalks/bulbs/panicles/blossoms, and windbreak trees use `THREE.InstancedMesh` (~15 draw calls total) for smooth 60 FPS on projector GPUs.
- **Screen-space 3D labels:** Flag nameplates render in consistent screen-space pixels (no `distanceFactor` scaling distortion on close zoom) and cluster to anchor Padrinos by default while always revealing hovered, selected, and freshly adopted Surcos.

## Surface & Component Vocabulary

- **Radius:** `12px–16px` (`rounded-xl` / `rounded-2xl`) for panels and buttons; `rounded-full` for compact status pills.
- **Elevation:** Single declaration (`border border-white/14` + backdrop blur over 3D; crisp `1px` parchment border on certificates). No decorative colored halos or heavy drop-shadow stacking.
- **Iconography:** `lucide-react` consistently across all surfaces; zero emoji or raw Unicode glyphs standing in for icons.
- **Dual Mode:** `En Vivo (Sala)` stays synced and PIN-protected; `Explorar Local` provides instant zero-PIN local sandbox interaction with an explicit amber status ribbon and 1-click return to live room.
