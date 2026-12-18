import { API_ROUTES, DEFAULT_ROOM_ID } from "../shared/config";
import type { Env } from "./env";
import { handleTextCommand, handleVoiceCommand } from "./voice-router";

export { CampanaRoom } from "./campana-room";

const ROOM_ROUTE_REGEX = /^\/api\/rooms\/([a-zA-Z0-9_-]{1,64})\/(ws|state)$/;

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const { pathname } = url;

    if (pathname === API_ROUTES.health && request.method === "GET") {
      return Response.json(
        {
          ok: true,
          service: "surko",
          defaultRoomId: DEFAULT_ROOM_ID,
          timestamp: Date.now(),
        },
        { headers: { "Cache-Control": "no-store" } },
      );
    }

    if (pathname === API_ROUTES.voiceCommand) {
      if (request.method !== "POST") {
        return Response.json(
          { code: "METHOD_NOT_ALLOWED", message: "Usa POST para /api/voice-command." },
          { status: 405 },
        );
      }
      return handleVoiceCommand(request, env);
    }

    if (pathname === API_ROUTES.textCommand) {
      if (request.method !== "POST") {
        return Response.json(
          { code: "METHOD_NOT_ALLOWED", message: "Usa POST para /api/text-command." },
          { status: 405 },
        );
      }
      return handleTextCommand(request, env);
    }

    const roomMatch = ROOM_ROUTE_REGEX.exec(pathname);
    if (roomMatch) {
      const roomId = roomMatch[1];
      const action = roomMatch[2];
      if (!roomId || !action) {
        return Response.json(
          { code: "INVALID_ROOM", message: "Identificador de sala inválido." },
          { status: 400 },
        );
      }
      const id = env.CAMPANA_ROOM.idFromName(roomId);
      const stub = env.CAMPANA_ROOM.get(id);
      const forwardedHeaders = new Headers(request.headers);
      forwardedHeaders.set("X-Surko-Room-Id", roomId);

      const forwardedRequest = new Request(
        new URL(`/${action}`, request.url),
        {
          method: request.method,
          headers: forwardedHeaders,
        },
      );
      return stub.fetch(forwardedRequest);
    }

    return Response.json(
      { code: "NOT_FOUND", message: `Endpoint API no encontrado: ${pathname}` },
      { status: 404 },
    );
  },
} satisfies ExportedHandler<Env>;
