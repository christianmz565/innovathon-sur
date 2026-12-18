# Cloudflare SQLite Durable Objects and Workers AI Routed via W3C WebMCP

Surko runs as a single Cloudflare Worker serving three synchronized views (`/`, `/unirse`, `/productor`) backed by one SQLite-backed Durable Object (`CampanaRoom`) using WebSocket Hibernation, with voice commands transcribed and routed by Cloudflare Workers AI (`@cf/openai/whisper` + JSON LLM) directly into W3C WebMCP (`document.modelContext` + declarative HTML form attributes) tools. This delivers sub-100ms live auditorium multiplayer without external WebSocket infrastructure or third-party AI API keys, while making WebMCP form autofill visibly demonstrable on stage.

## Considered Options

- **Offline client-only mock:** Eliminates network dependency, but sacrifices the live audience QR-adoption spectacle that distinguishes the pitch.
- **Browser-only Web Speech API + regex:** Avoids Workers AI usage, but breaks on non-Chrome mobile browsers and handles natural Peruvian Spanish poorly.
- **External backend + third-party LLM API:** Requires extra hosting, billing keys, and latency hops unnecessary when Cloudflare Workers Free includes SQLite Durable Objects and Workers AI.
