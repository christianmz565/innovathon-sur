# SURKO — Patrocinio agrícola precosecha con gemelo digital 3D

> **Innovathon Mollendo 2026 · Eje 2 (Reto 4: Conexión entre productores locales y consumidores)**  
> **Prototipo en línea:** https://surko.mistercricro8.top/  
> **Video demostrativo (78 s):** [docs/deliverables/surko-demo.mp4](./docs/deliverables/surko-demo.mp4)

Surko conecta a pequeños **Productores** del Valle de Tambo (Cocachacra, Deán Valdivia y Punta de Bombón, Islay) con restaurantes y familias (**Padrinos**) de Mollendo y Arequipa antes de sembrar. En lugar de vender su cosecha «en verde» a *acopiadores* por falta de efectivo al inicio de la **Campaña**, el **Productor** divide su parcela en **Surcos** georreferenciados que los **Padrinos** adoptan por adelantado.

## Cómo funciona

- **Adopción precosecha por Surcos:** Ajo Napurí B2B (`5 m²`, `5 kg` garantizados a `S/ 55`), Arroz IR43 (`10 m²`, `5 kg` a `S/ 49`) y Canasta Mixta / Papa Única (`4 m²`, `9 kg` a `S/ 49`). El reparto de cada aporte es `70 %` para el **Productor**, `12 %` para flete consolidado y empaque, y `18 %` para operación de Surko.
- **Piso mínimo de 20 Surcos:** La **Campaña** arranca desde `20` **Surcos** adoptados sin exigir el `100 %` completo.
- **Custodia por Hitos (40 / 30 / 30) y Vales de Insumos:** El primer tramo (`40 %`) se entrega al sembrar, con `60 %` en **Vale de Insumos** canjeable en agroveterinarias locales y `40 %` en jornales. Los tramos de brotación (`30 %`, foto y GPS) y cosecha (`30 %`) se liberan en un toque desde el teléfono.
- **Fondo de Respaldo del 15 %:** `30` de los `200` **Surcos** del cuadrante interactivo quedan reservados junto a la acequia madre para cubrir mermas por clima o plagas sin reducir los kilos mínimos de ningún **Padrino**.
- **Puntos de Recojo y Sello de Origen QR:** Un camión consolidado (`~S/ 0.30/kg` frente a `S/ 8` de envío puerta a puerta) reparte a restaurantes aliados en Mollendo y Arequipa, que entregan pedidos vecinos y muestran un **Sello de Origen** QR en mesa.
- **Gemelo 3D, Voz IA y W3C WebMCP:** La parcela cobra vida en Three.js sincronizada por Cloudflare Durable Objects, con comandos de voz en español procesados por Cloudflare Workers AI (`whisper-large-v3-turbo` + `llama-3.3-70b-instruct-fp8-fast`) hacia herramientas declarativas W3C WebMCP.

## Vistas del prototipo en vivo

| Ruta | Uso | URL |
|---|---|---|
| `/` | Proyector 3D en vivo, modo **Explorar Local**, economía, custodia e Inspector WebMCP | https://surko.mistercricro8.top/ |
| `/unirse` | Flujo móvil para **Padrinos** con selector Sector-Zoom por cultivo | https://surko.mistercricro8.top/unirse |
| `/productor` | Control móvil de escenario con PIN (`2026`) para liberar **Hitos** y simular **Estrés Hídrico** | https://surko.mistercricro8.top/productor |
| `/sello/:code` | Tarjeta pública **Sello de Origen** al escanear el QR en mesa (ej. `S-002`) | https://surko.mistercricro8.top/sello/S-002 |

## Entregables y evidencias

- **Ficha técnica completa:** [FICHA TÉCNICA - SURKO.docx](./docs/deliverables/FICHA%20T%C3%89CNICA%20-%20SURKO.docx) · [PDF](./docs/deliverables/FICHA%20T%C3%89CNICA%20-%20SURKO.pdf)
- **8 Lienzos de trabajo:** [Lienzos de trabajo - SURKO.pdf](./docs/deliverables/Lienzos%20de%20trabajo%20-%20SURKO.pdf) · [versión Markdown](./docs/deliverables/lienzos-surko.md) · [PDFs individuales](./docs/deliverables/lienzos/)
- **Video demostrativo locutado:** [surko-demo.mp4](./docs/deliverables/surko-demo.mp4)
- **Capturas de verificación en Playwright:** [docs/deliverables/evidencias/](./docs/deliverables/evidencias/)
- **Documentación técnica y de dominio:** [GLOSSARY.md](./GLOSSARY.md) · [PRODUCT.md](./PRODUCT.md) · [DESIGN.md](./DESIGN.md) · [ADRs](./docs/adr/)

> **Nota sobre validación y proyecciones:** Los datos de precios y rendimientos provienen de fuentes oficiales (DRA Arequipa, MIDAGRI y Agrobanco). No se realizaron entrevistas de campo adicionales durante el evento; el guion preparado para el arranque del Piloto #1 (`0.5 ha`, marzo–junio 2027) está en [validacion-script.md](./docs/deliverables/validacion-script.md). Las cifras del Piloto #1 (`S/ 41,900` GMV) y Año 1 (`S/ 419,000` GMV) corresponden a metas estimadas en la ficha técnica.

## Stack y desarrollo local

- **Frontend:** React 19, TypeScript, Tailwind CSS v4, Three.js (`@react-three/fiber`, `@react-three/drei`), Wouter, Zod.
- **Backend / Edge:** Cloudflare Workers (`@cloudflare/vite-plugin`), Durable Objects con SQLite y WebSocket Hibernation, Cloudflare Workers AI.

```bash
bun install
bun run dev
bun run typecheck
bun run test
bun run build
```

## Equipo Surko (UNSA · Innovathon Mollendo 2026)

- **Niurka Esther Paz Arenas** (`npaza@unsa.edu.pe`) — Administración / Modelo de Negocio, Finanzas y Alianzas
- **Rodrigo Fabricio Layme Salas** (`rlaymes@unsa.edu.pe`) — Tecnología / Arquitectura Cloudflare y Tiempo Real
- **Mariel Alisson Jara Mamani** (`mjarama@unsa.edu.pe`) — Tecnología / Diseño UX-UI y Experiencia Móvil
- **Christian Raul Mestas Zegarra** (`cmestasz@unsa.edu.pe`) — Tecnología / Visualización 3D WebGL e Interacción
- **Alvaro Raul Quispe Condori** (`aquispecondo@unsa.edu.pe`) — Tecnología / Integración IA, Voz y Estándar WebMCP
