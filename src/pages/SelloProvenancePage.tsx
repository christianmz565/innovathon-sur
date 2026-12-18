import { useMemo } from "react";
import { Link, useParams } from "wouter";
import {
  ArrowRight,
  CheckCircle2,
  MapPin,
  Radio,
  ShieldCheck,
  Sprout,
  TrendingUp,
} from "lucide-react";
import {
  CAMPANA_METADATA,
  DEFAULT_ROOM_ID,
  resolvePuntoDeRecojo,
} from "../../shared/config";
import {
  calculateSurcoEconomics,
  CROP_CATALOG,
  formatPen,
  HITO_DEFINITIONS,
  MAX_CAMPAIGN_DAYS,
} from "../../shared/domain";
import { useCampanaSocket } from "../hooks/useCampanaSocket";

export function SelloProvenancePage() {
  const params = useParams<{ code: string }>();
  const targetCode = (params.code ?? "").toUpperCase();
  const { snapshot, connectionStatus } = useCampanaSocket(DEFAULT_ROOM_ID);

  const surco = useMemo(() => {
    if (!snapshot || !targetCode) {
      return null;
    }
    return snapshot.surcos.find((s) => s.code.toUpperCase() === targetCode) ?? null;
  }, [snapshot, targetCode]);

  if (!snapshot) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#f8f4ea] px-4 text-[#181f15]">
        <Sprout className="h-9 w-9 animate-pulse text-[#2d6a4f]" />
        <p className="mt-3 text-sm font-semibold">
          Verificando Sello de Origen en Valle de Tambo...
        </p>
      </div>
    );
  }

  if (!surco || surco.status !== "ADOPTED" || !surco.crop || !surco.padrinoName) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#f8f4ea] px-5 text-center text-[#181f15]">
        <h1 className="font-display text-2xl font-bold">
          Surco {targetCode || "sin código"} aún disponible
        </h1>
        <p className="mt-2 max-w-sm text-sm text-[#3a4536]">
          Este Surco todavía no tiene Padrino asignado o pertenece al Fondo de Respaldo del 15 % en Cocachacra.
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          <Link
            href="/unirse"
            className="rounded-xl bg-[#2d6a4f] px-4 py-2.5 text-sm font-bold text-[#f8f4ea]"
          >
            Adoptar un Surco ahora
          </Link>
          <Link
            href="/"
            className="rounded-xl border border-[#181f15]/20 px-4 py-2.5 text-sm font-bold text-[#181f15]"
          >
            Ver Gemelo 3D
          </Link>
        </div>
      </div>
    );
  }

  const cropSpec = CROP_CATALOG[surco.crop];
  const unitEcon = calculateSurcoEconomics(surco.crop);
  const puntoDeRecojo = resolvePuntoDeRecojo(surco.puntoRecojoId, surco.code);
  const hitoDef = HITO_DEFINITIONS[snapshot.hitoStage];
  const isStressed = snapshot.weatherStress && surco.stressed;

  return (
    <div className="min-h-screen bg-[#efe8d8] text-[#181f15]">
      {/* Heritage Provenance Header */}
      <header className="bg-[#1b4332] px-5 py-6 text-[#f8f4ea]">
        <div className="mx-auto max-w-md space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-amber-200">
            <span className="inline-flex items-center gap-1.5">
              <Sprout className="h-4 w-4" />
              Sello de Origen · Surko
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-0.5 font-mono text-[11px] tabular-nums">
              <Radio
                className={`h-3 w-3 ${
                  connectionStatus === "open" ? "text-[#52b788]" : "text-amber-300"
                }`}
              />
              Día {snapshot.day}/{MAX_CAMPAIGN_DAYS}
            </span>
          </div>

          <h1 className="font-display text-2xl font-extrabold leading-tight">
            En tu mesa hoy: {cropSpec.shortLabel} de Cocachacra
          </h1>
          <p className="text-sm text-[#efe8d8]/90">
            Patrocinado antes de sembrar por <strong>{surco.padrinoName}</strong> (Surco{" "}
            <span className="font-mono font-bold text-amber-200">{surco.code}</span>)
          </p>
        </div>
      </header>

      <main className="mx-auto max-w-md space-y-4 px-5 py-5">
        {/* Farmer & Direct Economic Impact */}
        <section className="rounded-2xl border border-[#dfd4bd] bg-[#f8f4ea] p-4 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-bold">
                {CAMPANA_METADATA.productorName}
              </h2>
              <p className="text-xs text-[#3a4536]">{CAMPANA_METADATA.district}</p>
            </div>
            <span className="shrink-0 whitespace-nowrap rounded-full bg-[#2d6a4f]/12 px-2.5 py-1 font-mono text-[11px] font-bold text-[#1b4332]">
              {CAMPANA_METADATA.gpsCoords}
            </span>
          </div>

          <p className="text-xs leading-relaxed text-[#2c3528]">
            {CAMPANA_METADATA.productorBio}
          </p>

          <div className="grid grid-cols-2 gap-3 border-t border-[#dfd4bd] pt-3">
            <div>
              <div className="text-[11px] text-[#4c5947]">Directo al Productor (70 %)</div>
              <div className="font-mono text-lg font-bold text-[#1b4332] tabular-nums">
                {formatPen(unitEcon.productorPen)}
              </div>
              <div className="inline-flex items-center gap-1 text-[11px] font-bold text-[#2d6a4f]">
                <TrendingUp className="h-3.5 w-3.5" />+{unitEcon.productorGainPct}% vs. acopiador
              </div>
            </div>

            <div>
              <div className="text-[11px] text-[#4c5947]">Cosecha garantizada</div>
              <div className="font-mono text-lg font-bold text-[#181f15] tabular-nums">
                {surco.guaranteedKg} kg
              </div>
              <div className="text-[11px] text-[#3a4536]">
                {cropSpec.areaM2} m² · Fondo 15 % activo
              </div>
            </div>
          </div>
        </section>

        {/* Live Field Traceability & Fondo 15% */}
        <section className="rounded-2xl border border-[#dfd4bd] bg-[#f8f4ea] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-sm font-bold">Trazabilidad por Hitos</h2>
            <span className="text-xs font-bold text-[#2d6a4f]">{hitoDef.title}</span>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {([1, 2, 3] as const).map((stage) => {
              const reached = snapshot.hitoStage >= stage;
              return (
                <div
                  key={stage}
                  className={`rounded-xl border px-2 py-2 text-center text-xs font-semibold ${
                    reached
                      ? "border-[#2d6a4f] bg-emerald-50 text-[#1b4332]"
                      : "border-[#dfd4bd] bg-[#efe8d8]/50 text-[#55614f]"
                  }`}
                >
                  <CheckCircle2
                    className={`mx-auto mb-1 h-4 w-4 ${
                      reached ? "text-[#2d6a4f]" : "text-[#9ca896]"
                    }`}
                  />
                  <div>Hito {stage}</div>
                  <div className="text-[10px] opacity-85">
                    {stage === 1 ? "Vales 40%" : stage === 2 ? "GPS 30%" : "Recojo 30%"}
                  </div>
                </div>
              );
            })}
          </div>

          <div
            className={`flex items-start gap-2 rounded-xl border px-3 py-2.5 text-xs ${
              isStressed
                ? "border-emerald-600/45 bg-emerald-100/80 text-emerald-950"
                : "border-[#dfd4bd] bg-[#efe8d8]/65 text-[#223020]"
            }`}
          >
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#2d6a4f]" />
            <span>
              {isStressed
                ? "Estrés hídrico detectado en el valle: el Fondo de Respaldo (15 %) compensó este Surco para entregar el 100 % de los kilos."
                : `Respaldado por 30 Surcos de reserva (15 %) y ${CAMPANA_METADATA.agrovetPartner}.`}
            </span>
          </div>

          <div className="flex items-start gap-2 border-t border-[#dfd4bd] pt-2.5 text-xs text-[#2c3528]">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#c85a28]" />
            <div>
              <div className="font-bold">
                Punto de Recojo: {puntoDeRecojo.name} ({puntoDeRecojo.city})
              </div>
              <div className="text-[#4c5947]">{puntoDeRecojo.address}</div>
            </div>
          </div>
        </section>

        {/* Viral Diner -> Padrino B2C Conversion CTA */}
        <section className="rounded-2xl bg-[#151913] p-5 text-[#f8f4ea] space-y-3">
          <h2 className="font-display text-lg font-bold leading-snug">
            ¿Te gustó el origen de tu plato? Adopta tu propio Surco en 2 toques
          </h2>
          <p className="text-xs leading-relaxed text-[#dfd4bd]/85">
            Desde S/ 49 recibes 5 kg de arroz IR43 o 9 kg de canasta mixta directo del Valle de Tambo, recogiendo gratis aquí mismo.
          </p>
          <div className="flex flex-col gap-2">
            <Link
              href="/unirse"
              className="flex items-center justify-center gap-2 rounded-xl bg-amber-500 py-3 text-sm font-bold text-[#151913] hover:bg-amber-400"
            >
              Adoptar mi Surco ahora
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href={`/?surco=${encodeURIComponent(surco.code)}`}
              className="flex items-center justify-center gap-2 rounded-xl border border-white/18 py-2.5 text-xs font-semibold text-[#f8f4ea] hover:bg-white/8"
            >
              <Sprout className="h-4 w-4 text-[#52b788]" />
              Ver el Surco {surco.code} en el Gemelo 3D
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
