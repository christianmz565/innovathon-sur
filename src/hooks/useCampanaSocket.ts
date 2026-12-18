import { useCallback, useEffect, useRef, useState } from "react";
import {
  API_ROUTES,
  DEFAULT_ROOM_ID,
  WS_HEARTBEAT_INTERVAL_MS,
  WS_RECONNECT_BASE_MS,
  WS_RECONNECT_MAX_MS,
} from "../../shared/config";
import {
  assertNever,
  type CropType,
  type PadrinoType,
} from "../../shared/domain";
import {
  ServerMessageSchema,
  type CampanaStateSnapshot,
  type ClientAction,
  type ServerMessage,
} from "../../shared/protocol";

export type WsConnectionStatus = "connecting" | "open" | "reconnecting" | "error";

export interface LiveAdoptionBanner {
  readonly id: string;
  readonly padrinoName: string;
  readonly padrinoType: PadrinoType;
  readonly crop: CropType;
  readonly adoptedCodes: readonly string[];
  readonly receivedAt: number;
  readonly isLocalSandbox?: boolean;
}

export interface AdoptSurcoInput {
  readonly padrinoName: string;
  readonly padrinoType: PadrinoType;
  readonly crop: CropType;
  readonly quantity: number;
  readonly preferredSurcoCode?: string;
  readonly puntoRecojoId?: string;
}

export interface AdoptSurcoResult {
  readonly adoptedCodes: readonly string[];
  readonly state: CampanaStateSnapshot;
}

interface PendingRequest {
  readonly resolve: (msg: ServerMessage) => void;
  readonly reject: (err: Error) => void;
  readonly timeoutId: number;
}

function createRequestId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `req-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function useCampanaSocket(roomId: string = DEFAULT_ROOM_ID) {
  const [snapshot, setSnapshot] = useState<CampanaStateSnapshot | null>(null);
  const [connectionStatus, setConnectionStatus] =
    useState<WsConnectionStatus>("connecting");
  const [lastError, setLastError] = useState<string | null>(null);
  const [freshAdoptionCodes, setFreshAdoptionCodes] = useState<ReadonlySet<string>>(
    () => new Set(),
  );
  const [latestAdoption, setLatestAdoption] = useState<LiveAdoptionBanner | null>(null);

  const socketRef = useRef<WebSocket | null>(null);
  const pendingRef = useRef<Map<string, PendingRequest>>(new Map());
  const reconnectAttemptRef = useRef(0);
  const reconnectTimerRef = useRef<number | null>(null);
  const heartbeatTimerRef = useRef<number | null>(null);
  const disposedRef = useRef(false);

  const resolvePending = useCallback((requestId: string, msg: ServerMessage) => {
    const entry = pendingRef.current.get(requestId);
    if (!entry) {
      return;
    }
    window.clearTimeout(entry.timeoutId);
    pendingRef.current.delete(requestId);
    if (msg.type === "ERROR") {
      entry.reject(new Error(msg.message));
      return;
    }
    entry.resolve(msg);
  }, []);

  const markFreshAdoptions = useCallback((codes: readonly string[]) => {
    setFreshAdoptionCodes((prev) => {
      const next = new Set(prev);
      for (const code of codes) {
        next.add(code);
      }
      return next;
    });

    window.setTimeout(() => {
      setFreshAdoptionCodes((prev) => {
        const next = new Set(prev);
        for (const code of codes) {
          next.delete(code);
        }
        return next;
      });
    }, 5500);
  }, []);

  useEffect(() => {
    disposedRef.current = false;

    const clearTimers = () => {
      if (reconnectTimerRef.current !== null) {
        window.clearTimeout(reconnectTimerRef.current);
        reconnectTimerRef.current = null;
      }
      if (heartbeatTimerRef.current !== null) {
        window.clearInterval(heartbeatTimerRef.current);
        heartbeatTimerRef.current = null;
      }
    };

    const connect = () => {
      if (disposedRef.current) {
        return;
      }
      clearTimers();

      const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
      const wsUrl = `${protocol}//${window.location.host}${API_ROUTES.roomWs(roomId)}`;
      setConnectionStatus(reconnectAttemptRef.current === 0 ? "connecting" : "reconnecting");

      const ws = new WebSocket(wsUrl);
      socketRef.current = ws;

      ws.addEventListener("open", () => {
        reconnectAttemptRef.current = 0;
        setConnectionStatus("open");
        setLastError(null);
        heartbeatTimerRef.current = window.setInterval(() => {
          if (ws.readyState === WebSocket.OPEN) {
            ws.send("ping");
          }
        }, WS_HEARTBEAT_INTERVAL_MS);
      });

      ws.addEventListener("message", (event) => {
        if (event.data === "pong") {
          return;
        }
        if (typeof event.data !== "string") {
          setLastError("Mensaje binario inesperado del servidor.");
          return;
        }
        let raw: unknown;
        try {
          raw = JSON.parse(event.data);
        } catch {
          setLastError("Respuesta JSON malformada desde CampanaRoom.");
          return;
        }

        const parsed = ServerMessageSchema.safeParse(raw);
        if (!parsed.success) {
          setLastError("Esquema de mensaje WebSocket inválido.");
          return;
        }

        const msg = parsed.data;
        switch (msg.type) {
          case "SNAPSHOT": {
            setSnapshot(msg.state);
            setLastError(null);
            return;
          }
          case "SURCO_ADOPTED": {
            setSnapshot(msg.state);
            markFreshAdoptions(msg.adoptedCodes);
            setLatestAdoption({
              id: msg.requestId,
              padrinoName: msg.padrinoName,
              padrinoType: msg.padrinoType,
              crop: msg.crop,
              adoptedCodes: msg.adoptedCodes,
              receivedAt: Date.now(),
            });
            resolvePending(msg.requestId, msg);
            return;
          }
          case "STATE_UPDATED": {
            setSnapshot(msg.state);
            resolvePending(msg.requestId, msg);
            return;
          }
          case "PRESENCE_UPDATED": {
            setSnapshot((prev) =>
              prev ? { ...prev, connectedClients: msg.connectedClients } : prev,
            );
            return;
          }
          case "PIN_VERIFIED": {
            resolvePending(msg.requestId, msg);
            return;
          }
          case "ERROR": {
            setLastError(msg.message);
            if (msg.requestId) {
              resolvePending(msg.requestId, msg);
            }
            return;
          }
          default:
            assertNever(msg);
        }
      });

      ws.addEventListener("error", () => {
        setConnectionStatus("error");
        setLastError("Error de conexión WebSocket con Cloudflare Durable Object.");
      });

      ws.addEventListener("close", () => {
        clearTimers();
        for (const [id, entry] of pendingRef.current.entries()) {
          window.clearTimeout(entry.timeoutId);
          entry.reject(new Error("La conexión WebSocket se cerró antes de confirmar la operación."));
          pendingRef.current.delete(id);
        }

        if (disposedRef.current) {
          return;
        }
        const delay = Math.min(
          WS_RECONNECT_MAX_MS,
          WS_RECONNECT_BASE_MS * Math.pow(1.6, reconnectAttemptRef.current),
        );
        reconnectAttemptRef.current += 1;
        setConnectionStatus("reconnecting");
        reconnectTimerRef.current = window.setTimeout(connect, delay);
      });
    };

    connect();

    return () => {
      disposedRef.current = true;
      clearTimers();
      if (socketRef.current) {
        socketRef.current.close(1000, "Component unmounted");
        socketRef.current = null;
      }
    };
  }, [markFreshAdoptions, resolvePending, roomId]);

  const sendAction = useCallback((action: ClientAction): Promise<ServerMessage> => {
    return new Promise((resolve, reject) => {
      const ws = socketRef.current;
      if (!ws || ws.readyState !== WebSocket.OPEN) {
        reject(new Error("Sin conexión en tiempo real con la Campaña. Espera a reconectar."));
        return;
      }

      const timeoutId = window.setTimeout(() => {
        pendingRef.current.delete(action.requestId);
        reject(new Error("Tiempo de espera agotado al sincronizar con CampanaRoom."));
      }, 10_000);

      pendingRef.current.set(action.requestId, { resolve, reject, timeoutId });
      ws.send(JSON.stringify(action));
    });
  }, []);

  const adoptSurco = useCallback(
    async (input: AdoptSurcoInput): Promise<AdoptSurcoResult> => {
      const requestId = createRequestId();
      const response = await sendAction({
        type: "ADOPT_SURCO",
        requestId,
        padrinoName: input.padrinoName,
        padrinoType: input.padrinoType,
        crop: input.crop,
        quantity: input.quantity,
        preferredSurcoCode: input.preferredSurcoCode,
        puntoRecojoId: input.puntoRecojoId,
      });

      if (response.type !== "SURCO_ADOPTED") {
        throw new Error("Respuesta inesperada del servidor al adoptar Surco.");
      }

      return {
        adoptedCodes: response.adoptedCodes,
        state: response.state,
      };
    },
    [sendAction],
  );

  const verifyPin = useCallback(
    async (pin: string): Promise<true> => {
      const requestId = createRequestId();
      const response = await sendAction({
        type: "VERIFY_PIN",
        requestId,
        pin,
      });
      if (response.type !== "PIN_VERIFIED") {
        throw new Error("No se pudo validar el PIN de Productor.");
      }
      return true;
    },
    [sendAction],
  );

  const triggerHito = useCallback(
    async (stage: 1 | 2 | 3, pin: string): Promise<CampanaStateSnapshot> => {
      const requestId = createRequestId();
      const response = await sendAction({
        type: "TRIGGER_HITO",
        requestId,
        stage,
        pin,
      });
      if (response.type !== "STATE_UPDATED") {
        throw new Error("Respuesta inesperada al registrar Hito.");
      }
      return response.state;
    },
    [sendAction],
  );

  const setDay = useCallback(
    async (day: number, pin: string): Promise<CampanaStateSnapshot> => {
      const requestId = createRequestId();
      const response = await sendAction({
        type: "SET_DAY",
        requestId,
        day,
        pin,
      });
      if (response.type !== "STATE_UPDATED") {
        throw new Error("Respuesta inesperada al cambiar día de Campaña.");
      }
      return response.state;
    },
    [sendAction],
  );

  const toggleWeatherStress = useCallback(
    async (active: boolean, pin: string): Promise<CampanaStateSnapshot> => {
      const requestId = createRequestId();
      const response = await sendAction({
        type: "TOGGLE_WEATHER_STRESS",
        requestId,
        active,
        pin,
      });
      if (response.type !== "STATE_UPDATED") {
        throw new Error("Respuesta inesperada al actualizar Estrés Hídrico.");
      }
      return response.state;
    },
    [sendAction],
  );

  const resetRoom = useCallback(
    async (pin: string): Promise<CampanaStateSnapshot> => {
      const requestId = createRequestId();
      const response = await sendAction({
        type: "RESET_ROOM",
        requestId,
        pin,
      });
      if (response.type !== "STATE_UPDATED") {
        throw new Error("Respuesta inesperada al reiniciar la Campaña.");
      }
      return response.state;
    },
    [sendAction],
  );

  return {
    snapshot,
    connectionStatus,
    lastError,
    freshAdoptionCodes,
    latestAdoption,
    dismissLatestAdoption: () => setLatestAdoption(null),
    adoptSurco,
    verifyPin,
    triggerHito,
    setDay,
    toggleWeatherStress,
    resetRoom,
  };
}
