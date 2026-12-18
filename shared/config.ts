export const DEFAULT_ROOM_ID = "cocachacra-2026" as const;

export const API_ROUTES = {
  health: "/api/health",
  voiceCommand: "/api/voice-command",
  textCommand: "/api/text-command",
  roomWs: (roomId: string) => `/api/rooms/${encodeURIComponent(roomId)}/ws`,
  roomState: (roomId: string) => `/api/rooms/${encodeURIComponent(roomId)}/state`,
} as const;

export const WORKERS_AI_MODELS = {
  whisper: "@cf/openai/whisper-large-v3-turbo",
  intentLlm: "@cf/meta/llama-3.3-70b-instruct-fp8-fast",
} as const;

export const WHISPER_INITIAL_PROMPT =
  "Surko, Valle de Tambo, Cocachacra, Deán Valdivia, Punta de Bombón, Mollendo, Arequipa, Surco, Surcos, Padrino, Productor, Campaña, Hito, Siembra, Brotación, Cosecha, Fondo de Respaldo, Estrés Hídrico, Vale de Insumos, Punto de Recojo, Sello de Origen, Ajo Napurí, Arroz IR43, Canasta Mixta, Papa Única, Cebichería, Restaurante, Valle completo, parcela, reserva, camión consolidado, logística." as const;

export const WS_RECONNECT_BASE_MS = 1000;
export const WS_RECONNECT_MAX_MS = 8000;
export const WS_HEARTBEAT_INTERVAL_MS = 20_000;
export const WEBMCP_AUTOFILL_STEP_MS = 240;

export const MAX_AUDIO_BYTES = 4 * 1024 * 1024;
export const MAX_SURCOS_PER_ADOPTION = 6;
export const WEATHER_STRESS_TARGET_COUNT = 5;

export const CAMPANA_METADATA = {
  campanaId: DEFAULT_ROOM_ID,
  campanaTitle: "Campaña Otoño 2027 · Cocachacra",
  productorName: "Don Jesús Paredes",
  productorBio:
    "Productor minifundista de tercera generación en Cocachacra (2.5 ha familiares). Compromete 0.5 ha en el Piloto #1 sin hipotecar su tierra ni vender en verde.",
  parcelName: "Parcela Santa Rosa · 0.5 ha Piloto",
  quadrantLabel: "Cuadrante 1 de 4 · 200 Surcos interactivos (de 800 en 0.5 ha)",
  district: "Cocachacra, Valle de Tambo (Islay)",
  gpsCoords: "-17.0884, -71.7731",
  elevationMasl: 70,
  agrovetPartner: "Agroveterinaria San Isidro · Cocachacra",
  agrovetAddress: "Av. Libertad 418, Cocachacra",
  juntaPartner: "Junta de Usuarios del Valle de Tambo",
} as const;

export interface PuntoDeRecojo {
  readonly id: string;
  readonly name: string;
  readonly city: "Mollendo" | "Arequipa";
  readonly address: string;
  readonly distanceKmFromParcel: number;
  readonly routeLeg: string;
}

export const PUNTOS_DE_RECOJO: readonly PuntoDeRecojo[] = [
  {
    id: "mollendo-puerto-bravo",
    name: "Cebichería Puerto Bravo",
    city: "Mollendo",
    address: "Malecón Ratty 312, Mollendo",
    distanceKmFromParcel: 25,
    routeLeg: "Parada 1 · Costa Islay (25 km)",
  },
  {
    id: "mollendo-el-muelle",
    name: "Restaurante El Muelle",
    city: "Mollendo",
    address: "Calle Arequipa 184, Mollendo",
    distanceKmFromParcel: 27,
    routeLeg: "Parada 2 · Centro Mollendo (27 km)",
  },
  {
    id: "arequipa-palomino",
    name: "La Nueva Palomino",
    city: "Arequipa",
    address: "Pasaje Leoncio Prado 122, Yanahuara",
    distanceKmFromParcel: 122,
    routeLeg: "Parada 3 · Arequipa Yanahuara (122 km)",
  },
  {
    id: "arequipa-yanahuara",
    name: "Cebichería La Caleta Sur",
    city: "Arequipa",
    address: "Av. Ejército 710, Cayma",
    distanceKmFromParcel: 125,
    routeLeg: "Parada 4 · Arequipa Cayma (125 km)",
  },
] as const;

export const DEFAULT_PUNTO_RECOJO_ID = PUNTOS_DE_RECOJO[0]!.id;

export function findPuntoDeRecojo(id: string | null | undefined): PuntoDeRecojo | null {
  if (!id) {
    return null;
  }
  return PUNTOS_DE_RECOJO.find((item) => item.id === id) ?? null;
}

export function resolvePuntoDeRecojo(
  puntoRecojoId: string | null | undefined,
  surcoCode: string,
): PuntoDeRecojo {
  const exact = findPuntoDeRecojo(puntoRecojoId);
  if (exact) {
    return exact;
  }
  let hash = 0;
  for (let i = 0; i < surcoCode.length; i += 1) {
    hash = (hash * 31 + surcoCode.charCodeAt(i)) >>> 0;
  }
  const index = hash % PUNTOS_DE_RECOJO.length;
  const chosen = PUNTOS_DE_RECOJO[index];
  if (!chosen) {
    throw new Error(`Invalid Punto de Recojo index: ${index}`);
  }
  return chosen;
}

export type CameraPresetId = "valle" | "parcela" | "reserva" | "logistica";

export interface CameraPresetSpec {
  readonly id: CameraPresetId;
  readonly label: string;
  readonly description: string;
  readonly position: readonly [number, number, number];
  readonly target: readonly [number, number, number];
}

export const CAMERA_PRESETS: Record<CameraPresetId, CameraPresetSpec> = {
  valle: {
    id: "valle",
    label: "Valle",
    description: "Panorámica del Valle de Tambo, Río Tambo, cerros de Islay y parcelas vecinas",
    position: [26, 20.5, 31],
    target: [5.5, 0.5, -2.5],
  },
  parcela: {
    id: "parcela",
    label: "Parcela",
    description: "Vista isométrica de los 200 Surcos (Ajo, Arroz en pozas, Mixta y Fondo 15 %)",
    position: [16.5, 15.8, 24.5],
    target: [5.2, 0.2, 0.3],
  },
  reserva: {
    id: "reserva",
    label: "Fondo 15 %",
    description: "Bocatoma del Río Tambo, Acequia Madre y los 30 Surcos del Fondo de Respaldo",
    position: [-14.2, 9.6, 12.0],
    target: [-6.0, 0.4, -0.6],
  },
  logistica: {
    id: "logistica",
    label: "Camión",
    description: "Casa de chacra, Vales de Insumos y camión consolidado hacia Mollendo–Arequipa",
    position: [13.5, 8.2, 18.2],
    target: [4.6, 0.6, 5.8],
  },
};

export const STAGE_B2B_BATCH_PRESETS = [
  {
    padrinoName: "Cebichería La Caleta",
    padrinoType: "B2B" as const,
    crop: "AJO" as const,
    quantity: 5,
    puntoRecojoId: "arequipa-yanahuara",
  },
  {
    padrinoName: "Picantería La Capitana",
    padrinoType: "B2B" as const,
    crop: "AJO" as const,
    quantity: 5,
    puntoRecojoId: "arequipa-palomino",
  },
  {
    padrinoName: "Restaurante Costa Brava",
    padrinoType: "B2B" as const,
    crop: "AJO" as const,
    quantity: 5,
    puntoRecojoId: "mollendo-puerto-bravo",
  },
] as const;

export const DEMO_VOICE_COMMANDS: readonly string[] = [
  "Adopta 2 surcos de ajo para Cebichería La Caleta",
  "Enfoca el Fondo de Respaldo y el canal",
  "Activa el estrés hídrico",
  "Avanza la campaña al día 115",
] as const;
