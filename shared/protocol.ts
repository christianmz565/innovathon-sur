import { z } from "zod";
import { MAX_SURCOS_PER_ADOPTION } from "./config";
import { MAX_CAMPAIGN_DAYS } from "./domain";

export const CropTypeSchema = z.enum(["AJO", "ARROZ", "MIXTA"]);
export const PadrinoTypeSchema = z.enum(["B2B", "B2C"]);
export const CameraPresetSchema = z.enum(["valle", "parcela", "reserva", "logistica"]);
export const HitoStageSchema = z.union([
  z.literal(0),
  z.literal(1),
  z.literal(2),
  z.literal(3),
]);
export const TriggerableHitoStageSchema = z.union([
  z.literal(1),
  z.literal(2),
  z.literal(3),
]);
export const SurcoKindSchema = z.enum(["ADOPTABLE", "RESERVE"]);
export const SurcoStatusSchema = z.enum(["OPEN", "ADOPTED", "RESERVE"]);

export const HitoTimestampsSchema = z.object({
  hito1At: z.number().int().nullable(),
  hito2At: z.number().int().nullable(),
  hito3At: z.number().int().nullable(),
});

export const SurcoRecordSchema = z.object({
  code: z.string().min(4).max(8),
  rowIdx: z.number().int().min(0),
  colIdx: z.number().int().min(0),
  kind: SurcoKindSchema,
  status: SurcoStatusSchema,
  zoneCrop: CropTypeSchema,
  padrinoName: z.string().nullable(),
  padrinoType: PadrinoTypeSchema.nullable(),
  crop: CropTypeSchema.nullable(),
  puntoRecojoId: z.string().nullable(),
  pricePen: z.number().nonnegative(),
  guaranteedKg: z.number().nonnegative(),
  stressed: z.boolean(),
  adoptedAt: z.number().int().nullable(),
});

const CropCountRecordSchema = z.object({
  AJO: z.number().int().nonnegative(),
  ARROZ: z.number().int().nonnegative(),
  MIXTA: z.number().int().nonnegative(),
});

export const CampanaEconomicsSchema = z.object({
  adoptedCount: z.number().int().nonnegative(),
  openCount: z.number().int().nonnegative(),
  reserveCount: z.number().int().nonnegative(),
  reserveRatioPct: z.number().nonnegative(),
  reserveCapacityKg: z.number().nonnegative(),
  reserveUtilizationPct: z.number().min(0).max(100),
  minViableReached: z.boolean(),
  gmvPen: z.number().nonnegative(),
  productorTotalPen: z.number().nonnegative(),
  logisticaTotalPen: z.number().nonnegative(),
  surkoTotalPen: z.number().nonnegative(),
  acopiadorBaselinePen: z.number().nonnegative(),
  productorGainPen: z.number(),
  productorGainPct: z.number(),
  padrinoMarketValuePen: z.number().nonnegative(),
  padrinoSavingsPen: z.number(),
  consolidatedFreightPen: z.number().nonnegative(),
  doorCourierBaselinePen: z.number().nonnegative(),
  freightSavingsPct: z.number(),
  truckCapacityKg: z.number().positive(),
  truckLoadPct: z.number().min(0).max(100),
  committedAreaM2: z.number().nonnegative(),
  totalQuadrantAreaM2: z.number().positive(),
  escrowReleasedRatio: z.number().min(0).max(1),
  escrowReleasedPen: z.number().nonnegative(),
  escrowRemainingPen: z.number().nonnegative(),
  hito1TotalPen: z.number().nonnegative(),
  hito1ValeInsumosPen: z.number().nonnegative(),
  hito1CashPen: z.number().nonnegative(),
  hito2TotalPen: z.number().nonnegative(),
  hito3TotalPen: z.number().nonnegative(),
  totalGuaranteedKg: z.number().nonnegative(),
  stressedSurcoCount: z.number().int().nonnegative(),
  reserveCompensatedKg: z.number().nonnegative(),
  lostKgForPadrinos: z.number().nonnegative(),
  openByCrop: CropCountRecordSchema,
  adoptedByCrop: CropCountRecordSchema,
});

export const CampanaStateSnapshotSchema = z.object({
  roomId: z.string().min(1),
  day: z.number().int().min(0).max(MAX_CAMPAIGN_DAYS),
  hitoStage: HitoStageSchema,
  hitoTimestamps: HitoTimestampsSchema,
  weatherStress: z.boolean(),
  updatedAt: z.number().int(),
  connectedClients: z.number().int().nonnegative(),
  surcos: z.array(SurcoRecordSchema),
  economics: CampanaEconomicsSchema,
});

export type CampanaStateSnapshot = z.infer<typeof CampanaStateSnapshotSchema>;

export const ClientActionSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("ADOPT_SURCO"),
    requestId: z.string().min(1).max(64),
    padrinoName: z.string().trim().min(2).max(48),
    padrinoType: PadrinoTypeSchema,
    crop: CropTypeSchema,
    quantity: z.number().int().min(1).max(MAX_SURCOS_PER_ADOPTION),
    preferredSurcoCode: z.string().regex(/^S-\d{3}$/).optional(),
    puntoRecojoId: z.string().min(2).max(48).optional(),
  }),
  z.object({
    type: z.literal("SET_DAY"),
    requestId: z.string().min(1).max(64),
    day: z.number().int().min(0).max(MAX_CAMPAIGN_DAYS),
    pin: z.string().min(1).max(32),
  }),
  z.object({
    type: z.literal("TRIGGER_HITO"),
    requestId: z.string().min(1).max(64),
    stage: TriggerableHitoStageSchema,
    pin: z.string().min(1).max(32),
  }),
  z.object({
    type: z.literal("TOGGLE_WEATHER_STRESS"),
    requestId: z.string().min(1).max(64),
    active: z.boolean(),
    pin: z.string().min(1).max(32),
  }),
  z.object({
    type: z.literal("RESET_ROOM"),
    requestId: z.string().min(1).max(64),
    pin: z.string().min(1).max(32),
  }),
  z.object({
    type: z.literal("VERIFY_PIN"),
    requestId: z.string().min(1).max(64),
    pin: z.string().min(1).max(32),
  }),
]);

export type ClientAction = z.infer<typeof ClientActionSchema>;

export const ServerErrorCodeSchema = z.enum([
  "INVALID_MESSAGE",
  "SURCO_UNAVAILABLE",
  "INSUFFICIENT_OPEN_SURCOS",
  "UNAUTHORIZED_PIN",
  "INTERNAL_ERROR",
]);

export type ServerErrorCode = z.infer<typeof ServerErrorCodeSchema>;

export const StateUpdateReasonSchema = z.enum([
  "DAY_CHANGED",
  "HITO_TRIGGERED",
  "WEATHER_STRESS_TOGGLED",
  "ROOM_RESET",
]);

export type StateUpdateReason = z.infer<typeof StateUpdateReasonSchema>;

export const ServerMessageSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("SNAPSHOT"),
    state: CampanaStateSnapshotSchema,
  }),
  z.object({
    type: z.literal("SURCO_ADOPTED"),
    requestId: z.string(),
    padrinoName: z.string(),
    padrinoType: PadrinoTypeSchema,
    crop: CropTypeSchema,
    adoptedCodes: z.array(z.string()),
    state: CampanaStateSnapshotSchema,
  }),
  z.object({
    type: z.literal("STATE_UPDATED"),
    requestId: z.string(),
    reason: StateUpdateReasonSchema,
    state: CampanaStateSnapshotSchema,
  }),
  z.object({
    type: z.literal("PRESENCE_UPDATED"),
    connectedClients: z.number().int().nonnegative(),
  }),
  z.object({
    type: z.literal("PIN_VERIFIED"),
    requestId: z.string(),
    valid: z.literal(true),
  }),
  z.object({
    type: z.literal("ERROR"),
    requestId: z.string().optional(),
    code: ServerErrorCodeSchema,
    message: z.string(),
  }),
]);

export type ServerMessage = z.infer<typeof ServerMessageSchema>;

export const WebMcpToolCallSchema = z.discriminatedUnion("toolName", [
  z.object({
    toolName: z.literal("adoptar_surco"),
    args: z.object({
      padrinoName: z.string().trim().min(2).max(48),
      padrinoType: PadrinoTypeSchema,
      crop: CropTypeSchema,
      quantity: z.number().int().min(1).max(MAX_SURCOS_PER_ADOPTION),
      puntoRecojoId: z.string().min(2).max(48).optional(),
    }),
  }),
  z.object({
    toolName: z.literal("registrar_hito"),
    args: z.object({
      stage: TriggerableHitoStageSchema,
    }),
  }),
  z.object({
    toolName: z.literal("mover_linea_tiempo"),
    args: z.object({
      day: z.number().int().min(0).max(MAX_CAMPAIGN_DAYS),
    }),
  }),
  z.object({
    toolName: z.literal("simular_estres_hidrico"),
    args: z.object({
      active: z.boolean(),
    }),
  }),
  z.object({
    toolName: z.literal("enfocar_camara"),
    args: z.object({
      preset: CameraPresetSchema,
    }),
  }),
  z.object({
    toolName: z.literal("consultar_economia_campana"),
    args: z.object({}),
  }),
]);

export type WebMcpToolCall = z.infer<typeof WebMcpToolCallSchema>;

export const TextCommandRequestSchema = z.object({
  text: z.string().trim().min(2).max(400),
});

export const VoiceCommandResponseSchema = z.object({
  transcript: z.string().min(1),
  source: z.enum(["voice", "text"]),
  toolCall: WebMcpToolCallSchema,
  reasoning: z.string(),
});

export type VoiceCommandResponse = z.infer<typeof VoiceCommandResponseSchema>;

export const ApiErrorResponseSchema = z.object({
  code: z.string(),
  message: z.string(),
  transcript: z.string().optional(),
});
