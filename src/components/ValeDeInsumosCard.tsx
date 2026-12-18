import { QRCodeSVG } from "qrcode.react";
import { CheckCircle2, Lock, Store } from "lucide-react";
import { CAMPANA_METADATA } from "../../shared/config";
import {
  formatPen,
  roundPen,
  VALE_INSUMOS_ITEMS,
  type HitoStage,
} from "../../shared/domain";

interface ValeDeInsumosCardProps {
  readonly valeAmountPen: number;
  readonly cashJornalesPen: number;
  readonly hitoStage: HitoStage;
  readonly compact?: boolean;
}

export function ValeDeInsumosCard({
  valeAmountPen,
  cashJornalesPen,
  hitoStage,
  compact = false,
}: ValeDeInsumosCardProps) {
  const isUnlocked = hitoStage >= 1;
  const voucherCode = `VALE-TAMBO-H1-${Math.round(valeAmountPen)}`;

  return (
    <div className="rounded-xl border border-[#dfd4bd] bg-[#f8f4ea] text-[#181f15]">
      <div className="flex items-center justify-between gap-2 border-b border-[#dfd4bd] bg-[#efe8d8] px-3.5 py-2.5 rounded-t-xl">
        <div className="flex items-center gap-2 min-w-0">
          <Store className="h-4 w-4 shrink-0 text-[#2d6a4f]" />
          <div className="min-w-0">
            <h4 className="font-display text-xs font-bold leading-tight text-[#181f15] truncate">
              Vale de Insumos · Hito 1 (60 %)
            </h4>
            <p className="text-[11px] text-[#3a4536] truncate">
              {CAMPANA_METADATA.agrovetPartner}
            </p>
          </div>
        </div>
        <span
          className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
            isUnlocked
              ? "bg-[#2d6a4f] text-[#f8f4ea]"
              : "bg-[#dfd4bd] text-[#3a4536]"
          }`}
        >
          {isUnlocked ? (
            <>
              <CheckCircle2 className="h-3 w-3" /> Canjeable
            </>
          ) : (
            <>
              <Lock className="h-3 w-3" /> En custodia
            </>
          )}
        </span>
      </div>

      <div className={compact ? "p-3 space-y-2.5" : "p-3.5 space-y-3"}>
        <div className="flex items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="font-mono text-lg font-bold text-[#1b4332] tabular-nums">
              {formatPen(valeAmountPen)}
            </div>
            <p className="text-[11px] leading-snug text-[#3a4536]">
              Crédito sin efectivo para insumos en chacra. Cero desvío de fondos.
            </p>
            <p className="font-mono text-[10px] text-[#4c5947]">
              Código: {voucherCode}
            </p>
          </div>
          <div className="shrink-0 rounded-lg border border-[#dfd4bd] bg-white p-1.5">
            <QRCodeSVG
              value={`surko://vale/${voucherCode}?agrovet=san-isidro-cocachacra`}
              size={compact ? 62 : 74}
              level="M"
            />
          </div>
        </div>

        <div className="space-y-1 border-t border-[#dfd4bd] pt-2 text-[11px]">
          {VALE_INSUMOS_ITEMS.map((item) => (
            <div key={item.label} className="flex items-center justify-between gap-2 text-[#283224]">
              <span className="truncate">{item.label}</span>
              <span className="font-mono font-semibold tabular-nums">
                {formatPen(roundPen(valeAmountPen * item.share))}
              </span>
            </div>
          ))}
          <div className="flex items-center justify-between gap-2 border-t border-dashed border-[#d4c7ac] pt-1.5 font-semibold text-[#1b4332]">
            <span>+ 40 % efectivo para jornales (Hito 1)</span>
            <span className="font-mono tabular-nums">{formatPen(cashJornalesPen)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
