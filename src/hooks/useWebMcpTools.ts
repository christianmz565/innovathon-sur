import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  MAX_SURCOS_PER_ADOPTION,
  type CameraPresetId,
} from "../../shared/config";
import {
  assertNever,
  MAX_CAMPAIGN_DAYS,
  type CropType,
  type PadrinoType,
} from "../../shared/domain";
import {
  WebMcpToolCallSchema,
  type CampanaStateSnapshot,
  type WebMcpToolCall,
} from "../../shared/protocol";
import type { WebMcpToolDefinition } from "../types/webmcp";
import type { DemoMode } from "./useLocalSandbox";

export type WebMcpAvailability = "native-browser" | "surko-inspector";
export type ToolInvocationSource = "voice" | "text" | "browser-agent" | "inspector";

export interface WebMcpCallLogEntry {
  readonly id: string;
  readonly timestamp: number;
  readonly source: ToolInvocationSource;
  readonly toolName: WebMcpToolCall["toolName"];
  readonly args: Record<string, unknown>;
  readonly status: "running" | "success" | "error";
  readonly result?: unknown;
  readonly errorMessage?: string;
}

export interface AdoptFormAutofillArgs {
  readonly padrinoName: string;
  readonly padrinoType: PadrinoType;
  readonly crop: CropType;
  readonly quantity: number;
  readonly puntoRecojoId?: string;
}

interface UseWebMcpToolsOptions {
  readonly mode: DemoMode;
  readonly snapshot: CampanaStateSnapshot | null;
  readonly presenterPin: string | null;
  readonly onAutofillAndAdopt: (args: AdoptFormAutofillArgs) => Promise<unknown>;
  readonly onTriggerHito: (stage: 1 | 2 | 3) => Promise<CampanaStateSnapshot>;
  readonly onSetDay: (day: number) => Promise<CampanaStateSnapshot>;
  readonly onToggleWeatherStress: (active: boolean) => Promise<CampanaStateSnapshot>;
  readonly onFocusCamera: (preset: CameraPresetId) => void;
  readonly onInspectEconomics?: () => void;
  readonly onInspectCustodia?: () => void;
}

export interface WebMcpToolMetadata {
  readonly name: WebMcpToolCall["toolName"];
  readonly description: string;
  readonly inputSchema: Record<string, unknown>;
}

const TOOL_CATALOG: readonly WebMcpToolMetadata[] = [
  {
    name: "adoptar_surco",
    description:
      "Autocompleta el formulario declarativo y adopta uno o más Surcos precosecha en la Campaña de Surko.",
    inputSchema: {
      type: "object",
      properties: {
        padrinoName: { type: "string", description: "Nombre del restaurante o familia Padrino" },
        padrinoType: { type: "string", enum: ["B2B", "B2C"] },
        crop: { type: "string", enum: ["AJO", "ARROZ", "MIXTA"] },
        quantity: { type: "integer", minimum: 1, maximum: MAX_SURCOS_PER_ADOPTION },
        puntoRecojoId: { type: "string", description: "ID del Punto de Recojo aliado (opcional)" },
      },
      required: ["padrinoName", "padrinoType", "crop", "quantity"],
    },
  },
  {
    name: "registrar_hito",
    description:
      "Registra Hito 1 (Siembra 40%), Hito 2 (Brotación GPS 30%) o Hito 3 (Cosecha 30%) liberando custodia.",
    inputSchema: {
      type: "object",
      properties: {
        stage: { type: "integer", enum: [1, 2, 3] },
      },
      required: ["stage"],
    },
  },
  {
    name: "mover_linea_tiempo",
    description: "Mueve el gemelo digital 3D a un día específico de la Campaña (0 a 120).",
    inputSchema: {
      type: "object",
      properties: {
        day: { type: "integer", minimum: 0, maximum: MAX_CAMPAIGN_DAYS },
      },
      required: ["day"],
    },
  },
  {
    name: "simular_estres_hidrico",
    description:
      "Activa o desactiva estrés hídrico en Cocachacra para demostrar el Fondo de Respaldo del 15%.",
    inputSchema: {
      type: "object",
      properties: {
        active: { type: "boolean" },
      },
      required: ["active"],
    },
  },
  {
    name: "enfocar_camara",
    description:
      "Mueve la cámara 3D a una vista del Valle de Tambo: valle, parcela, reserva (Fondo 15%) o logistica (camión).",
    inputSchema: {
      type: "object",
      properties: {
        preset: { type: "string", enum: ["valle", "parcela", "reserva", "logistica"] },
      },
      required: ["preset"],
    },
  },
  {
    name: "consultar_economia_campana",
    description:
      "Devuelve en vivo GMV, ingreso 70% del Productor vs. acopiador, ahorro del Padrino, custodia y kilos garantizados.",
    inputSchema: {
      type: "object",
      properties: {},
    },
  },
];

export function useWebMcpTools(options: UseWebMcpToolsOptions) {
  const [toolCallLog, setToolCallLog] = useState<readonly WebMcpCallLogEntry[]>([]);
  const optionsRef = useRef(options);
  optionsRef.current = options;

  const availability: WebMcpAvailability = useMemo(() => {
    if (
      typeof document !== "undefined" &&
      "modelContext" in document &&
      typeof document.modelContext?.registerTool === "function"
    ) {
      return "native-browser";
    }
    return "surko-inspector";
  }, []);

  const executeTool = useCallback(
    async (
      toolCall: WebMcpToolCall,
      source: ToolInvocationSource,
    ): Promise<unknown> => {
      const entryId = `mcp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const entry: WebMcpCallLogEntry = {
        id: entryId,
        timestamp: Date.now(),
        source,
        toolName: toolCall.toolName,
        args: toolCall.args as Record<string, unknown>,
        status: "running",
      };
      setToolCallLog((prev) => [entry, ...prev].slice(0, 18));

      const current = optionsRef.current;

      try {
        let result: unknown;
        switch (toolCall.toolName) {
          case "adoptar_surco": {
            result = await current.onAutofillAndAdopt(toolCall.args);
            break;
          }
          case "registrar_hito": {
            if (current.mode === "live" && !current.presenterPin) {
              throw new Error(
                "Activa 'Explorar Local' o ingresa el PIN de Productor para registrar Hitos.",
              );
            }
            const nextState = await current.onTriggerHito(toolCall.args.stage);
            current.onInspectCustodia?.();
            result = {
              mode: current.mode,
              hitoStage: nextState.hitoStage,
              day: nextState.day,
              escrowReleasedPen: nextState.economics.escrowReleasedPen,
            };
            break;
          }
          case "mover_linea_tiempo": {
            if (current.mode === "live" && !current.presenterPin) {
              throw new Error(
                "Activa 'Explorar Local' o ingresa el PIN de Productor para mover la línea de tiempo.",
              );
            }
            const nextState = await current.onSetDay(toolCall.args.day);
            result = { mode: current.mode, day: nextState.day, hitoStage: nextState.hitoStage };
            break;
          }
          case "simular_estres_hidrico": {
            if (current.mode === "live" && !current.presenterPin) {
              throw new Error(
                "Activa 'Explorar Local' o ingresa el PIN de Productor para controlar Estrés Hídrico.",
              );
            }
            const nextState = await current.onToggleWeatherStress(toolCall.args.active);
            current.onInspectCustodia?.();
            result = {
              mode: current.mode,
              weatherStress: nextState.weatherStress,
              stressedSurcoCount: nextState.economics.stressedSurcoCount,
              reserveCompensatedKg: nextState.economics.reserveCompensatedKg,
              lostKgForPadrinos: nextState.economics.lostKgForPadrinos,
            };
            break;
          }
          case "enfocar_camara": {
            current.onFocusCamera(toolCall.args.preset);
            result = { focusedPreset: toolCall.args.preset };
            break;
          }
          case "consultar_economia_campana": {
            if (!current.snapshot) {
              throw new Error("Aún sincronizando el estado en vivo de la Campaña.");
            }
            current.onInspectEconomics?.();
            result = {
              mode: current.mode,
              day: current.snapshot.day,
              hitoStage: current.snapshot.hitoStage,
              weatherStress: current.snapshot.weatherStress,
              ...current.snapshot.economics,
            };
            break;
          }
          default:
            assertNever(toolCall);
        }

        setToolCallLog((prev) =>
          prev.map((item) =>
            item.id === entryId ? { ...item, status: "success", result } : item,
          ),
        );
        return result;
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : "Error ejecutando herramienta WebMCP.";
        setToolCallLog((prev) =>
          prev.map((item) =>
            item.id === entryId
              ? { ...item, status: "error", errorMessage }
              : item,
          ),
        );
        throw error;
      }
    },
    [],
  );

  useEffect(() => {
    if (availability !== "native-browser" || !document.modelContext) {
      return;
    }

    const modelContext = document.modelContext;
    const registeredNames: string[] = [];

    for (const meta of TOOL_CATALOG) {
      const def: WebMcpToolDefinition = {
        name: meta.name,
        description: meta.description,
        inputSchema: meta.inputSchema,
        execute: async (rawArgs) => {
          const parsed = WebMcpToolCallSchema.safeParse({
            toolName: meta.name,
            args: rawArgs ?? {},
          });
          if (!parsed.success) {
            throw new Error(
              `Argumentos WebMCP inválidos para ${meta.name}: ${parsed.error.issues[0]?.message ?? "esquema incorrecto"}`,
            );
          }
          return executeTool(parsed.data, "browser-agent");
        },
      };
      modelContext.registerTool(def);
      registeredNames.push(meta.name);
    }

    return () => {
      for (const name of registeredNames) {
        modelContext.unregisterTool?.(name);
      }
    };
  }, [availability, executeTool]);

  return {
    availability,
    toolCatalog: TOOL_CATALOG,
    toolCallLog,
    executeTool,
  };
}
