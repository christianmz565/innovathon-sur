import { describe, expect, it } from "vitest";
import {
  ADOPTABLE_TILE_COUNT,
  buildInitialSurcoSeed,
  calculateCampanaEconomics,
  calculateScaleProjection,
  calculateSurcoEconomics,
  CROP_CATALOG,
  INITIAL_SEED_ADOPTIONS,
  PILOT_1_PROJECTION,
  RESERVE_TILE_COUNT,
  TOTAL_TILES,
  YEAR_1_PROJECTION,
  type SurcoRecord,
} from "../shared/domain";

describe("Surko domain economics & 200-Surco Valle de Tambo grid", () => {
  it("computes exact 70/12/18 split, +70–90% Productor uplift, and Padrino market savings", () => {
    const ajo = calculateSurcoEconomics("AJO");
    expect(ajo.pricePen).toBe(55);
    expect(ajo.productorPen).toBe(38.5);
    expect(ajo.logisticaPen).toBe(6.6);
    expect(ajo.surkoPen).toBe(9.9);
    expect(ajo.productorPerKgPen).toBe(7.7);
    expect(ajo.productorGainPct).toBeGreaterThanOrEqual(70);
    expect(ajo.productorGainPct).toBeLessThanOrEqual(95);
    expect(ajo.padrinoSavingsPen).toBeGreaterThan(0);

    const arroz = calculateSurcoEconomics("ARROZ");
    expect(arroz.pricePen).toBe(49);
    expect(arroz.productorPen).toBe(34.3);
    expect(arroz.logisticaPen).toBe(5.88);
    expect(arroz.surkoPen).toBe(8.82);
    expect(arroz.productorGainPct).toBeGreaterThanOrEqual(70);

    const mixta = calculateSurcoEconomics("MIXTA");
    expect(mixta.pricePen).toBe(49);
    expect(mixta.productorPen).toBe(34.3);
    expect(mixta.productorGainPct).toBeGreaterThanOrEqual(70);
    expect(mixta.padrinoSavingsPen).toBeGreaterThan(0);
  });

  it("matches Pilot #1 and Year 1 Ficha Tecnica totals to the exact Sol", () => {
    // Pilot #1: 800 Surcos (450 Ajo + 100 Arroz + 250 Mixta) = 0.5 ha
    expect(PILOT_1_PROJECTION.surcoCount).toBe(800);
    expect(PILOT_1_PROJECTION.ajoCount).toBe(450);
    expect(PILOT_1_PROJECTION.arrozCount).toBe(100);
    expect(PILOT_1_PROJECTION.mixtaCount).toBe(250);
    expect(PILOT_1_PROJECTION.totalAreaHa).toBe(0.5);
    expect(PILOT_1_PROJECTION.gmvPen).toBe(41_900);
    expect(PILOT_1_PROJECTION.productorTotalPen).toBe(29_330);
    expect(PILOT_1_PROJECTION.logisticaTotalPen).toBe(5_028);
    expect(PILOT_1_PROJECTION.surkoTotalPen).toBe(7_542);
    expect(PILOT_1_PROJECTION.totalGuaranteedKg).toBe(5_000);
    expect(PILOT_1_PROJECTION.operatingCostPen).toBe(4_800);
    expect(PILOT_1_PROJECTION.netSurplusPen).toBe(2_742);
    expect(PILOT_1_PROJECTION.breakEvenReached).toBe(true);

    // Year 1 expansion: 8,000 Surcos = 5 ha
    expect(YEAR_1_PROJECTION.totalAreaHa).toBe(5);
    expect(YEAR_1_PROJECTION.gmvPen).toBe(419_000);
    expect(YEAR_1_PROJECTION.productorTotalPen).toBe(293_300);
    expect(YEAR_1_PROJECTION.surkoTotalPen).toBe(75_420);
    expect(YEAR_1_PROJECTION.operatingCostPen).toBe(18_500);
    expect(YEAR_1_PROJECTION.netSurplusPen).toBe(56_920);

    // Minimum floor projection sanity check (20 Surcos)
    const floor = calculateScaleProjection(20);
    expect(floor.surcoCount).toBe(20);
    expect(floor.gmvPen).toBeGreaterThan(1000);
  });

  it("calculates 40/30/30 Hito tranches, Vales de Insumos split, and freight savings accurately", () => {
    const seed = buildInitialSurcoSeed(1000);
    const hito0 = calculateCampanaEconomics(seed, 0, false);
    const hito1 = calculateCampanaEconomics(seed, 1, false);
    const hito2 = calculateCampanaEconomics(seed, 2, false);
    const hito3 = calculateCampanaEconomics(seed, 3, false);

    expect(hito0.escrowReleasedPen).toBe(0);
    expect(hito0.minViableReached).toBe(false); // 18/20 -> 2 away from activation!
    expect(hito1.escrowReleasedRatio).toBe(0.4);
    expect(hito1.hito1ValeInsumosPen + hito1.hito1CashPen).toBeCloseTo(hito1.hito1TotalPen, 2);
    expect(hito2.escrowReleasedRatio).toBe(0.7);
    expect(hito3.escrowReleasedRatio).toBe(1.0);
    expect(hito3.escrowRemainingPen).toBe(0);
    expect(hito0.freightSavingsPct).toBeGreaterThan(70);
  });

  it("builds a zoned 200-tile field (30 Reserve 15% + 80 Ajo + 50 Arroz + 40 Mixta) with 0 kg lost under stress", () => {
    const seed = buildInitialSurcoSeed(1000);
    expect(seed).toHaveLength(TOTAL_TILES);
    expect(TOTAL_TILES).toBe(200);

    const reserveTiles = seed.filter((s) => s.kind === "RESERVE");
    const adoptableTiles = seed.filter((s) => s.kind === "ADOPTABLE");
    const preAdoptedTiles = seed.filter((s) => s.status === "ADOPTED");

    expect(reserveTiles).toHaveLength(RESERVE_TILE_COUNT);
    expect(RESERVE_TILE_COUNT).toBe(30);
    expect(adoptableTiles).toHaveLength(ADOPTABLE_TILE_COUNT);
    expect(ADOPTABLE_TILE_COUNT).toBe(170);
    expect(preAdoptedTiles).toHaveLength(INITIAL_SEED_ADOPTIONS.length);
    expect(preAdoptedTiles).toHaveLength(18);

    // Check exact zoned sector counts
    expect(adoptableTiles.filter((s) => s.zoneCrop === "AJO")).toHaveLength(80);
    expect(adoptableTiles.filter((s) => s.zoneCrop === "ARROZ")).toHaveLength(50);
    expect(adoptableTiles.filter((s) => s.zoneCrop === "MIXTA")).toHaveLength(40);

    const targetCodes = new Set(
      INITIAL_SEED_ADOPTIONS.slice(0, 5).map((item) => item.code),
    );
    const stressedSeed: SurcoRecord[] = seed.map((s) =>
      targetCodes.has(s.code) ? { ...s, stressed: true } : s,
    );
    const stressedEcon = calculateCampanaEconomics(stressedSeed, 2, true);
    expect(stressedEcon.reserveRatioPct).toBe(15);
    expect(stressedEcon.reserveCapacityKg).toBe(150);
    expect(stressedEcon.stressedSurcoCount).toBe(5);
    expect(stressedEcon.reserveCompensatedKg).toBe(25);
    expect(stressedEcon.lostKgForPadrinos).toBe(0);

    // Ensure full pilot economics on live calculator match 800-Surco targets
    const pilotSurcos: SurcoRecord[] = [];
    const pushCrop = (count: number, crop: "AJO" | "ARROZ" | "MIXTA", type: "B2B" | "B2C") => {
      const spec = CROP_CATALOG[crop];
      for (let i = 0; i < count; i += 1) {
        pilotSurcos.push({
          code: `P-${pilotSurcos.length + 1}`,
          rowIdx: 0,
          colIdx: 0,
          kind: "ADOPTABLE",
          status: "ADOPTED",
          zoneCrop: crop,
          padrinoName: "Piloto",
          padrinoType: type,
          crop,
          puntoRecojoId: "mollendo-puerto-bravo",
          pricePen: spec.pricePen,
          guaranteedKg: spec.guaranteedKg,
          stressed: false,
          adoptedAt: 1,
        });
      }
    };
    pushCrop(450, "AJO", "B2B");
    pushCrop(100, "ARROZ", "B2C");
    pushCrop(250, "MIXTA", "B2C");
    const pilotLive = calculateCampanaEconomics(pilotSurcos, 3, false);
    expect(pilotLive.gmvPen).toBe(41_900);
    expect(pilotLive.productorTotalPen).toBe(29_330);
    expect(pilotLive.surkoTotalPen).toBe(7_542);
  });
});
