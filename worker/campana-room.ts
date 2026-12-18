import { DurableObject } from "cloudflare:workers";
import {
  DEFAULT_ROOM_ID,
  findPuntoDeRecojo,
  resolvePuntoDeRecojo,
  WEATHER_STRESS_TARGET_COUNT,
} from "../shared/config";
import {
  assertNever,
  buildInitialSurcoSeed,
  calculateCampanaEconomics,
  CROP_CATALOG,
  HITO_DEFINITIONS,
  TOTAL_TILES,
  type CropType,
  type HitoStage,
  type PadrinoType,
  type SurcoKind,
  type SurcoRecord,
  type SurcoStatus,
} from "../shared/domain";
import {
  ClientActionSchema,
  type CampanaStateSnapshot,
  type ClientAction,
  type ServerErrorCode,
  type ServerMessage,
} from "../shared/protocol";
import type { Env } from "./env";

const SCHEMA_VERSION = 2;

class SurcoActionError extends Error {
  readonly code: ServerErrorCode;

  constructor(code: ServerErrorCode, message: string) {
    super(message);
    this.code = code;
  }
}

type CampanaStateRow = {
  room_id: string;
  schema_version: number;
  day: number;
  hito_stage: number;
  hito1_at: number | null;
  hito2_at: number | null;
  hito3_at: number | null;
  weather_stress: number;
  updated_at: number;
};

type SurcoDbRow = {
  code: string;
  row_idx: number;
  col_idx: number;
  kind: string;
  status: string;
  zone_crop: string;
  padrino_name: string | null;
  padrino_type: string | null;
  crop: string | null;
  punto_recojo_id: string | null;
  price_pen: number;
  guaranteed_kg: number;
  stressed: number;
  adopted_at: number | null;
};

function toHitoStage(value: number): HitoStage {
  switch (value) {
    case 0:
    case 1:
    case 2:
    case 3:
      return value;
    default:
      throw new Error(`Invalid persisted hito_stage: ${value}`);
  }
}

function toSurcoRecord(row: SurcoDbRow): SurcoRecord {
  return {
    code: row.code,
    rowIdx: row.row_idx,
    colIdx: row.col_idx,
    kind: row.kind as SurcoKind,
    status: row.status as SurcoStatus,
    zoneCrop: row.zone_crop as CropType,
    padrinoName: row.padrino_name,
    padrinoType: row.padrino_type as PadrinoType | null,
    crop: row.crop as CropType | null,
    puntoRecojoId: row.punto_recojo_id,
    pricePen: row.price_pen,
    guaranteedKg: row.guaranteed_kg,
    stressed: row.stressed === 1,
    adoptedAt: row.adopted_at,
  };
}

export class CampanaRoom extends DurableObject<Env> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    this.ctx.setWebSocketAutoResponse(
      new WebSocketRequestResponsePair("ping", "pong"),
    );

    this.ctx.blockConcurrencyWhile(async () => {
      this.ensureSchemaAndSeed(DEFAULT_ROOM_ID);
    });
  }

  private hasV2Schema(): boolean {
    const stateCols = this.ctx.storage.sql
      .exec<{ name: string }>("PRAGMA table_info(campana_state)")
      .toArray()
      .map((c) => c.name);
    const surcoCols = this.ctx.storage.sql
      .exec<{ name: string }>("PRAGMA table_info(surcos)")
      .toArray()
      .map((c) => c.name);

    return (
      stateCols.includes("schema_version") &&
      stateCols.includes("hito1_at") &&
      surcoCols.includes("zone_crop") &&
      surcoCols.includes("punto_recojo_id")
    );
  }

  private createV2Schema(): void {
    this.ctx.storage.sql.exec(`
      CREATE TABLE IF NOT EXISTS campana_state (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        room_id TEXT NOT NULL,
        schema_version INTEGER NOT NULL,
        day INTEGER NOT NULL,
        hito_stage INTEGER NOT NULL,
        hito1_at INTEGER,
        hito2_at INTEGER,
        hito3_at INTEGER,
        weather_stress INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS surcos (
        code TEXT PRIMARY KEY,
        row_idx INTEGER NOT NULL,
        col_idx INTEGER NOT NULL,
        kind TEXT NOT NULL,
        status TEXT NOT NULL,
        zone_crop TEXT NOT NULL,
        padrino_name TEXT,
        padrino_type TEXT,
        crop TEXT,
        punto_recojo_id TEXT,
        price_pen REAL NOT NULL,
        guaranteed_kg REAL NOT NULL,
        stressed INTEGER NOT NULL DEFAULT 0,
        adopted_at INTEGER
      );
    `);
  }

  private ensureSchemaAndSeed(roomId: string): void {
    if (!this.hasV2Schema()) {
      this.ctx.storage.transactionSync(() => {
        this.ctx.storage.sql.exec("DROP TABLE IF EXISTS surcos");
        this.ctx.storage.sql.exec("DROP TABLE IF EXISTS campana_state");
        this.createV2Schema();
      });
      this.resetDatabase(roomId);
      return;
    }

    const existingState = this.ctx.storage.sql
      .exec<{ count: number; version: number | null }>(
        "SELECT COUNT(*) AS count, MAX(schema_version) AS version FROM campana_state",
      )
      .one();
    const existingSurcos = this.ctx.storage.sql
      .exec<{ count: number }>("SELECT COUNT(*) AS count FROM surcos")
      .one();

    if (
      existingState.count === 0 ||
      existingState.version !== SCHEMA_VERSION ||
      existingSurcos.count !== TOTAL_TILES
    ) {
      this.resetDatabase(roomId);
    }
  }

  private resetDatabase(roomId: string): void {
    const now = Date.now();
    const seedTiles = buildInitialSurcoSeed(now);

    this.ctx.storage.transactionSync(() => {
      this.ctx.storage.sql.exec("DELETE FROM surcos");
      this.ctx.storage.sql.exec("DELETE FROM campana_state");
      this.ctx.storage.sql.exec(
        `INSERT INTO campana_state (
          id, room_id, schema_version, day, hito_stage,
          hito1_at, hito2_at, hito3_at, weather_stress, updated_at
        ) VALUES (1, ?, ?, 0, 0, NULL, NULL, NULL, 0, ?)`,
        roomId,
        SCHEMA_VERSION,
        now,
      );

      for (const tile of seedTiles) {
        this.ctx.storage.sql.exec(
          `INSERT INTO surcos (
            code, row_idx, col_idx, kind, status, zone_crop,
            padrino_name, padrino_type, crop, punto_recojo_id,
            price_pen, guaranteed_kg, stressed, adopted_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          tile.code,
          tile.rowIdx,
          tile.colIdx,
          tile.kind,
          tile.status,
          tile.zoneCrop,
          tile.padrinoName,
          tile.padrinoType,
          tile.crop,
          tile.puntoRecojoId,
          tile.pricePen,
          tile.guaranteedKg,
          tile.stressed ? 1 : 0,
          tile.adoptedAt,
        );
      }
    });
  }

  private readSnapshot(): CampanaStateSnapshot {
    const stateRow = this.ctx.storage.sql
      .exec<CampanaStateRow>(
        `SELECT room_id, schema_version, day, hito_stage,
                hito1_at, hito2_at, hito3_at, weather_stress, updated_at
         FROM campana_state WHERE id = 1`,
      )
      .one();

    const surcoRows = this.ctx.storage.sql
      .exec<SurcoDbRow>(
        `SELECT code, row_idx, col_idx, kind, status, zone_crop,
                padrino_name, padrino_type, crop, punto_recojo_id,
                price_pen, guaranteed_kg, stressed, adopted_at
         FROM surcos
         ORDER BY row_idx ASC, col_idx ASC`,
      )
      .toArray();

    const surcos = surcoRows.map(toSurcoRecord);
    const hitoStage = toHitoStage(stateRow.hito_stage);
    const weatherStress = stateRow.weather_stress === 1;
    const economics = calculateCampanaEconomics(surcos, hitoStage, weatherStress);

    return {
      roomId: stateRow.room_id,
      day: stateRow.day,
      hitoStage,
      hitoTimestamps: {
        hito1At: stateRow.hito1_at,
        hito2At: stateRow.hito2_at,
        hito3At: stateRow.hito3_at,
      },
      weatherStress,
      updatedAt: stateRow.updated_at,
      connectedClients: this.ctx.getWebSockets().length,
      surcos,
      economics,
    };
  }

  private isValidPin(providedPin: string): boolean {
    const expectedPin = this.env.PRESENTER_PIN;
    if (!expectedPin || providedPin.length !== expectedPin.length) {
      return false;
    }
    let mismatch = 0;
    for (let i = 0; i < expectedPin.length; i += 1) {
      mismatch |= providedPin.charCodeAt(i) ^ expectedPin.charCodeAt(i);
    }
    return mismatch === 0;
  }

  private assertAuthorizedPin(providedPin: string): void {
    if (!this.isValidPin(providedPin)) {
      throw new SurcoActionError(
        "UNAUTHORIZED_PIN",
        "PIN de Productor incorrecto. Verifica el código con el equipo presentador.",
      );
    }
  }

  private sendMessage(ws: WebSocket, message: ServerMessage): void {
    ws.send(JSON.stringify(message));
  }

  private broadcast(message: ServerMessage, exclude?: WebSocket): void {
    const serialized = JSON.stringify(message);
    for (const socket of this.ctx.getWebSockets()) {
      if (exclude && socket === exclude) {
        continue;
      }
      try {
        socket.send(serialized);
      } catch {
        socket.close(1011, "Broken WebSocket client");
      }
    }
  }

  private broadcastPresence(exclude?: WebSocket): void {
    this.broadcast(
      {
        type: "PRESENCE_UPDATED",
        connectedClients: this.ctx.getWebSockets().length,
      },
      exclude,
    );
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    const roomId = request.headers.get("X-Surko-Room-Id") ?? DEFAULT_ROOM_ID;
    this.ensureSchemaAndSeed(roomId);

    if (url.pathname.endsWith("/state")) {
      return Response.json(this.readSnapshot(), {
        headers: { "Cache-Control": "no-store" },
      });
    }

    if (url.pathname.endsWith("/ws")) {
      if (request.headers.get("Upgrade")?.toLowerCase() !== "websocket") {
        return Response.json(
          { code: "UPGRADE_REQUIRED", message: "Se requiere conexión WebSocket." },
          { status: 426 },
        );
      }

      const pair = new WebSocketPair();
      const [client, server] = Object.values(pair) as [WebSocket, WebSocket];
      this.ctx.acceptWebSocket(server);

      this.sendMessage(server, {
        type: "SNAPSHOT",
        state: this.readSnapshot(),
      });
      this.broadcastPresence(server);

      return new Response(null, { status: 101, webSocket: client });
    }

    return Response.json(
      { code: "NOT_FOUND", message: "Ruta de Durable Object no encontrada." },
      { status: 404 },
    );
  }

  async webSocketMessage(ws: WebSocket, rawMessage: string | ArrayBuffer): Promise<void> {
    if (typeof rawMessage !== "string") {
      this.sendMessage(ws, {
        type: "ERROR",
        code: "INVALID_MESSAGE",
        message: "Solo se aceptan mensajes JSON de texto en la sala Surko.",
      });
      return;
    }

    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(rawMessage);
    } catch {
      this.sendMessage(ws, {
        type: "ERROR",
        code: "INVALID_MESSAGE",
        message: "El mensaje WebSocket no es un JSON válido.",
      });
      return;
    }

    const parsedAction = ClientActionSchema.safeParse(parsedJson);
    if (!parsedAction.success) {
      this.sendMessage(ws, {
        type: "ERROR",
        code: "INVALID_MESSAGE",
        message: `Payload inválido: ${parsedAction.error.issues[0]?.message ?? "formato incorrecto"}`,
      });
      return;
    }

    const action = parsedAction.data;
    try {
      this.dispatchAction(ws, action);
    } catch (error) {
      if (error instanceof SurcoActionError) {
        this.sendMessage(ws, {
          type: "ERROR",
          requestId: action.requestId,
          code: error.code,
          message: error.message,
        });
        return;
      }

      const message =
        error instanceof Error ? error.message : "Error interno en CampanaRoom.";
      this.sendMessage(ws, {
        type: "ERROR",
        requestId: action.requestId,
        code: "INTERNAL_ERROR",
        message,
      });
    }
  }

  private dispatchAction(ws: WebSocket, action: ClientAction): void {
    switch (action.type) {
      case "VERIFY_PIN": {
        this.assertAuthorizedPin(action.pin);
        this.sendMessage(ws, {
          type: "PIN_VERIFIED",
          requestId: action.requestId,
          valid: true,
        });
        return;
      }

      case "ADOPT_SURCO": {
        const adoptedCodes = this.adoptSurcosAtomic(
          action.padrinoName,
          action.padrinoType,
          action.crop,
          action.quantity,
          action.preferredSurcoCode,
          action.puntoRecojoId,
        );
        const state = this.readSnapshot();
        this.broadcast({
          type: "SURCO_ADOPTED",
          requestId: action.requestId,
          padrinoName: action.padrinoName,
          padrinoType: action.padrinoType,
          crop: action.crop,
          adoptedCodes,
          state,
        });
        return;
      }

      case "SET_DAY": {
        this.assertAuthorizedPin(action.pin);
        const now = Date.now();
        this.ctx.storage.sql.exec(
          "UPDATE campana_state SET day = ?, updated_at = ? WHERE id = 1",
          action.day,
          now,
        );
        this.broadcast({
          type: "STATE_UPDATED",
          requestId: action.requestId,
          reason: "DAY_CHANGED",
          state: this.readSnapshot(),
        });
        return;
      }

      case "TRIGGER_HITO": {
        this.assertAuthorizedPin(action.pin);
        const now = Date.now();
        const targetDay = HITO_DEFINITIONS[action.stage].targetDay;
        this.ctx.storage.transactionSync(() => {
          const current = this.ctx.storage.sql
            .exec<{
              day: number;
              hito1_at: number | null;
              hito2_at: number | null;
              hito3_at: number | null;
            }>("SELECT day, hito1_at, hito2_at, hito3_at FROM campana_state WHERE id = 1")
            .one();
          const nextDay = Math.max(current.day, targetDay);
          const nextHito1At =
            action.stage >= 1 ? (current.hito1_at ?? now) : current.hito1_at;
          const nextHito2At =
            action.stage >= 2 ? (current.hito2_at ?? now) : current.hito2_at;
          const nextHito3At =
            action.stage >= 3 ? (current.hito3_at ?? now) : current.hito3_at;

          this.ctx.storage.sql.exec(
            `UPDATE campana_state
             SET hito_stage = ?, day = ?, hito1_at = ?, hito2_at = ?, hito3_at = ?, updated_at = ?
             WHERE id = 1`,
            action.stage,
            nextDay,
            nextHito1At,
            nextHito2At,
            nextHito3At,
            now,
          );
        });
        this.broadcast({
          type: "STATE_UPDATED",
          requestId: action.requestId,
          reason: "HITO_TRIGGERED",
          state: this.readSnapshot(),
        });
        return;
      }

      case "TOGGLE_WEATHER_STRESS": {
        this.assertAuthorizedPin(action.pin);
        const now = Date.now();
        this.ctx.storage.transactionSync(() => {
          this.ctx.storage.sql.exec("UPDATE surcos SET stressed = 0");
          if (action.active) {
            const targets = this.ctx.storage.sql
              .exec<{ code: string }>(
                `SELECT code FROM surcos
                 WHERE kind = 'ADOPTABLE' AND status = 'ADOPTED'
                 ORDER BY adopted_at DESC, code ASC
                 LIMIT ?`,
                WEATHER_STRESS_TARGET_COUNT,
              )
              .toArray();
            for (const target of targets) {
              this.ctx.storage.sql.exec(
                "UPDATE surcos SET stressed = 1 WHERE code = ?",
                target.code,
              );
            }
          }
          this.ctx.storage.sql.exec(
            "UPDATE campana_state SET weather_stress = ?, updated_at = ? WHERE id = 1",
            action.active ? 1 : 0,
            now,
          );
        });
        this.broadcast({
          type: "STATE_UPDATED",
          requestId: action.requestId,
          reason: "WEATHER_STRESS_TOGGLED",
          state: this.readSnapshot(),
        });
        return;
      }

      case "RESET_ROOM": {
        this.assertAuthorizedPin(action.pin);
        const current = this.ctx.storage.sql
          .exec<{ room_id: string }>("SELECT room_id FROM campana_state WHERE id = 1")
          .one();
        this.resetDatabase(current.room_id);
        this.broadcast({
          type: "STATE_UPDATED",
          requestId: action.requestId,
          reason: "ROOM_RESET",
          state: this.readSnapshot(),
        });
        return;
      }

      default:
        assertNever(action);
    }
  }

  private adoptSurcosAtomic(
    padrinoName: string,
    padrinoType: PadrinoType,
    crop: CropType,
    quantity: number,
    preferredSurcoCode?: string,
    puntoRecojoId?: string,
  ): string[] {
    const spec = CROP_CATALOG[crop];
    const now = Date.now();

    if (puntoRecojoId && !findPuntoDeRecojo(puntoRecojoId)) {
      throw new SurcoActionError(
        "INVALID_MESSAGE",
        `Punto de Recojo desconocido: ${puntoRecojoId}.`,
      );
    }

    return this.ctx.storage.transactionSync(() => {
      const selectedCodes: string[] = [];

      if (preferredSurcoCode) {
        const preferredRows = this.ctx.storage.sql
          .exec<{ code: string; status: string; kind: string }>(
            "SELECT code, status, kind FROM surcos WHERE code = ?",
            preferredSurcoCode,
          )
          .toArray();

        const preferred = preferredRows[0];
        if (!preferred || preferred.kind !== "ADOPTABLE" || preferred.status !== "OPEN") {
          throw new SurcoActionError(
            "SURCO_UNAVAILABLE",
            `El Surco ${preferredSurcoCode} ya fue adoptado o pertenece al Fondo de Respaldo. Elige otro Surco libre.`,
          );
        }
        selectedCodes.push(preferred.code);
      }

      const remainingNeeded = quantity - selectedCodes.length;
      if (remainingNeeded > 0) {
        const openRows = preferredSurcoCode
          ? this.ctx.storage.sql
              .exec<{ code: string }>(
                `SELECT code FROM surcos
                 WHERE kind = 'ADOPTABLE' AND status = 'OPEN' AND code != ?
                 ORDER BY CASE WHEN zone_crop = ? THEN 0 ELSE 1 END, row_idx ASC, col_idx ASC
                 LIMIT ?`,
                preferredSurcoCode,
                crop,
                remainingNeeded,
              )
              .toArray()
          : this.ctx.storage.sql
              .exec<{ code: string }>(
                `SELECT code FROM surcos
                 WHERE kind = 'ADOPTABLE' AND status = 'OPEN'
                 ORDER BY CASE WHEN zone_crop = ? THEN 0 ELSE 1 END, row_idx ASC, col_idx ASC
                 LIMIT ?`,
                crop,
                remainingNeeded,
              )
              .toArray();

        for (const row of openRows) {
          selectedCodes.push(row.code);
        }
      }

      if (selectedCodes.length < quantity) {
        throw new SurcoActionError(
          "INSUFFICIENT_OPEN_SURCOS",
          `Solo quedan ${selectedCodes.length} Surcos libres en esta Campaña.`,
        );
      }

      const primaryCode = selectedCodes[0]!;
      const resolvedHub = resolvePuntoDeRecojo(puntoRecojoId, primaryCode);

      for (const code of selectedCodes) {
        this.ctx.storage.sql.exec(
          `UPDATE surcos
           SET status = 'ADOPTED',
               padrino_name = ?,
               padrino_type = ?,
               crop = ?,
               punto_recojo_id = ?,
               price_pen = ?,
               guaranteed_kg = ?,
               adopted_at = ?
           WHERE code = ?`,
          padrinoName,
          padrinoType,
          crop,
          resolvedHub.id,
          spec.pricePen,
          spec.guaranteedKg,
          now,
          code,
        );
      }

      this.ctx.storage.sql.exec(
        "UPDATE campana_state SET updated_at = ? WHERE id = 1",
        now,
      );

      return selectedCodes;
    });
  }

  async webSocketClose(
    ws: WebSocket,
    code: number,
    reason: string,
  ): Promise<void> {
    ws.close(code, reason);
    this.broadcastPresence(ws);
  }

  async webSocketError(ws: WebSocket): Promise<void> {
    ws.close(1011, "WebSocket error");
    this.broadcastPresence(ws);
  }
}
