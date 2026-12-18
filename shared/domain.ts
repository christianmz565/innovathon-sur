export type CropType = "AJO" | "ARROZ" | "MIXTA";
export type PadrinoType = "B2B" | "B2C";
export type HitoStage = 0 | 1 | 2 | 3;
export type SurcoKind = "ADOPTABLE" | "RESERVE";
export type SurcoStatus = "OPEN" | "ADOPTED" | "RESERVE";

export function assertNever(value: never): never {
  throw new Error(`Unexpected exhaustive branch value: ${JSON.stringify(value)}`);
}

export interface CropSpec {
  readonly crop: CropType;
  readonly label: string;
  readonly shortLabel: string;
  readonly sectorLabel: string;
  readonly waterSystemLabel: string;
  readonly variety: string;
  readonly recommendedPadrinoType: PadrinoType;
  readonly areaM2: number;
  readonly guaranteedKg: number;
  readonly pricePen: number;
  readonly padrinoPerKgPen: number;
  readonly acopiadorPerKgPen: number;
  readonly acopiadorRangeLabel: string;
  readonly marketPerKgPen: number;
  readonly marketPeakPerKgPen: number;
  readonly marketRangeLabel: string;
  readonly accentHex: string;
  readonly unitDescription: string;
}

export const CROP_CATALOG: Record<CropType, CropSpec> = {
  AJO: {
    crop: "AJO",
    label: "Ajo Napurí B2B",
    shortLabel: "Ajo Napurí",
    sectorLabel: "Sector A · Camellones de Ajo",
    waterSystemLabel: "Riego por surco controlado",
    variety: "Ajo Napurí / Chino",
    recommendedPadrinoType: "B2B",
    areaM2: 5,
    guaranteedKg: 5,
    pricePen: 55,
    padrinoPerKgPen: 11.0,
    acopiadorPerKgPen: 4.2,
    acopiadorRangeLabel: "S/ 3.50–4.50/kg",
    marketPerKgPen: 14.0,
    marketPeakPerKgPen: 30.0,
    marketRangeLabel: "S/ 8–16/kg (picos S/ 30+)",
    accentHex: "#d97706",
    unitDescription: "5 m² · 5 kg garantizados · S/ 11.00/kg bloqueado",
  },
  ARROZ: {
    crop: "ARROZ",
    label: "Arroz IR43 Familiar",
    shortLabel: "Arroz IR43",
    sectorLabel: "Sector B · Pozas de Arroz",
    waterSystemLabel: "Pozas inundadas con drenaje en cosecha",
    variety: "Arroz IR43 del Valle",
    recommendedPadrinoType: "B2C",
    areaM2: 10,
    guaranteedKg: 5,
    pricePen: 49,
    padrinoPerKgPen: 9.8,
    acopiadorPerKgPen: 3.8,
    acopiadorRangeLabel: "S/ 3.50–4.10/kg pilado",
    marketPerKgPen: 11.2,
    marketPeakPerKgPen: 13.5,
    marketRangeLabel: "S/ 10.50–13.50/kg origen trazable",
    accentHex: "#0891b2",
    unitDescription: "10 m² · 5 kg pilado directo del Valle de Tambo",
  },
  MIXTA: {
    crop: "MIXTA",
    label: "Canasta Mixta Familiar",
    shortLabel: "Canasta Mixta",
    sectorLabel: "Sector C · Papa Única y Mixta",
    waterSystemLabel: "Surcos aporcados de tierra aluvial",
    variety: "Papa Única + Arroz + Ajo",
    recommendedPadrinoType: "B2C",
    areaM2: 4,
    guaranteedKg: 9,
    pricePen: 49,
    padrinoPerKgPen: 5.44,
    acopiadorPerKgPen: 2.2,
    acopiadorRangeLabel: "S/ 0.80–1.20/kg papa (prom. S/ 2.20)",
    marketPerKgPen: 7.2,
    marketPeakPerKgPen: 9.5,
    marketRangeLabel: "S/ 6.50–9.50/kg canasta en mercado",
    accentHex: "#c85a28",
    unitDescription: "4 m² · 9 kg (papa Única, arroz IR43 y ajo Napurí)",
  },
};

export const REVENUE_SPLIT = {
  productor: 0.7,
  logistica: 0.12,
  surko: 0.18,
} as const;

export const RESERVE_RATIO = 0.15;
export const MIN_VIABLE_SURCOS = 20;
export const MAX_CAMPAIGN_DAYS = 120;

export const HITO_1_VALE_INSUMOS_SHARE = 0.6;
export const HITO_1_CASH_SHARE = 0.4;

export const VALE_INSUMOS_ITEMS = [
  { label: "Semilla certificada Valle de Tambo", share: 0.45 },
  { label: "Fertilizante NPK y abono orgánico", share: 0.35 },
  { label: "Control fitosanitario preventivo", share: 0.2 },
] as const;

export const VALLEY_BENCHMARKS = {
  valleyTotalHa: 10_000,
  districtsLabel: "Cocachacra · Deán Valdivia · Punta de Bombón",
  routeToMollendoKm: 25,
  routeToArequipaKm: 125,
  consolidatedFreightPerKgPen: 0.3,
  doorCourierPerOrderPen: 8.0,
  truckCapacityKg: 4_000,
  truckTripCostMinPen: 800,
  truckTripCostMaxPen: 1_500,
  pilotSeedBudgetPen: 4_800,
  pilotTargetSurcos: 800,
  pilotTargetHa: 0.5,
  pilotTargetProductores: 2,
  pilotTargetRestaurants: 15,
  pilotTargetFamilies: 350,
  year1TargetSurcos: 8_000,
  year1TargetHa: 5.0,
  year1ExpansionCostPen: 18_500,
  year1TargetProductoresLabel: "15–20",
  year1TargetRestaurantsLabel: "60+",
  year1TargetFamiliesLabel: "~2,500",
  agrovetRebatePhase2Label: "5–8 % en volumen prepagado",
} as const;

export const PILOT_BUDGET_ITEMS = [
  { concept: "Infraestructura cloud y dominio (Cloudflare Workers Free)", amountPen: 200 },
  { concept: "Kits Sello de Origen (15 locales) y empaques kraft QR", amountPen: 1_200 },
  { concept: "Visitas técnicas Mollendo–Cocachacra y señalización", amountPen: 1_400 },
  { concept: "Pauta digital hiperlocal (Mollendo y Arequipa)", amountPen: 1_200 },
  { concept: "Formalización básica, convenios agrovet e imprevistos", amountPen: 800 },
] as const;

export interface HitoDefinition {
  readonly stage: HitoStage;
  readonly title: string;
  readonly shortLabel: string;
  readonly targetDay: number;
  readonly trancheRatio: number;
  readonly cumulativeRatio: number;
  readonly description: string;
}

export const HITO_DEFINITIONS: Record<HitoStage, HitoDefinition> = {
  0: {
    stage: 0,
    title: "Preventa en Custodia",
    shortLabel: "Preventa",
    targetDay: 0,
    trancheRatio: 0,
    cumulativeRatio: 0,
    description: "Fondos de Padrinos asegurados en custodia antes de sembrar.",
  },
  1: {
    stage: 1,
    title: "Hito 1 · Siembra",
    shortLabel: "Siembra (40 %)",
    targetDay: 15,
    trancheRatio: 0.4,
    cumulativeRatio: 0.4,
    description:
      "Libera 40 %: 60 % en Vales de Insumos canjeables en agroveterinaria + 40 % jornales.",
  },
  2: {
    stage: 2,
    title: "Hito 2 · Brotación GPS",
    shortLabel: "Brotación (30 %)",
    targetDay: 65,
    trancheRatio: 0.3,
    cumulativeRatio: 0.7,
    description:
      "Check-in en 1 toque con foto y GPS (-17.0884, -71.7731) libera 30 % adicional.",
  },
  3: {
    stage: 3,
    title: "Hito 3 · Cosecha y Recojo",
    shortLabel: "Cosecha (30 %)",
    targetDay: 120,
    trancheRatio: 0.3,
    cumulativeRatio: 1.0,
    description:
      "Camión consolidado entrega en Puntos de Recojo y liquida el 30 % final.",
  },
};

// 20 x 10 = 200 interactive Surcos representing Cuadrante 1 de 4 (1,246 m²) of the 0.5 ha pilot
export const GRID_COLS = 20;
export const GRID_ROWS = 10;
export const TOTAL_TILES = GRID_COLS * GRID_ROWS; // 200
export const RESERVE_COLS = 3; // cols 0..2 -> exact 30 tiles (15.0%)
export const RESERVE_TILE_COUNT = RESERVE_COLS * GRID_ROWS; // 30
export const ADOPTABLE_TILE_COUNT = TOTAL_TILES - RESERVE_TILE_COUNT; // 170
export const RESERVE_TILE_KG = 5;
export const RESERVE_TILE_AREA_M2 = 6.2;

export const SECTOR_COL_RANGES = {
  RESERVE: { startCol: 0, endCol: 2 },
  AJO: { startCol: 3, endCol: 10 }, // 80 Surcos (S-001..S-080)
  ARROZ: { startCol: 11, endCol: 15 }, // 50 Surcos (S-081..S-130)
  MIXTA: { startCol: 16, endCol: 19 }, // 40 Surcos (S-131..S-170)
} as const;

export function zoneCropForColumn(colIdx: number): CropType {
  if (colIdx <= SECTOR_COL_RANGES.AJO.endCol) {
    return "AJO";
  }
  if (colIdx <= SECTOR_COL_RANGES.ARROZ.endCol) {
    return "ARROZ";
  }
  return "MIXTA";
}

export interface HitoTimestamps {
  readonly hito1At: number | null;
  readonly hito2At: number | null;
  readonly hito3At: number | null;
}

export interface SurcoRecord {
  readonly code: string;
  readonly rowIdx: number;
  readonly colIdx: number;
  readonly kind: SurcoKind;
  readonly status: SurcoStatus;
  readonly zoneCrop: CropType;
  readonly padrinoName: string | null;
  readonly padrinoType: PadrinoType | null;
  readonly crop: CropType | null;
  readonly puntoRecojoId: string | null;
  readonly pricePen: number;
  readonly guaranteedKg: number;
  readonly stressed: boolean;
  readonly adoptedAt: number | null;
}

export interface SurcoUnitEconomics {
  readonly pricePen: number;
  readonly productorPen: number;
  readonly logisticaPen: number;
  readonly surkoPen: number;
  readonly acopiadorPen: number;
  readonly marketValuePen: number;
  readonly padrinoSavingsPen: number;
  readonly padrinoSavingsPct: number;
  readonly productorGainPen: number;
  readonly productorGainPct: number;
  readonly productorPerKgPen: number;
}

export interface CampanaEconomics {
  readonly adoptedCount: number;
  readonly openCount: number;
  readonly reserveCount: number;
  readonly reserveRatioPct: number;
  readonly reserveCapacityKg: number;
  readonly reserveUtilizationPct: number;
  readonly minViableReached: boolean;
  readonly gmvPen: number;
  readonly productorTotalPen: number;
  readonly logisticaTotalPen: number;
  readonly surkoTotalPen: number;
  readonly acopiadorBaselinePen: number;
  readonly productorGainPen: number;
  readonly productorGainPct: number;
  readonly padrinoMarketValuePen: number;
  readonly padrinoSavingsPen: number;
  readonly consolidatedFreightPen: number;
  readonly doorCourierBaselinePen: number;
  readonly freightSavingsPct: number;
  readonly truckCapacityKg: number;
  readonly truckLoadPct: number;
  readonly committedAreaM2: number;
  readonly totalQuadrantAreaM2: number;
  readonly escrowReleasedRatio: number;
  readonly escrowReleasedPen: number;
  readonly escrowRemainingPen: number;
  readonly hito1TotalPen: number;
  readonly hito1ValeInsumosPen: number;
  readonly hito1CashPen: number;
  readonly hito2TotalPen: number;
  readonly hito3TotalPen: number;
  readonly totalGuaranteedKg: number;
  readonly stressedSurcoCount: number;
  readonly reserveCompensatedKg: number;
  readonly lostKgForPadrinos: number;
  readonly openByCrop: Readonly<Record<CropType, number>>;
  readonly adoptedByCrop: Readonly<Record<CropType, number>>;
}

export interface ScaleProjection {
  readonly surcoCount: number;
  readonly ajoCount: number;
  readonly arrozCount: number;
  readonly mixtaCount: number;
  readonly adoptableAreaM2: number;
  readonly reserveAreaM2: number;
  readonly totalAreaHa: number;
  readonly totalGuaranteedKg: number;
  readonly gmvPen: number;
  readonly productorTotalPen: number;
  readonly acopiadorBaselinePen: number;
  readonly productorGainPct: number;
  readonly logisticaTotalPen: number;
  readonly surkoTotalPen: number;
  readonly operatingCostPen: number;
  readonly netSurplusPen: number;
  readonly breakEvenReached: boolean;
  readonly hito1ValeInsumosPen: number;
  readonly truckTrips: number;
  readonly productoresEstimated: number;
}

export function roundPen(amount: number): number {
  return Math.round(amount * 100) / 100;
}

export function calculateSurcoEconomics(crop: CropType): SurcoUnitEconomics {
  const spec = CROP_CATALOG[crop];
  const productorPen = roundPen(spec.pricePen * REVENUE_SPLIT.productor);
  const logisticaPen = roundPen(spec.pricePen * REVENUE_SPLIT.logistica);
  const surkoPen = roundPen(spec.pricePen * REVENUE_SPLIT.surko);
  const acopiadorPen = roundPen(spec.guaranteedKg * spec.acopiadorPerKgPen);
  const marketValuePen = roundPen(spec.guaranteedKg * spec.marketPerKgPen);
  const padrinoSavingsPen = roundPen(marketValuePen - spec.pricePen);
  const padrinoSavingsPct =
    marketValuePen > 0
      ? Math.round((padrinoSavingsPen / marketValuePen) * 1000) / 10
      : 0;
  const productorGainPen = roundPen(productorPen - acopiadorPen);
  const productorGainPct =
    acopiadorPen > 0 ? Math.round((productorGainPen / acopiadorPen) * 1000) / 10 : 0;
  const productorPerKgPen = roundPen(productorPen / spec.guaranteedKg);

  return {
    pricePen: spec.pricePen,
    productorPen,
    logisticaPen,
    surkoPen,
    acopiadorPen,
    marketValuePen,
    padrinoSavingsPen,
    padrinoSavingsPct,
    productorGainPen,
    productorGainPct,
    productorPerKgPen,
  };
}

export function calculateScaleProjection(surcoCount: number): ScaleProjection {
  const clamped = Math.max(MIN_VIABLE_SURCOS, Math.min(VALLEY_BENCHMARKS.year1TargetSurcos, Math.round(surcoCount)));
  // Exact Ficha Técnica Pilot #1 crop proportions: 450 Ajo (56.25%), 100 Arroz (12.5%), 250 Mixta (31.25%)
  const ajoCount = Math.round(clamped * 0.5625);
  const arrozCount = Math.round(clamped * 0.125);
  const mixtaCount = Math.max(0, clamped - ajoCount - arrozCount);

  const ajoSpec = CROP_CATALOG.AJO;
  const arrozSpec = CROP_CATALOG.ARROZ;
  const mixtaSpec = CROP_CATALOG.MIXTA;

  const gmvPen = roundPen(
    ajoCount * ajoSpec.pricePen +
      arrozCount * arrozSpec.pricePen +
      mixtaCount * mixtaSpec.pricePen,
  );
  const productorTotalPen = roundPen(gmvPen * REVENUE_SPLIT.productor);
  const logisticaTotalPen = roundPen(gmvPen * REVENUE_SPLIT.logistica);
  const surkoTotalPen = roundPen(gmvPen * REVENUE_SPLIT.surko);

  const acopiadorBaselinePen = roundPen(
    ajoCount * ajoSpec.guaranteedKg * ajoSpec.acopiadorPerKgPen +
      arrozCount * arrozSpec.guaranteedKg * arrozSpec.acopiadorPerKgPen +
      mixtaCount * mixtaSpec.guaranteedKg * mixtaSpec.acopiadorPerKgPen,
  );
  const productorGainPct =
    acopiadorBaselinePen > 0
      ? Math.round(((productorTotalPen - acopiadorBaselinePen) / acopiadorBaselinePen) * 1000) / 10
      : 0;

  const totalGuaranteedKg = roundPen(
    ajoCount * ajoSpec.guaranteedKg +
      arrozCount * arrozSpec.guaranteedKg +
      mixtaCount * mixtaSpec.guaranteedKg,
  );

  const adoptableAreaM2 =
    ajoCount * ajoSpec.areaM2 +
    arrozCount * arrozSpec.areaM2 +
    mixtaCount * mixtaSpec.areaM2;
  const reserveAreaM2 = Math.round((adoptableAreaM2 / (1 - RESERVE_RATIO)) * RESERVE_RATIO);
  const totalAreaHa = Math.round(((adoptableAreaM2 + reserveAreaM2) / 10_000) * 100) / 100;

  const operatingCostPen =
    clamped <= VALLEY_BENCHMARKS.pilotTargetSurcos
      ? VALLEY_BENCHMARKS.pilotSeedBudgetPen
      : roundPen(
          VALLEY_BENCHMARKS.pilotSeedBudgetPen +
            ((clamped - VALLEY_BENCHMARKS.pilotTargetSurcos) /
              (VALLEY_BENCHMARKS.year1TargetSurcos - VALLEY_BENCHMARKS.pilotTargetSurcos)) *
              (VALLEY_BENCHMARKS.year1ExpansionCostPen - VALLEY_BENCHMARKS.pilotSeedBudgetPen),
        );

  const netSurplusPen = roundPen(surkoTotalPen - operatingCostPen);
  const hito1TotalPen = roundPen(productorTotalPen * HITO_DEFINITIONS[1].trancheRatio);
  const hito1ValeInsumosPen = roundPen(hito1TotalPen * HITO_1_VALE_INSUMOS_SHARE);
  const truckTrips = Math.max(1, Math.ceil(totalGuaranteedKg / VALLEY_BENCHMARKS.truckCapacityKg));
  const productoresEstimated = Math.max(1, Math.round(clamped / 400));

  return {
    surcoCount: clamped,
    ajoCount,
    arrozCount,
    mixtaCount,
    adoptableAreaM2,
    reserveAreaM2,
    totalAreaHa,
    totalGuaranteedKg,
    gmvPen,
    productorTotalPen,
    acopiadorBaselinePen,
    productorGainPct,
    logisticaTotalPen,
    surkoTotalPen,
    operatingCostPen,
    netSurplusPen,
    breakEvenReached: netSurplusPen >= 0,
    hito1ValeInsumosPen,
    truckTrips,
    productoresEstimated,
  };
}

export const PILOT_1_PROJECTION = calculateScaleProjection(VALLEY_BENCHMARKS.pilotTargetSurcos);
export const YEAR_1_PROJECTION = calculateScaleProjection(VALLEY_BENCHMARKS.year1TargetSurcos);

export function calculateCampanaEconomics(
  surcos: readonly SurcoRecord[],
  hitoStage: HitoStage,
  weatherStress: boolean,
): CampanaEconomics {
  let adoptedCount = 0;
  let openCount = 0;
  let reserveCount = 0;
  let reserveCapacityKg = 0;
  let gmvPen = 0;
  let acopiadorBaselinePen = 0;
  let padrinoMarketValuePen = 0;
  let totalGuaranteedKg = 0;
  let stressedSurcoCount = 0;
  let reserveCompensatedKg = 0;
  let committedAreaM2 = 0;
  let totalQuadrantAreaM2 = 0;

  const openByCrop: Record<CropType, number> = { AJO: 0, ARROZ: 0, MIXTA: 0 };
  const adoptedByCrop: Record<CropType, number> = { AJO: 0, ARROZ: 0, MIXTA: 0 };

  for (const surco of surcos) {
    switch (surco.status) {
      case "RESERVE": {
        reserveCount += 1;
        reserveCapacityKg += surco.guaranteedKg;
        totalQuadrantAreaM2 += RESERVE_TILE_AREA_M2;
        break;
      }
      case "OPEN": {
        openCount += 1;
        openByCrop[surco.zoneCrop] += 1;
        totalQuadrantAreaM2 += CROP_CATALOG[surco.zoneCrop].areaM2;
        break;
      }
      case "ADOPTED": {
        adoptedCount += 1;
        gmvPen += surco.pricePen;
        totalGuaranteedKg += surco.guaranteedKg;
        const activeCrop = surco.crop ?? surco.zoneCrop;
        adoptedByCrop[activeCrop] += 1;
        const area = CROP_CATALOG[activeCrop].areaM2;
        committedAreaM2 += area;
        totalQuadrantAreaM2 += area;

        const unit = calculateSurcoEconomics(activeCrop);
        acopiadorBaselinePen += unit.acopiadorPen;
        padrinoMarketValuePen += unit.marketValuePen;

        if (weatherStress && surco.stressed) {
          stressedSurcoCount += 1;
          reserveCompensatedKg += surco.guaranteedKg;
        }
        break;
      }
      default:
        assertNever(surco.status);
    }
  }

  gmvPen = roundPen(gmvPen);
  acopiadorBaselinePen = roundPen(acopiadorBaselinePen);
  padrinoMarketValuePen = roundPen(padrinoMarketValuePen);

  const productorTotalPen = roundPen(gmvPen * REVENUE_SPLIT.productor);
  const logisticaTotalPen = roundPen(gmvPen * REVENUE_SPLIT.logistica);
  const surkoTotalPen = roundPen(gmvPen * REVENUE_SPLIT.surko);

  const productorGainPen = roundPen(productorTotalPen - acopiadorBaselinePen);
  const productorGainPct =
    acopiadorBaselinePen > 0
      ? Math.round((productorGainPen / acopiadorBaselinePen) * 1000) / 10
      : 0;
  const padrinoSavingsPen = roundPen(padrinoMarketValuePen - gmvPen);

  const consolidatedFreightPen = roundPen(
    totalGuaranteedKg * VALLEY_BENCHMARKS.consolidatedFreightPerKgPen,
  );
  const doorCourierBaselinePen = roundPen(
    adoptedCount * VALLEY_BENCHMARKS.doorCourierPerOrderPen,
  );
  const freightSavingsPct =
    doorCourierBaselinePen > 0
      ? Math.round(((doorCourierBaselinePen - consolidatedFreightPen) / doorCourierBaselinePen) * 1000) /
        10
      : 0;
  const truckLoadPct = Math.min(
    100,
    Math.round((totalGuaranteedKg / VALLEY_BENCHMARKS.truckCapacityKg) * 1000) / 10,
  );

  const hitoDef = HITO_DEFINITIONS[hitoStage];
  const escrowReleasedRatio = hitoDef.cumulativeRatio;
  const escrowReleasedPen = roundPen(productorTotalPen * escrowReleasedRatio);
  const escrowRemainingPen = roundPen(productorTotalPen - escrowReleasedPen);

  const hito1TotalPen = roundPen(productorTotalPen * HITO_DEFINITIONS[1].trancheRatio);
  const hito1ValeInsumosPen = roundPen(hito1TotalPen * HITO_1_VALE_INSUMOS_SHARE);
  const hito1CashPen = roundPen(hito1TotalPen - hito1ValeInsumosPen);
  const hito2TotalPen = roundPen(productorTotalPen * HITO_DEFINITIONS[2].trancheRatio);
  const hito3TotalPen = roundPen(productorTotalPen - hito1TotalPen - hito2TotalPen);

  const totalTiles = adoptedCount + openCount + reserveCount;
  const reserveRatioPct =
    totalTiles > 0 ? Math.round((reserveCount / totalTiles) * 1000) / 10 : 0;
  const reserveUtilizationPct =
    reserveCapacityKg > 0
      ? Math.min(100, Math.round((reserveCompensatedKg / reserveCapacityKg) * 1000) / 10)
      : 0;

  return {
    adoptedCount,
    openCount,
    reserveCount,
    reserveRatioPct,
    reserveCapacityKg: roundPen(reserveCapacityKg),
    reserveUtilizationPct,
    minViableReached: adoptedCount >= MIN_VIABLE_SURCOS,
    gmvPen,
    productorTotalPen,
    logisticaTotalPen,
    surkoTotalPen,
    acopiadorBaselinePen,
    productorGainPen,
    productorGainPct,
    padrinoMarketValuePen,
    padrinoSavingsPen,
    consolidatedFreightPen,
    doorCourierBaselinePen,
    freightSavingsPct,
    truckCapacityKg: VALLEY_BENCHMARKS.truckCapacityKg,
    truckLoadPct,
    committedAreaM2: Math.round(committedAreaM2),
    totalQuadrantAreaM2: Math.round(totalQuadrantAreaM2),
    escrowReleasedRatio,
    escrowReleasedPen,
    escrowRemainingPen,
    hito1TotalPen,
    hito1ValeInsumosPen,
    hito1CashPen,
    hito2TotalPen,
    hito3TotalPen,
    totalGuaranteedKg: roundPen(totalGuaranteedKg),
    stressedSurcoCount,
    reserveCompensatedKg: roundPen(reserveCompensatedKg),
    lostKgForPadrinos: 0,
    openByCrop,
    adoptedByCrop,
  };
}

interface InitialSeedAdoption {
  readonly code: string;
  readonly padrinoName: string;
  readonly padrinoType: PadrinoType;
  readonly crop: CropType;
  readonly puntoRecojoId: string;
}

// 18 pre-seeded Surcos -> 2 adoptions away from hitting the 20-Surco activation floor live on stage!
export const INITIAL_SEED_ADOPTIONS: readonly InitialSeedAdoption[] = [
  // Sector A — Ajo Napurí B2B (10 Surcos)
  { code: "S-002", padrinoName: "Cebichería Puerto Bravo", padrinoType: "B2B", crop: "AJO", puntoRecojoId: "mollendo-puerto-bravo" },
  { code: "S-003", padrinoName: "Cebichería Puerto Bravo", padrinoType: "B2B", crop: "AJO", puntoRecojoId: "mollendo-puerto-bravo" },
  { code: "S-010", padrinoName: "Cebichería Puerto Bravo", padrinoType: "B2B", crop: "AJO", puntoRecojoId: "mollendo-puerto-bravo" },
  { code: "S-011", padrinoName: "Cebichería Puerto Bravo", padrinoType: "B2B", crop: "AJO", puntoRecojoId: "mollendo-puerto-bravo" },
  { code: "S-005", padrinoName: "La Nueva Palomino", padrinoType: "B2B", crop: "AJO", puntoRecojoId: "arequipa-palomino" },
  { code: "S-006", padrinoName: "La Nueva Palomino", padrinoType: "B2B", crop: "AJO", puntoRecojoId: "arequipa-palomino" },
  { code: "S-013", padrinoName: "La Nueva Palomino", padrinoType: "B2B", crop: "AJO", puntoRecojoId: "arequipa-palomino" },
  { code: "S-020", padrinoName: "Restaurante El Muelle", padrinoType: "B2B", crop: "AJO", puntoRecojoId: "mollendo-el-muelle" },
  { code: "S-021", padrinoName: "Restaurante El Muelle", padrinoType: "B2B", crop: "AJO", puntoRecojoId: "mollendo-el-muelle" },
  { code: "S-028", padrinoName: "Restaurante El Muelle", padrinoType: "B2B", crop: "AJO", puntoRecojoId: "mollendo-el-muelle" },
  // Sector B — Arroz IR43 B2C (4 Surcos)
  { code: "S-082", padrinoName: "Familia Paredes", padrinoType: "B2C", crop: "ARROZ", puntoRecojoId: "mollendo-puerto-bravo" },
  { code: "S-088", padrinoName: "Familia Salas", padrinoType: "B2C", crop: "ARROZ", puntoRecojoId: "arequipa-palomino" },
  { code: "S-094", padrinoName: "Familia Mendoza", padrinoType: "B2C", crop: "ARROZ", puntoRecojoId: "mollendo-el-muelle" },
  { code: "S-102", padrinoName: "Familia Quispe", padrinoType: "B2C", crop: "ARROZ", puntoRecojoId: "arequipa-yanahuara" },
  // Sector C — Canasta Mixta B2C (4 Surcos)
  { code: "S-132", padrinoName: "Familia Condori", padrinoType: "B2C", crop: "MIXTA", puntoRecojoId: "mollendo-el-muelle" },
  { code: "S-138", padrinoName: "Familia Vizcarra", padrinoType: "B2C", crop: "MIXTA", puntoRecojoId: "arequipa-palomino" },
  { code: "S-145", padrinoName: "Familia Huamán", padrinoType: "B2C", crop: "MIXTA", puntoRecojoId: "mollendo-puerto-bravo" },
  { code: "S-151", padrinoName: "Familia Torres", padrinoType: "B2C", crop: "MIXTA", puntoRecojoId: "arequipa-yanahuara" },
];

export function buildInitialSurcoSeed(nowMs = Date.now()): SurcoRecord[] {
  const seedByCode = new Map<string, InitialSeedAdoption>(
    INITIAL_SEED_ADOPTIONS.map((item) => [item.code, item]),
  );

  const tiles: SurcoRecord[] = [];
  let reserveIdx = 1;
  let ajoIdx = 1;
  let arrozIdx = 81;
  let mixtaIdx = 131;

  for (let rowIdx = 0; rowIdx < GRID_ROWS; rowIdx += 1) {
    for (let colIdx = 0; colIdx < GRID_COLS; colIdx += 1) {
      if (colIdx < RESERVE_COLS) {
        const code = `R-${String(reserveIdx).padStart(2, "0")}`;
        reserveIdx += 1;
        // Reserve mirrors Valle de Tambo mix (primarily Ajo + Arroz buffer)
        const reserveCrop: CropType = rowIdx < 6 ? "AJO" : rowIdx < 8 ? "ARROZ" : "MIXTA";
        tiles.push({
          code,
          rowIdx,
          colIdx,
          kind: "RESERVE",
          status: "RESERVE",
          zoneCrop: reserveCrop,
          padrinoName: null,
          padrinoType: null,
          crop: reserveCrop,
          puntoRecojoId: null,
          pricePen: 0,
          guaranteedKg: RESERVE_TILE_KG,
          stressed: false,
          adoptedAt: null,
        });
        continue;
      }

      const zoneCrop = zoneCropForColumn(colIdx);
      let codeNum: number;
      switch (zoneCrop) {
        case "AJO": {
          codeNum = ajoIdx;
          ajoIdx += 1;
          break;
        }
        case "ARROZ": {
          codeNum = arrozIdx;
          arrozIdx += 1;
          break;
        }
        case "MIXTA": {
          codeNum = mixtaIdx;
          mixtaIdx += 1;
          break;
        }
        default:
          assertNever(zoneCrop);
      }

      const code = `S-${String(codeNum).padStart(3, "0")}`;
      const seeded = seedByCode.get(code);

      if (seeded) {
        const spec = CROP_CATALOG[seeded.crop];
        tiles.push({
          code,
          rowIdx,
          colIdx,
          kind: "ADOPTABLE",
          status: "ADOPTED",
          zoneCrop,
          padrinoName: seeded.padrinoName,
          padrinoType: seeded.padrinoType,
          crop: seeded.crop,
          puntoRecojoId: seeded.puntoRecojoId,
          pricePen: spec.pricePen,
          guaranteedKg: spec.guaranteedKg,
          stressed: false,
          adoptedAt: nowMs - (200 - codeNum) * 1000,
        });
      } else {
        tiles.push({
          code,
          rowIdx,
          colIdx,
          kind: "ADOPTABLE",
          status: "OPEN",
          zoneCrop,
          padrinoName: null,
          padrinoType: null,
          crop: null,
          puntoRecojoId: null,
          pricePen: 0,
          guaranteedKg: 0,
          stressed: false,
          adoptedAt: null,
        });
      }
    }
  }

  return tiles;
}

export function formatPen(amount: number): string {
  return `S/ ${amount.toLocaleString("es-PE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatPenCompact(amount: number): string {
  return `S/ ${Math.round(amount).toLocaleString("es-PE")}`;
}
