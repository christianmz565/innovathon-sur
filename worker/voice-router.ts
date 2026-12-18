import { z } from "zod";
import {
  findPuntoDeRecojo,
  MAX_AUDIO_BYTES,
  MAX_SURCOS_PER_ADOPTION,
  PUNTOS_DE_RECOJO,
  WHISPER_INITIAL_PROMPT,
  WORKERS_AI_MODELS,
} from "../shared/config";
import { assertNever, MAX_CAMPAIGN_DAYS } from "../shared/domain";
import {
  CameraPresetSchema,
  TextCommandRequestSchema,
  WebMcpToolCallSchema,
  type VoiceCommandResponse,
  type WebMcpToolCall,
} from "../shared/protocol";
import type { Env } from "./env";

const RawLlmIntentSchema = z.object({
  toolName: z.enum([
    "adoptar_surco",
    "registrar_hito",
    "mover_linea_tiempo",
    "simular_estres_hidrico",
    "enfocar_camara",
    "consultar_economia_campana",
    "none",
  ]),
  padrinoName: z.string().nullable().optional(),
  padrinoType: z.enum(["B2B", "B2C"]).nullable().optional(),
  crop: z.enum(["AJO", "ARROZ", "MIXTA"]).nullable().optional(),
  quantity: z.number().int().min(1).max(MAX_SURCOS_PER_ADOPTION).nullable().optional(),
  puntoRecojoId: z.string().nullable().optional(),
  stage: z.number().int().min(1).max(3).nullable().optional(),
  day: z.number().int().min(0).max(MAX_CAMPAIGN_DAYS).nullable().optional(),
  active: z.boolean().nullable().optional(),
  preset: CameraPresetSchema.nullable().optional(),
  reasoning: z.string().min(1),
});

const VALID_HUB_IDS = PUNTOS_DE_RECOJO.map((p) => p.id);

const INTENT_JSON_SCHEMA = {
  type: "object",
  properties: {
    toolName: {
      type: "string",
      enum: [
        "adoptar_surco",
        "registrar_hito",
        "mover_linea_tiempo",
        "simular_estres_hidrico",
        "enfocar_camara",
        "consultar_economia_campana",
        "none",
      ],
    },
    padrinoName: { type: ["string", "null"] },
    padrinoType: { type: ["string", "null"], enum: ["B2B", "B2C", null] },
    crop: { type: ["string", "null"], enum: ["AJO", "ARROZ", "MIXTA", null] },
    quantity: { type: ["integer", "null"], minimum: 1, maximum: MAX_SURCOS_PER_ADOPTION },
    puntoRecojoId: { type: ["string", "null"], enum: [...VALID_HUB_IDS, null] },
    stage: { type: ["integer", "null"], enum: [1, 2, 3, null] },
    day: { type: ["integer", "null"], minimum: 0, maximum: MAX_CAMPAIGN_DAYS },
    active: { type: ["boolean", "null"] },
    preset: { type: ["string", "null"], enum: ["valle", "parcela", "reserva", "logistica", null] },
    reasoning: { type: "string" },
  },
  required: [
    "toolName",
    "padrinoName",
    "padrinoType",
    "crop",
    "quantity",
    "puntoRecojoId",
    "stage",
    "day",
    "active",
    "preset",
    "reasoning",
  ],
  additionalProperties: false,
} as const;

const SYSTEM_PROMPT = `Eres el enrutador de comandos en español peruano de Surko (plataforma agrícola precosecha del Valle de Tambo) conectado al estándar W3C WebMCP.
La transcripción puede venir de un micrófono con pequeños errores fonéticos (ej. "surco"/"zurco", "adopta"/"nocta", "hito"/"ito", "ajo"/"me ajo"); interpreta siempre la intención real.

OBLIGATORIO: Rellena los campos JSON exactos de la herramienta elegida y coloca null en los campos que NO correspondan a esa herramienta. Nunca dejes en null los parámetros requeridos por la herramienta elegida.

Herramientas disponibles:
1. "adoptar_surco": adoptar/reservar/patrocinar Surcos para un Padrino.
   - Campos obligatorios: padrinoName (string), padrinoType ("B2B" para restaurante/cevichería/café/negocio o "B2C" para familia/persona), crop ("AJO"|"ARROZ"|"MIXTA"; default "AJO" si B2B, "MIXTA" si B2C), quantity (entero 1..${MAX_SURCOS_PER_ADOPTION}, default 1).
   - Campo opcional: puntoRecojoId (${VALID_HUB_IDS.join(" | ")} o null si no menciona ciudad/local).

2. "registrar_hito": registrar/activar/liberar Hito 1 (siembra), Hito 2 (brotación/GPS) o Hito 3 (cosecha/entrega).
   - Campo obligatorio: stage (1, 2 o 3).

3. "mover_linea_tiempo": avanzar, retroceder o ver un día específico de la Campaña (0 a ${MAX_CAMPAIGN_DAYS}).
   - Campo obligatorio: day (entero 0..${MAX_CAMPAIGN_DAYS}).

4. "simular_estres_hidrico": activar, simular o desactivar estrés hídrico / sequía / Fondo de Respaldo del 15 %.
   - Campo obligatorio: active (true o false).

5. "enfocar_camara": mover la cámara 3D del Valle de Tambo a una vista específica.
   - Campo obligatorio: preset ("valle" para vista panorámica del Valle de Tambo y cerros, "parcela" para los 200 Surcos, "reserva" para el Fondo de Respaldo 15 % y canal Río Tambo, "logistica" para la casa de chacra, Vales de Insumos y camión consolidado).

6. "consultar_economia_campana": consultar ganancias del Productor, comparación contra acopiador, GMV, Piloto #1 o custodia.

7. "none": solo si el texto no corresponde a ninguna de las 6 herramientas o falta el nombre del Padrino al adoptar.`;

interface WhisperResultShape {
  readonly text?: string;
  readonly transcription_info?: {
    readonly text?: string;
  };
}

interface LlmResultShape {
  readonly response?: unknown;
}

function extractTranscript(raw: unknown): string {
  if (typeof raw === "object" && raw !== null) {
    const typed = raw as WhisperResultShape;
    const direct = typed.text?.trim();
    if (direct) {
      return direct;
    }
    const nested = typed.transcription_info?.text?.trim();
    if (nested) {
      return nested;
    }
  }
  return "";
}

function mapRawIntentToToolCall(
  raw: z.infer<typeof RawLlmIntentSchema>,
): WebMcpToolCall | null {
  switch (raw.toolName) {
    case "none":
      return null;

    case "adoptar_surco": {
      const padrinoName = raw.padrinoName?.trim();
      if (!padrinoName || padrinoName.length < 2) {
        return null;
      }
      const padrinoType = raw.padrinoType ?? "B2B";
      const crop = raw.crop ?? (padrinoType === "B2B" ? "AJO" : "MIXTA");
      const quantity = raw.quantity ?? 1;
      const validHub =
        raw.puntoRecojoId && findPuntoDeRecojo(raw.puntoRecojoId)
          ? raw.puntoRecojoId
          : undefined;
      const candidate = WebMcpToolCallSchema.safeParse({
        toolName: "adoptar_surco",
        args: {
          padrinoName,
          padrinoType,
          crop,
          quantity,
          ...(validHub ? { puntoRecojoId: validHub } : {}),
        },
      });
      return candidate.success ? candidate.data : null;
    }

    case "registrar_hito": {
      if (raw.stage !== 1 && raw.stage !== 2 && raw.stage !== 3) {
        return null;
      }
      return {
        toolName: "registrar_hito",
        args: { stage: raw.stage },
      };
    }

    case "mover_linea_tiempo": {
      if (typeof raw.day !== "number") {
        return null;
      }
      const clampedDay = Math.max(0, Math.min(MAX_CAMPAIGN_DAYS, Math.round(raw.day)));
      return {
        toolName: "mover_linea_tiempo",
        args: { day: clampedDay },
      };
    }

    case "simular_estres_hidrico": {
      if (typeof raw.active !== "boolean") {
        return null;
      }
      return {
        toolName: "simular_estres_hidrico",
        args: { active: raw.active },
      };
    }

    case "enfocar_camara": {
      if (!raw.preset) {
        return null;
      }
      return {
        toolName: "enfocar_camara",
        args: { preset: raw.preset },
      };
    }

    case "consultar_economia_campana": {
      return {
        toolName: "consultar_economia_campana",
        args: {},
      };
    }

    default:
      assertNever(raw.toolName);
  }
}

async function routeSpanishIntentToWebMcp(
  transcript: string,
  source: "voice" | "text",
  env: Env,
): Promise<Response> {
  let llmRaw: unknown;
  try {
    llmRaw = await env.AI.run(
      WORKERS_AI_MODELS.intentLlm as keyof AiModels,
      {
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: transcript },
        ],
        temperature: 0,
        max_tokens: 320,
        response_format: {
          type: "json_schema",
          json_schema: INTENT_JSON_SCHEMA,
        },
      } as never,
    );
  } catch (error) {
    const detail = error instanceof Error ? error.message : "Error de Workers AI.";
    return Response.json(
      {
        code: "WORKERS_AI_LLM_ERROR",
        message: `Workers AI no pudo interpretar el comando: ${detail}`,
        transcript,
      },
      { status: 502 },
    );
  }

  const responsePayload =
    typeof llmRaw === "object" && llmRaw !== null
      ? (llmRaw as LlmResultShape).response
      : undefined;

  let parsedObject: unknown;
  if (typeof responsePayload === "string") {
    try {
      parsedObject = JSON.parse(responsePayload);
    } catch {
      return Response.json(
        {
          code: "INVALID_LLM_JSON",
          message: "La respuesta estructurada de Workers AI no fue JSON válido.",
          transcript,
        },
        { status: 502 },
      );
    }
  } else if (typeof responsePayload === "object" && responsePayload !== null) {
    parsedObject = responsePayload;
  } else {
    return Response.json(
      {
        code: "EMPTY_LLM_RESPONSE",
        message: "Workers AI devolvió una respuesta vacía para el comando.",
        transcript,
      },
      { status: 502 },
    );
  }

  const validatedRaw = RawLlmIntentSchema.safeParse(parsedObject);
  if (!validatedRaw.success) {
    return Response.json(
      {
        code: "INVALID_LLM_SCHEMA",
        message: "Workers AI devolvió un formato fuera del esquema WebMCP.",
        transcript,
      },
      { status: 422 },
    );
  }

  const toolCall = mapRawIntentToToolCall(validatedRaw.data);
  if (!toolCall) {
    return Response.json(
      {
        code: "UNRECOGNIZED_INTENT",
        message: `No se pudo mapear el comando a una herramienta WebMCP: ${validatedRaw.data.reasoning}`,
        transcript,
      },
      { status: 422 },
    );
  }

  const body: VoiceCommandResponse = {
    transcript,
    source,
    toolCall,
    reasoning: validatedRaw.data.reasoning,
  };

  return Response.json(body, { headers: { "Cache-Control": "no-store" } });
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = "";
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    const slice = bytes.subarray(offset, offset + chunkSize);
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

export async function handleVoiceCommand(
  request: Request,
  env: Env,
): Promise<Response> {
  const contentType = request.headers.get("Content-Type") ?? "";
  let audioBuffer: ArrayBuffer;

  if (contentType.includes("multipart/form-data")) {
    const formData = await request.formData();
    const audioField: unknown = formData.get("audio");
    if (
      audioField === null ||
      typeof audioField !== "object" ||
      !("arrayBuffer" in audioField) ||
      typeof (audioField as { arrayBuffer?: unknown }).arrayBuffer !== "function"
    ) {
      return Response.json(
        {
          code: "MISSING_AUDIO",
          message: "No se recibió el archivo de audio en el campo 'audio'.",
        },
        { status: 400 },
      );
    }
    audioBuffer = await (audioField as { arrayBuffer: () => Promise<ArrayBuffer> }).arrayBuffer();
  } else {
    audioBuffer = await request.arrayBuffer();
  }

  if (audioBuffer.byteLength === 0) {
    return Response.json(
      {
        code: "EMPTY_AUDIO",
        message: "La grabación está vacía. Mantén presionado el micrófono y habla claro.",
      },
      { status: 400 },
    );
  }

  if (audioBuffer.byteLength > MAX_AUDIO_BYTES) {
    return Response.json(
      {
        code: "AUDIO_TOO_LARGE",
        message: "El audio excede el límite de 4 MB. Usa un comando breve de 3 a 8 segundos.",
      },
      { status: 413 },
    );
  }

  const base64Audio = arrayBufferToBase64(audioBuffer);
  let whisperRaw: unknown;
  try {
    whisperRaw = await env.AI.run(
      WORKERS_AI_MODELS.whisper as keyof AiModels,
      {
        audio: base64Audio,
        task: "transcribe",
        language: "es",
        initial_prompt: WHISPER_INITIAL_PROMPT,
      } as never,
    );
  } catch (error) {
    const detail = error instanceof Error ? error.message : "Error de transcripción.";
    return Response.json(
      {
        code: "WORKERS_AI_WHISPER_ERROR",
        message: `Workers AI Whisper no pudo transcribir el audio: ${detail}`,
      },
      { status: 502 },
    );
  }

  const transcript = extractTranscript(whisperRaw);
  if (!transcript) {
    return Response.json(
      {
        code: "EMPTY_TRANSCRIPT",
        message: "No se detectó voz reconocible en el audio. Intenta acercarte al micrófono.",
      },
      { status: 422 },
    );
  }

  return routeSpanishIntentToWebMcp(transcript, "voice", env);
}

export async function handleTextCommand(
  request: Request,
  env: Env,
): Promise<Response> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json(
      {
        code: "INVALID_JSON",
        message: "El cuerpo de /api/text-command debe ser JSON válido.",
      },
      { status: 400 },
    );
  }

  const parsed = TextCommandRequestSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      {
        code: "INVALID_TEXT_COMMAND",
        message: "Escribe un comando en español de al menos 2 caracteres.",
      },
      { status: 400 },
    );
  }

  return routeSpanishIntentToWebMcp(parsed.data.text, "text", env);
}
