import { describe, expect, it } from "vitest";
import {
  ClientActionSchema,
  TextCommandRequestSchema,
  WebMcpToolCallSchema,
} from "../shared/protocol";

describe("Surko protocol schemas (200-Surco v2 & 6 WebMCP tools)", () => {
  it("accepts valid ADOPT_SURCO with 3-digit Surco code & Punto de Recojo and rejects invalid codes", () => {
    const valid = ClientActionSchema.safeParse({
      type: "ADOPT_SURCO",
      requestId: "req-1",
      padrinoName: "Cebichería El Muelle",
      padrinoType: "B2B",
      crop: "AJO",
      quantity: 2,
      preferredSurcoCode: "S-014",
      puntoRecojoId: "mollendo-el-muelle",
    });
    expect(valid.success).toBe(true);

    const badQty = ClientActionSchema.safeParse({
      type: "ADOPT_SURCO",
      requestId: "req-2",
      padrinoName: "Test",
      padrinoType: "B2B",
      crop: "AJO",
      quantity: 99,
    });
    expect(badQty.success).toBe(false);

    const badReserveCode = ClientActionSchema.safeParse({
      type: "ADOPT_SURCO",
      requestId: "req-3",
      padrinoName: "Test",
      padrinoType: "B2B",
      crop: "AJO",
      quantity: 1,
      preferredSurcoCode: "R-01",
    });
    expect(badReserveCode.success).toBe(false);
  });

  it("validates all 6 W3C WebMCP tool calls including enfocar_camara", () => {
    expect(
      WebMcpToolCallSchema.safeParse({
        toolName: "adoptar_surco",
        args: {
          padrinoName: "Familia Quispe",
          padrinoType: "B2C",
          crop: "MIXTA",
          quantity: 1,
          puntoRecojoId: "arequipa-palomino",
        },
      }).success,
    ).toBe(true);

    expect(
      WebMcpToolCallSchema.safeParse({
        toolName: "registrar_hito",
        args: { stage: 2 },
      }).success,
    ).toBe(true);

    expect(
      WebMcpToolCallSchema.safeParse({
        toolName: "mover_linea_tiempo",
        args: { day: 90 },
      }).success,
    ).toBe(true);

    expect(
      WebMcpToolCallSchema.safeParse({
        toolName: "simular_estres_hidrico",
        args: { active: true },
      }).success,
    ).toBe(true);

    expect(
      WebMcpToolCallSchema.safeParse({
        toolName: "enfocar_camara",
        args: { preset: "reserva" },
      }).success,
    ).toBe(true);

    expect(
      WebMcpToolCallSchema.safeParse({
        toolName: "consultar_economia_campana",
        args: {},
      }).success,
    ).toBe(true);

    expect(TextCommandRequestSchema.safeParse({ text: "a" }).success).toBe(false);
  });
});
