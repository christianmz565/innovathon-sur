# Surko — Prototype Implementation Plan

> **Architecture Reference:** [GLOSSARY.md](../../GLOSSARY.md) · [ADR 0001](../adr/0001-pooled-harvest-reserve.md) · [ADR 0002](../adr/0002-milestone-escrow-vouchers.md) · [ADR 0003](../adr/0003-cloudflare-do-webmcp-voice.md)  
> **Target Stack:** Bun + Vite + React 19 + TypeScript + Tailwind CSS v4 + Three.js (`@react-three/fiber@9`, `@react-three/drei`) + Cloudflare Workers (`@cloudflare/vite-plugin`, SQLite Durable Objects w/ WebSocket Hibernation, Workers AI) + W3C WebMCP (`document.modelContext` + Declarative HTML Forms)

---

## 1. System Architecture & Bounded Data Flow

```mermaid
flowchart LR
  subgraph Auditorium["Live Auditorium Clients"]
    P["/ Projector View\n3D Cocachacra Field + QR +\nTime-Machine + WebMCP/Voice"]
    M["/unirse Mobile Padrino\nLightweight Surco Picker +\nLive Sello de Origen"]
    F["/productor Presenter Phone\nPIN-Protected 1-Tap Hitos +\nWeather Stress + Reset"]
  end

  subgraph CF["Single Cloudflare Worker"]
    ASSETS["Static SPA Assets\n(not_found_handling: SPA)"]
    VOICE["POST /api/voice-command\nWorkers AI Whisper + JSON LLM"]
    DO["SQLite Durable Object\nCampanaRoom\n(WebSocket Hibernation)"]
  end

  P <-->|"WebSocket /api/rooms/:id/ws"| DO
  M <-->|"WebSocket /api/rooms/:id/ws"| DO
  F <-->|"WebSocket + PIN /api/rooms/:id/ws"| DO
  P -->|"Audio Blob"| VOICE
  VOICE -->|"Structured WebMCP Intent"| P
  P -->|"Form Autofill + document.modelContext"| DO
  ASSETS --> P
  ASSETS --> M
  ASSETS --> F
```

### Architectural Invariants
1. **Single source of truth for domain constants (`shared/domain.ts`):** Prices (`S/ 55` Ajo B2B, `S/ 49` Familiar), Surco areas (`5 m²`, `10 m²`, `4 m²`), revenue split (`70% Productor / 12% Logística / 18% Surko`), `15%` **Fondo de Respaldo**, `20` minimum viable **Surcos**, `40/30/30` **Hito** escrow tranches, `120` max campaign days, and `acopiador` benchmark rates live in one centralized module imported by both `worker/` and `src/`.
2. **Exhaustive state handling & zero fallbacks:** Every WebSocket message, HTTP payload, **Hito** transition, and voice command is validated with `zod` and dispatched through exhaustive `switch` statements with `assertNever`. Missing PIN, unsupported browser APIs (mic/WebMCP), or Workers AI errors surface explicit UI states instead of silent fallbacks or hidden mocks.
3. **Real multiplayer first:** No local mock mode hides network behavior — `CampanaRoom` persists every adopted **Surco**, **Hito** state, campaign day, and weather-stress event in Durable Object SQLite (`ctx.storage.sql`) and broadcasts state diffs to all connected sockets (`ctx.getWebSockets()`).

---

## 2. Project File Structure

```text
/
├── package.json                      # Bun scripts: dev, build, typecheck, test, deploy
├── tsconfig.json                     # App + Worker TypeScript references
├── vite.config.ts                    # @cloudflare/vite-plugin + react + @tailwindcss/vite
├── wrangler.jsonc                    # Worker entry, SQLite DO migration, Workers AI binding, SPA assets
├── index.html                        # App shell (Spanish lang="es-PE")
├── shared/
│   ├── domain.ts                     # Canonical Surko constants, math calculators, pure economics
│   └── protocol.ts                   # Zod schemas for WS events, REST payloads, WebMCP tool contracts
├── worker/
│   ├── index.ts                      # Entry Worker: routes /api/rooms/:id/ws, /api/voice-command, /api/health
│   ├── campana-room.ts               # SQLite Durable Object (CampanaRoom) with WebSocket Hibernation
│   └── voice-router.ts               # Workers AI (@cf/openai/whisper + JSON LLM) → WebMCP intent schema
└── src/
    ├── main.tsx                      # Entry point + wouter router (/, /unirse, /productor)
    ├── index.css                     # Tailwind v4 theme tokens (earth/valley/sun palette)
    ├── hooks/
    │   ├── useCampanaSocket.ts       # Auto-reconnecting WS client + typed room state + actions
    │   ├── useWebMcpTools.ts         # W3C document.modelContext tool registration + live event log
    │   └── useVoiceCommand.ts        # MediaRecorder mic capture → POST /api/voice-command → form autofill
    ├── components/
    │   ├── three/
    │   │   ├── ValleFieldCanvas.tsx  # R3F v9 Canvas, coastal sun/fog lighting, OrbitControls
    │   │   ├── SurcoTile.tsx         # Interactive 3D soil furrow, dynamic crop growth (Day 0–120), weather fx
    │   │   ├── PadrinoFlag.tsx       # Spring-drop 3D wooden flag + HTML/Text nameplate + adoption burst
    │   │   └── ReserveStrip.tsx      # Distinct glowing 15% Fondo de Respaldo strip + transfer beam during stress
    │   ├── AdoptSurcoForm.tsx        # Declarative W3C WebMCP form (toolname/tooldescription) w/ animated autofill
    │   ├── EconomicsPanel.tsx        # Live Escrow 40/30/30 bar + Productor vs. Acopiador Soles comparator
    │   ├── SelloDeOrigenCard.tsx     # Printable/shareable QR provenance badge & harvest guarantee card
    │   ├── VoiceWebMcpBar.tsx        # Press-to-speak mic + live transcript + WebMCP Inspector pill/drawer
    │   └── QrStageOverlay.tsx        # Collapsible high-contrast QR pointing directly to `${origin}/unirse`
    └── pages/
        ├── ProjectorPage.tsx         # `/` — Full 3D Cocachacra field, Time-Machine, Economics, QR, Voice/WebMCP
        ├── PadrinoMobilePage.tsx     # `/unirse` — Fast mobile Surco picker, adoption form, synced Sello de Origen
        └── ProductorControlPage.tsx  # `/productor` — PIN-gated 1-tap Hito 1/2/3, Weather Stress, Room Reset
```

---

## 3. Core Technical Specifications

### 3.1 Wrangler Configuration (`wrangler.jsonc`)
- `"main": "./worker/index.ts"`
- `"compatibility_date": "2026-12-18"`
- `"compatibility_flags": ["nodejs_compat"]`
- `"assets": { "not_found_handling": "single-page-application" }` (omit `directory`; `@cloudflare/vite-plugin` wires it on build)
- `"durable_objects": { "bindings": [{ "name": "CAMPANA_ROOM", "class_name": "CampanaRoom" }] }`
- `"migrations": [{ "tag": "v1", "new_sqlite_classes": ["CampanaRoom"] }]` (supported on Workers Free plan)
- `"ai": { "binding": "AI" }`
- `"vars": { "PRESENTER_PIN": "2026" }` (overridable via `wrangler secret put PRESENTER_PIN` before pitch)

### 3.2 SQLite Durable Object (`worker/campana-room.ts`)
- **Parcel Grid Model (Visually crisp for stage demo, scalable to pilot):**
  - **60 interactive 3D tiles** arranged in a `10 × 6` Valle de Tambo furrow grid:
    - **51 adoptable Surcos** (`S-01` .. `S-51`, ~85% of the field): pre-seeded with a realistic starter state (e.g., 6 B2B restaurant Surcos + 4 family Surcos already adopted so the field feels alive on load, leaving 41 open for live audience QR scanning!).
    - **9 Fondo de Respaldo tiles** (`R-01` .. `R-09`, exactly 15% of the 60 tiles) positioned along the irrigation canal edge.
- **SQLite Tables (`ctx.storage.sql.exec`):**
  - `campana_state (id INTEGER PRIMARY KEY CHECK (id = 1), day INTEGER, hito_stage INTEGER, weather_stress INTEGER, updated_at INTEGER)`
  - `surcos (code TEXT PRIMARY KEY, row_idx INTEGER, col_idx INTEGER, kind TEXT, status TEXT, padrino_name TEXT, padrino_type TEXT, crop TEXT, price_pen REAL, guaranteed_kg REAL, adopted_at INTEGER)`
- **WebSocket Hibernation API:**
  - `ctx.acceptWebSocket(server)` + `ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong"))`
  - On connect: immediately send `{ type: "SNAPSHOT", state }` to the new socket.
  - Typed client actions (`zod`-validated):
    - `ADOPT_SURCO`: `{ surcoCode | count, padrinoName, padrinoType: "B2B" | "B2C", crop: "AJO" | "ARROZ" | "MIXTA" }` → atomic SQLite transaction claiming open Surco(s), returning explicit `SURCO_UNAVAILABLE` error if already claimed, broadcasting `{ type: "SURCO_ADOPTED", surcos, economics }` to all connected clients in <50ms.
    - `SET_DAY`: `{ day: 0..120, pin }` → scrubs Time-Machine live across projector and phones.
    - `TRIGGER_HITO`: `{ stage: 1 | 2 | 3, pin }` → advances `hito_stage` (1 = Siembra Day 15 & releases 40% incl. Vales de Insumos; 2 = Brotación GPS Day 65 & releases 30%; 3 = Cosecha Day 120 & releases final 30%) and broadcasts updated escrow & **Sello de Origen** status to every attendee phone.
    - `TOGGLE_WEATHER_STRESS`: `{ active: boolean, pin }` → simulates a Valle de Tambo water/salinity stress pulse hitting 3 adopted Surcos, visibly activating the **Fondo de Respaldo** 15% compensation indicator so guaranteed kilos stay 100% intact.
    - `RESET_ROOM`: `{ pin }` → resets SQLite back to clean demo seed between rehearsal and live pitch.

### 3.3 3D Isometric Valle de Tambo Scene (`src/components/three/`)
- Built with **React 19 + `@react-three/fiber@9` + `@react-three/drei` + `three`** (100% procedural geometry — zero external `.glb`/texture downloads so it loads in <1s even over conference Wi-Fi!).
- **Visual storytelling elements:**
  1. **Terraced Valle de Tambo terrain:** Raised soil furrows, flowing animated Río Tambo irrigation canal along one side, subtle coastal mist/sunlight shifting as Day 0 → Day 120 progresses or Weather Stress toggles.
  2. **Dynamic Crop Growth (Days 0–120):**
     - Day 0–15: tilled dark earth + seed mounds.
     - Day 16–55: green sprouting shoots growing taller smoothly with `day`.
     - Day 56–95: dense leafy garlic/rice/potato rows swaying gently in coastal breeze (`useFrame`).
     - Day 96–120: golden-ready harvest glow + harvest crate badge.
  3. **Live Adoption Theatre:** Whenever ANY phone in the room adopts a **Surco**, the corresponding tile lights up, a 3D wooden flag drops from above with spring physics + earth-sparkle burst, displaying the **Padrino**'s real name (`<Billboard>` / `<Html>`).
  4. **Fondo de Respaldo Stress Visualization:** When `/productor` triggers **Estrés Hídrico**, affected tiles tint amber while animated emerald transfer arcs pulse from the 15% **Fondo de Respaldo** strip straight into those Surcos, visually proving *"0 kg perdidos para el Padrino"*.

### 3.4 Voice Controls + W3C WebMCP Standard (`worker/voice-router.ts` & `src/hooks/useWebMcpTools.ts`)
- **Declarative WebMCP HTML Forms:**
  - `AdoptSurcoForm.tsx` renders `<form toolname="adoptar_surco" tooldescription="Adopta uno o más Surcos precosecha en la Campaña activa de Surko en el Valle de Tambo">` with semantic inputs annotated with `toolparamdescription` (`padrinoName`, `padrinoType`, `crop`, `quantity`).
  - `ProductorControlPage.tsx` renders `<form toolname="registrar_hito" tooldescription="Registra un Hito verificado (1 Siembra, 2 Brotación, 3 Cosecha) para liberar fondos en custodia">` with declarative WebMCP attributes.
- **Imperative W3C WebMCP (`document.modelContext`):**
  - `useWebMcpTools.ts` checks for `document.modelContext` (current 2026 W3C spec; displays explicit status badge `"WebMCP nativo activo"` vs. `"WebMCP disponible vía Inspector Surko"` when opened in a browser without the Chrome WebMCP flag enabled — transparent, zero silent fallback).
  - Registers 5 typed tools via `document.modelContext.registerTool` (and cleans up via `unregisterTool` on unmount):
    1. `adoptar_surco` — visibly autofills `AdoptSurcoForm` field-by-field (250ms staged highlight so judges *see* the form fill itself!) and submits to `CampanaRoom`.
    2. `registrar_hito` — triggers Hito 1, 2, or 3.
    3. `mover_linea_tiempo` — sets the 120-day Time-Machine day.
    4. `simular_estres_hidrico` — toggles the Fondo de Respaldo stress proof.
    5. `consultar_economia_campana` — returns live JSON economics (GMV, Productor 70% vs. Acopiador, Surko 18%, active Surcos).
- **Voice-to-WebMCP Pipeline (`POST /api/voice-command`):**
  - Cross-browser mic button captures audio via `MediaRecorder` (`audio/webm` / `audio/mp4`) and sends bytes to `/api/voice-command`.
  - Worker transcribes Spanish speech via `env.AI.run("@cf/openai/whisper", { audio })`.
  - Worker maps the transcript into one of the 5 strict WebMCP tool calls using Workers AI JSON schema output (`@cf/meta/llama-3.1-8b-instruct-fast` validated via `zod`).
  - Client receives `{ transcript, toolName, args }`, shows the live Spanish transcript + JSON payload inside the **WebMCP & AI Live Inspector** pill, animates the form autofill on screen, and invokes the registered WebMCP tool executor!

---

## 4. Phased Implementation Roadmap

### Phase 1 — Project Scaffold & Shared Domain Core (~25 min)
- Initialize `package.json` via `bun` with pinned compatible dependencies:
  - Runtime: `react@19`, `react-dom@19`, `three`, `@react-three/fiber@9`, `@react-three/drei`, `wouter`, `zod`, `qrcode.react`, `lucide-react`
  - Dev/Build: `vite`, `@vitejs/plugin-react`, `@tailwindcss/vite`, `tailwindcss`, `typescript`, `@types/three`, `@cloudflare/vite-plugin`, `wrangler`, `@cloudflare/workers-types`, `vitest`
- Create `wrangler.jsonc`, `vite.config.ts`, `tsconfig.json`, and `shared/domain.ts` + `shared/protocol.ts`.
- Write unit tests (`vitest`) verifying every economic formula in `shared/domain.ts` (70/12/18 split, 15% reserve calculation, 40/30/30 Hito tranches, Productor vs. Acopiador delta).
- **Exit gate:** `bun run test` passes 100% and `bun run typecheck` passes cleanly.

### Phase 2 — Cloudflare Worker, SQLite Durable Object & Voice AI Router (~35 min)
- Implement `worker/campana-room.ts` (`CampanaRoom` SQLite schema, seed data, atomic `ADOPT_SURCO`, PIN-checked `TRIGGER_HITO` / `SET_DAY` / `TOGGLE_WEATHER_STRESS` / `RESET_ROOM`, WebSocket Hibernation broadcast).
- Implement `worker/voice-router.ts` (Whisper transcription + structured JSON LLM tool extractor + explicit HTTP error handling when audio is empty or intent cannot be matched).
- Implement `worker/index.ts` routing `/api/rooms/:id/ws`, `/api/rooms/:id/state`, `/api/voice-command`, and `/api/health`.
- **Exit gate:** `bun run dev` runs local Miniflare/Cloudflare Vite dev server; two browser tabs sync state over live WebSocket in <50ms.

### Phase 3 — 3D Isometric Cocachacra Field & Projector Stage View (`/`) (~45 min)
- Build `ValleFieldCanvas.tsx`, `SurcoTile.tsx`, `PadrinoFlag.tsx`, and `ReserveStrip.tsx` with smooth 60fps procedural crops, canal water motion, flag drop animations, and Fondo de Respaldo stress arcs.
- Build `EconomicsPanel.tsx` (live 40/30/30 escrow progress + **Productor vs. Acopiador** real-time Soles bar), `QrStageOverlay.tsx`, `AdoptSurcoForm.tsx`, and assemble `ProjectorPage.tsx`.
- **Exit gate:** Selecting/adopting a Surco drops a named 3D flag immediately; scrubbing Day 0–120 grows every crop smoothly; toggling weather stress animates the 15% Fondo de Respaldo protection.

### Phase 4 — Mobile Audience View (`/unirse`) & Presenter Control View (`/productor`) (~30 min)
- Build `PadrinoMobilePage.tsx`: mobile-first tap-to-pick Surco grid, lightweight adoption form, and live `SelloDeOrigenCard.tsx` (shows their exact Surco code, guaranteed kilos, current **Hito** badge, and pickup hub — updating live on their phone as the presenter advances Hitos!).
- Build `ProductorControlPage.tsx`: clean PIN entry, giant 1-tap **Hito 1 / Hito 2 / Hito 3** buttons showing instant Soles released (including **Vales de Insumos** breakdown), Weather Stress toggle, Day scrubber, and Reset Demo button.
- **Exit gate:** Phone-viewport test at `/unirse` adopts a Surco and immediately triggers the 3D flag drop on `/`; `/productor` Hito taps update both `/` and `/unirse` simultaneously.

### Phase 5 — W3C WebMCP Registration, Voice Autofill & Live Inspector (~30 min)
- Implement `useWebMcpTools.ts` (declarative form attributes + imperative `document.modelContext.registerTool` + live call history).
- Implement `useVoiceCommand.ts` and `VoiceWebMcpBar.tsx` (press-and-hold mic button, live waveform, transcript display, animated step-by-step form autofill, and expandable WebMCP Tool Inspector showing JSON schemas & live payloads).
- **Exit gate:** Speaking *"Adopta dos surcos de ajo para Cebichería El Muelle"* visibly autofills `AdoptSurcoForm`, logs the WebMCP tool call in the Inspector, and drops 2 live 3D flags across all connected clients.

### Phase 6 — End-to-End Verification & Cloudflare Live Deploy (~20 min)
- Run full `bun run typecheck`, `bun run test`, and `bun run build`.
- Verify live Playwright browser test across two simultaneous contexts (`/` + `/unirse` + `/productor`) confirming real-time WebSocket sync, 3D canvas render without WebGL errors, and declarative WebMCP attributes on DOM `<form>` nodes.
- Deploy live via `bunx wrangler login` (or `CLOUDFLARE_API_TOKEN`) + `bun run deploy` (`wrangler deploy`), smoke-test from a real mobile phone scanning the projector QR over cellular data, and paste the live `https://surko.<subdomain>.workers.dev` URL into Section 9 of [FICHA TÉCNICA - SURKO.docx](../deliverables/FICHA%20T%C3%89CNICA%20-%20SURKO.docx).

---

## 5. Pre-Deployment Checklist for the Team
1. Run `bunx wrangler login` (or export `CLOUDFLARE_API_TOKEN`) on the Cloudflare account where **Surko** will live (Workers Free plan supports SQLite Durable Objects + Workers AI free daily neurons).
2. Set a custom presenter PIN if desired (`bunx wrangler secret put PRESENTER_PIN`) so audience members cannot access `/productor`.
3. Do one dry-run QR scan with 2–3 team phones over venue Wi-Fi/4G, then tap **Reiniciar Campaña** in `/productor` right before walking on stage.
4. Copy the live deployed URL (and optional demo screenshot/video link) into the 4 `[POR COMPLETAR]` slots in Section 9 of [FICHA TÉCNICA - SURKO.docx](../deliverables/FICHA%20T%C3%89CNICA%20-%20SURKO.docx).
