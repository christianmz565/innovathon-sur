import { Link } from "wouter";
import { QRCodeSVG } from "qrcode.react";
import { CheckCircle2, ExternalLink, MapPin, ShieldCheck, Sprout } from "lucide-react";
import { CAMPANA_METADATA, resolvePuntoDeRecojo } from "../../shared/config";
import {
  CROP_CATALOG,
  formatPen,
  HITO_DEFINITIONS,
  MAX_CAMPAIGN_DAYS,
  type HitoStage,
  type HitoTimestamps,
  type SurcoRecord,
} from "../../shared/domain";

interface SelloDeOrigenCardProps {
  readonly surcos: readonly SurcoRecord[];
  readonly day: number;
  readonly hitoStage: HitoStage;
  readonly hitoTimestamps?: HitoTimestamps;
  readonly weatherStress: boolean;
  readonly compact?: boolean;
}

function formatShortTime(ts: number | null | undefined): string | null {
  if (!ts) {
    return null;
  }
  return new Date(ts).toLocaleTimeString("es-PE", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function SelloDeOrigenCard({
  surcos,
  day,
  hitoStage,
  hitoTimestamps,
  weatherStress,
  compact = false,
}: SelloDeOrigenCardProps) {
  const primary = surcos[0];
  if (!primary || !primary.padrinoName || !primary.crop) {
    return null;
  }

  const totalKg = surcos.reduce((acc, s) => acc + s.guaranteedKg, 0);
  const totalPen = surcos.reduce((acc, s) => acc + s.pricePen, 0);
  const anyStressed = weatherStress && surcos.some((s) => s.stressed);
  const cropSpec = CROP_CATALOG[primary.crop];
  const puntoDeRecojo = resolvePuntoDeRecojo(primary.puntoRecojoId, primary.code);
  const hitoDef = HITO_DEFINITIONS[hitoStage];
  const dinerPath = `/sello/${encodeURIComponent(primary.code)}`;
  const shareUrl = `${window.location.origin}${dinerPath}`;

  return (
    <div className="overflow-hidden rounded-2xl border border-[#dfd4bd] bg-[#f8f4ea] text-[#181f15]">
      {/* Heritage Valley Header */}
      <div className="bg-[#1b4332] px-4 py-3 text-[#f8f4ea]">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-200">
            <Sprout className="h-4 w-4" />
            <span>Sello de Origen · Valle de Tambo</span>
          </div>
          <span className="rounded-full bg-white/15 px-2 py-0.5 font-mono text-[11px] font-bold tabular-nums">
            Día {day}/{MAX_CAMPAIGN_DAYS}
          </span>
        </div>
        <h3 className="font-display mt-1.5 text-lg font-bold leading-tight">
          {primary.padrinoName}
        </h3>
        <p className="mt-0.5 text-xs text-[#efe8d8]/85">
          {primary.padrinoType} · {surcos.map((s) => s.code).join(", ")} · {cropSpec.label}
        </p>
      </div>

      <div className={compact ? "space-y-2.5 p-3.5" : "space-y-3.5 p-4"}>
        {/* Fondo de Respaldo Guarantee Strip */}
        <div
          className={`flex items-start gap-2 rounded-xl border px-3 py-2 text-xs ${
            anyStressed
              ? "border-emerald-600/45 bg-emerald-100/80 text-emerald-950"
              : "border-[#dfd4bd] bg-[#efe8d8]/75 text-[#223020]"
          }`}
        >
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#2d6a4f]" />
          <div className="leading-snug">
            {anyStressed ? (
              <>
                <strong>Fondo de Respaldo (15 %) activo:</strong> tus{" "}
                <strong className="font-mono">{totalKg} kg</strong> garantizados siguen 100 %
                cubiertos (0 kg perdidos).
              </>
            ) : (
              <>
                Protegido por Fondo de Respaldo 15 % ·{" "}
                <strong className="font-mono">{totalKg} kg</strong> garantizados ·{" "}
                <strong className="font-mono">{formatPen(totalPen)}</strong> (70 % a{" "}
                {CAMPANA_METADATA.productorName})
              </>
            )}
          </div>
        </div>

        {/* Hitos Verification Row */}
        <div className="space-y-1.5 border-t border-[#dfd4bd] pt-2.5">
          <div className="flex items-center justify-between text-xs font-bold">
            <span>Verificación por Hitos</span>
            <span className="text-[#2d6a4f]">{hitoDef.title}</span>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {([1, 2, 3] as const).map((stage) => {
              const reached = hitoStage >= stage;
              const ts =
                stage === 1
                  ? formatShortTime(hitoTimestamps?.hito1At)
                  : stage === 2
                    ? formatShortTime(hitoTimestamps?.hito2At)
                    : formatShortTime(hitoTimestamps?.hito3At);
              const label =
                stage === 1 ? "Siembra 40%" : stage === 2 ? "GPS 30%" : "Cosecha 30%";
              return (
                <div
                  key={stage}
                  className={`rounded-xl border px-2 py-1.5 text-center text-[11px] font-semibold ${
                    reached
                      ? "border-[#2d6a4f] bg-emerald-50 text-[#1b4332]"
                      : "border-[#dfd4bd] bg-[#efe8d8]/50 text-[#55614f]"
                  }`}
                >
                  <div className="flex items-center justify-center gap-1">
                    <CheckCircle2
                      className={`h-3.5 w-3.5 ${
                        reached ? "text-[#2d6a4f]" : "text-[#9ca896]"
                      }`}
                    />
                    <span>H{stage}</span>
                  </div>
                  <div className="text-[10px] opacity-85">{label}</div>
                  {ts ? (
                    <div className="font-mono text-[9px] text-[#2d6a4f]">{ts}</div>
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>

        {/* Punto de Recojo + Scannable Diner QR */}
        <div className="flex items-center justify-between gap-3 border-t border-[#dfd4bd] pt-2.5">
          <div className="min-w-0 space-y-0.5">
            <div className="flex items-center gap-1 text-[11px] font-bold text-[#c85a28]">
              <MapPin className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">Punto de Recojo · {puntoDeRecojo.city}</span>
            </div>
            <div className="truncate text-sm font-bold text-[#181f15]">
              {puntoDeRecojo.name}
            </div>
            <div className="truncate text-[11px] text-[#3a4536]">{puntoDeRecojo.address}</div>
            <div className="font-mono text-[10px] text-[#55614f]">
              GPS chacra: {CAMPANA_METADATA.gpsCoords}
            </div>
            <Link
              href={dinerPath}
              className="mt-1 inline-flex items-center gap-1 text-[11px] font-bold text-[#2d6a4f] underline underline-offset-2 hover:text-[#1b4332]"
            >
              Abrir vista de comensal en mesa
              <ExternalLink className="h-3 w-3" />
            </Link>
          </div>

          <div className="shrink-0 rounded-xl border border-[#dfd4bd] bg-white p-1.5">
            <QRCodeSVG value={shareUrl} size={compact ? 68 : 80} level="M" />
          </div>
        </div>
      </div>
    </div>
  );
}
