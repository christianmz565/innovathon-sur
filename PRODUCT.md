# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Primary (Supply — Productor):** Small-scale Valle de Tambo farmers (1–5 ha in Cocachacra, Deán Valdivia, and Punta de Bombón, Islay, Arequipa) growing Ajo Napurí/Chino, Arroz IR43, and Papa Única who lack pre-planting working capital and currently depend on local *acopiadores*.
- **Primary (Demand — Padrino B2B & B2C):** Restaurants and cevicherías in Mollendo and Arequipa Metropolitana seeking stable locked-in garlic prices and visible table provenance, plus urban households adopting rice or mixed produce Surcos as pantry supply or gifts.
- **Demo / Evaluation Audience:** Innovathon Mollendo 2026 judges, mentors, Chamber of Commerce members, and live auditorium attendees both during the 4-minute stage pitch (live multiplayer QR scan + voice/WebMCP) and during asynchronous self-exploration of the deployed web app.

## Product Purpose

Surko turns pre-harvest demand from Mollendo and Arequipa into debt-free planting capital for Valle de Tambo smallholders by dividing an active **Campaña** into adoptable, geo-tagged **Surcos** backed by milestone escrow (40/30/30 with **Vales de Insumos**), a 15% **Fondo de Respaldo**, consolidated freight through restaurant **Puntos de Recojo**, and a live 3D digital twin. Success means demonstrating both agricultural/financial credibility and effortless real-time audience participation without clutter or scrolling friction.

## Positioning

Unlike post-harvest marketplaces or rigid bank loans, Surko funds the farmer *before* planting without debt or collateral (paying 70% of each Surco directly to the **Productor**, +70% to +90% over *acopiadores*), locks buyer price against Avelino Cáceres volatility, eliminates individual-plot pest risk via a pooled 15% **Fondo de Respaldo**, cuts last-mile freight ~96% via restaurant **Puntos de Recojo**, and renders every **Surco** live in an interactive 3D Valle de Tambo twin controllable via W3C WebMCP and Spanish voice AI.

## Operating Context

- **Live auditorium pitch (`/`):** Projected on bright hall screens while audience phones scan the Stage QR (`/unirse`) and a presenter triggers **Hitos** and **Estrés Hídrico** from `/productor` (PIN-protected).
- **Judge / visitor self-exploration (`/`):** Evaluated on laptops/desktops (`1280×720` to `1440×900`) and phones (`390×844`) via a 1-click **Explorar Local** sandbox mode that never alters the live stage Durable Object room.
- **Restaurant table QR (`/sello/:code`):** Scanned by diners on smartphones to inspect the exact **Surco**, farmer impact, GPS/Hito proof, and adopt their own **Surco** in 2 taps.
- **Domain vocabulary (`GLOSSARY.md`):** Strictly uses **Productor**, **Padrino**, **Surco**, **Campaña**, **Hito**, **Fondo de Respaldo**, **Vale de Insumos**, **Punto de Recojo**, and **Sello de Origen** (Spanish `es-PE`).

## Capabilities and Constraints

- **Stack:** Single Cloudflare Worker + SQLite Durable Object (`CampanaRoom` with WebSocket Hibernation) + Cloudflare Workers AI (Whisper v3 Turbo + Llama 3.3 70B JSON) + React 19 + TypeScript + Tailwind CSS v4 + Three.js (`@react-three/fiber@9`, `@react-three/drei@10`) + Wouter + Zod + W3C WebMCP (`document.modelContext` + declarative HTML form attributes).
- **3D Interactive Scale:** `20×10` = **200 interactive Surcos** (`30` Reserve = exact `15.0%` + `170` Adoptable zoned into `80` Ajo Napurí, `50` Arroz IR43 in flooded *pozas*, `40` Canasta Mixta/Papa Única) representing Cuadrante 1 de 4 (`1,246 m²`) of the `0.5 ha` pilot parcel, surrounded by the remaining 3 quadrants and neighboring Valle de Tambo hectares, Río Tambo, *bocatoma/compuerta*, coastal *cerros*, farm depot, and consolidated harvest truck.
- **Dual Mode:** Live stage controls remain PIN-protected (`PRESENTER_PIN`), while **Explorar Local** gives unauthenticated visitors full local sandbox control over timeline, Hitos, Estrés Hídrico, and guided walkthrough.
- **Zero-Scroll Ergonomics:** Primary controls and analytics on `/` (720p+ desktop) and `/productor` (mobile) fit without vertical scrolling; `/unirse` uses a Sector-Zoom Surco picker for comfortable mobile touch targets.
- **Honesty Constraint:** Live Durable Object figures represent the active interactive demo quadrant; Piloto #1 (`0.5 ha`, `800 Surcos`, `S/ 41,900` GMV) and Año 1 (`5 ha`, `8,000 Surcos`, `S/ 419,000` GMV) figures must always be explicitly labeled as estimated targets from the Ficha Técnica, never claimed as completed historical revenue.

## Brand Commitments

- **Name:** SURKO (Valle de Tambo, Cocachacra · Mollendo · Arequipa).
- **Voice:** Direct, warm, transparent Peruvian Spanish (`es-PE`) grounded in agricultural dignity and verifiable numbers—never hype or generic fintech jargon.
- **Visual Direction:** Sunlit, geographically authentic coastal Valle de Tambo 3D panorama framed by restrained basalt/parchment HUD chrome for high legibility on bright projectors and smartphones.

## Evidence on Hand

- `FICHA TÉCNICA - SURKO.docx` & `docs/deliverables/lienzos-surko.md`: Verified unit economics (`S/ 55` Ajo B2B 5 m²/5 kg; `S/ 49` Arroz 10 m²/5 kg; `S/ 49` Canasta Mixta 4 m²/9 kg; 70/12/18 split; 40/30/30 Hitos with 60% Vales de Insumos; 15% Fondo de Respaldo; 20-Surco activation floor; DRA Arequipa / Avelino Cáceres price benchmarks; consolidated freight `~S/ 0.30/kg` vs. `S/ 8` courier; Piloto #1 `S/ 4,800` budget vs. `S/ 7,542` fee = `+S/ 2,742` surplus; Año 1 `S/ 18,500` expansion cost vs. `S/ 75,420` fee).
- `GLOSSARY.md` & `docs/adr/0001–0003`: Canonical domain language and architectural decisions.
- No photographic farm assets are shipped in-repo; all 3D geometry and provenance visuals are procedural/vector for sub-second loading over venue Wi-Fi/4G.

## Product Principles

1. **Prove every claim live:** Every tough jury question (cash diversion, pest loss, freight margin, minimum fill, unit economics, farmer UX, diner provenance) has a direct interactive demonstration inside the product.
2. **Zero scrolling friction to core actions:** Users reach Adoptar, Economía, Custodia, and Sello/QR in one click without hunting through overflowing sidebars.
3. **Truthful geography and math:** Every 3D crop zone, river intake, and Sol/kg figure reflects Valle de Tambo reality and separates live room totals from Ficha Técnica pilot projections.
4. **Stage-safe yet judge-explorable:** Live multiplayer sync stays rock-solid and PIN-safe on stage while solo visitors get immediate hands-on freedom via Local Exploration Mode.

## Accessibility & Inclusion

- High contrast readable over bright auditorium projection and outdoor mobile sunlight (`>= 4.5:1` text contrast, tabular monospace numerals for all currency/weight/GPS readouts).
- Full keyboard accessibility, clear Spanish labels without dev jargon, large mobile touch targets (`>= 38px`) via Sector-Zoom picking, and explicit non-color cues paired with every semantic status indicator.
