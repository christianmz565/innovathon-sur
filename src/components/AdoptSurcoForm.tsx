import { useState, type FormEvent } from "react";
import { CheckCircle2, Loader2, MapPin, Minus, Plus, Sparkles, Sprout } from "lucide-react";
import {
  DEFAULT_PUNTO_RECOJO_ID,
  MAX_SURCOS_PER_ADOPTION,
  PUNTOS_DE_RECOJO,
} from "../../shared/config";
import {
  calculateSurcoEconomics,
  CROP_CATALOG,
  formatPen,
  type CropType,
  type PadrinoType,
} from "../../shared/domain";
import type { AdoptSurcoInput } from "../hooks/useCampanaSocket";

export type AdoptAutofillField =
  | "padrinoName"
  | "padrinoType"
  | "crop"
  | "quantity"
  | "puntoRecojoId"
  | null;

export interface AdoptFormValues {
  readonly padrinoName: string;
  readonly padrinoType: PadrinoType;
  readonly crop: CropType;
  readonly quantity: number;
  readonly puntoRecojoId: string;
}

interface AdoptSurcoFormProps {
  readonly values: AdoptFormValues;
  readonly onChange: (next: AdoptFormValues) => void;
  readonly preferredSurcoCode?: string;
  readonly openCount: number;
  readonly openByCrop?: Readonly<Record<CropType, number>>;
  readonly autofillField?: AdoptAutofillField;
  readonly embedded?: boolean;
  readonly onSubmitAdopt: (input: AdoptSurcoInput) => Promise<void>;
}

const CROP_ORDER: readonly CropType[] = ["AJO", "ARROZ", "MIXTA"];

export function AdoptSurcoForm({
  values,
  onChange,
  preferredSurcoCode,
  openCount,
  openByCrop,
  autofillField = null,
  embedded = false,
  onSubmitAdopt,
}: AdoptSurcoFormProps) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successNote, setSuccessNote] = useState<string | null>(null);

  const unit = calculateSurcoEconomics(values.crop);
  const spec = CROP_CATALOG[values.crop];
  const totalPen = unit.pricePen * values.quantity;
  const totalProductorPen = unit.productorPen * values.quantity;
  const totalKg = spec.guaranteedKg * values.quantity;
  const maxSelectable = Math.max(1, Math.min(MAX_SURCOS_PER_ADOPTION, openCount));

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setSuccessNote(null);

    const trimmedName = values.padrinoName.trim();
    if (trimmedName.length < 2) {
      setError("Escribe el nombre del Padrino (restaurante o familia).");
      return;
    }
    if (openCount === 0) {
      setError("Todos los Surcos de esta Campaña ya fueron adoptados.");
      return;
    }

    setSubmitting(true);
    try {
      await onSubmitAdopt({
        padrinoName: trimmedName,
        padrinoType: values.padrinoType,
        crop: values.crop,
        quantity: Math.min(values.quantity, maxSelectable),
        preferredSurcoCode,
        puntoRecojoId: values.puntoRecojoId || DEFAULT_PUNTO_RECOJO_ID,
      });
      setSuccessNote(`¡${values.quantity} Surco(s) adoptado(s) para ${trimmedName}!`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo completar la adopción.");
    } finally {
      setSubmitting(false);
    }
  };

  const fieldRing = (field: AdoptAutofillField) =>
    autofillField === field
      ? "border-[#52b788] bg-emerald-950/60 webmcp-autofill-active"
      : "border-white/15 bg-[#11150f] focus:border-[#52b788]";

  return (
    <form
      toolname="adoptar_surco"
      tooldescription="Adopta uno o más Surcos precosecha en la Campaña activa de Surko en el Valle de Tambo"
      onSubmit={handleSubmit}
      className={
        embedded
          ? "space-y-2.5 text-[#f8f4ea]"
          : "space-y-3 rounded-2xl border border-white/12 bg-[#1d231a] p-4 text-[#f8f4ea]"
      }
    >
      {/* Hidden native inputs keep W3C WebMCP declarative metadata cleanly bound */}
      <input
        type="hidden"
        name="padrinoType"
        toolparamdescription="Perfil del Padrino: B2B para restaurantes/cevicherías o B2C para familias urbanas"
        value={values.padrinoType}
      />
      <input
        type="hidden"
        name="crop"
        toolparamdescription="Cultivo del Valle de Tambo: AJO (S/ 55, 5 kg B2B), ARROZ (S/ 49, 5 kg) o MIXTA (S/ 49, 9 kg)"
        value={values.crop}
      />
      <input
        type="hidden"
        name="quantity"
        toolparamdescription="Número de Surcos a adoptar (entre 1 y 6)"
        value={values.quantity}
      />

      {/* Selected Surco badge or WebMCP autofill indicator */}
      {preferredSurcoCode || autofillField !== null ? (
        <div className="flex items-center justify-between gap-2 text-xs">
          {preferredSurcoCode ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/20 px-2.5 py-0.5 font-mono text-[11px] font-bold text-amber-200">
              Surco elegido: {preferredSurcoCode}
            </span>
          ) : (
            <span />
          )}
          {autofillField !== null ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-200">
              <Sparkles className="h-3 w-3" /> WebMCP completando...
            </span>
          ) : null}
        </div>
      ) : null}

      {/* Visual 3-Crop Selector */}
      <div className="grid grid-cols-3 gap-1.5">
        {CROP_ORDER.map((cropKey) => {
          const item = CROP_CATALOG[cropKey];
          const selected = values.crop === cropKey;
          const freeInZone = openByCrop ? openByCrop[cropKey] : null;
          return (
            <button
              key={cropKey}
              type="button"
              onClick={() =>
                onChange({
                  ...values,
                  crop: cropKey,
                  padrinoType: item.recommendedPadrinoType,
                })
              }
              className={`cursor-pointer rounded-xl border px-2 py-2 text-left transition ${
                selected
                  ? "border-[#52b788] bg-[#1b4332]/70 text-[#f8f4ea]"
                  : "border-white/12 bg-[#11150f] text-[#dfd4bd] hover:border-white/28"
              } ${autofillField === "crop" ? "webmcp-autofill-active" : ""}`}
            >
              <div className="truncate text-[11px] font-bold leading-tight">
                {cropKey === "MIXTA" ? "Mixta" : item.shortLabel}
              </div>
              <div className="mt-1 flex items-baseline justify-between gap-1 font-mono tabular-nums">
                <span className="whitespace-nowrap text-xs font-bold text-amber-300">
                  S/ {item.pricePen}
                </span>
                {freeInZone !== null ? (
                  <span className="text-[10px] text-[#dfd4bd]/70">{freeInZone} lib.</span>
                ) : null}
              </div>
              <div className="mt-0.5 font-mono text-[10px] text-[#dfd4bd]/75 tabular-nums">
                {item.guaranteedKg} kg · {item.areaM2} m²
              </div>
            </button>
          );
        })}
      </div>

      {/* Name input */}
      <div>
        <label
          htmlFor="padrinoName"
          className="mb-1 block text-xs font-medium text-[#dfd4bd]"
        >
          Nombre del Padrino
        </label>
        <input
          id="padrinoName"
          name="padrinoName"
          type="text"
          required
          minLength={2}
          maxLength={48}
          placeholder="Ej. Cebichería La Caleta o Familia Quispe"
          toolparamdescription="Nombre del restaurante, cevichería o familia Padrino que adopta el Surco"
          value={values.padrinoName}
          onChange={(e) => onChange({ ...values, padrinoName: e.target.value })}
          className={`w-full rounded-xl border px-3 py-2 text-sm text-[#f8f4ea] placeholder:text-[#dfd4bd]/45 focus:outline-none transition ${fieldRing("padrinoName")}`}
        />
      </div>

      {/* Profile Toggle + Quantity Stepper */}
      <div className="grid grid-cols-12 gap-2">
        <div className="col-span-7">
          <span className="mb-1 block text-xs font-medium text-[#dfd4bd]">Perfil</span>
          <div
            className={`grid grid-cols-2 gap-1 rounded-xl border p-1 ${fieldRing("padrinoType")}`}
          >
            {(
              [
                { value: "B2B", label: "Restaurante" },
                { value: "B2C", label: "Familia" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() =>
                  onChange({
                    ...values,
                    padrinoType: opt.value,
                    crop:
                      opt.value === "B2B"
                        ? "AJO"
                        : values.crop === "AJO"
                          ? "MIXTA"
                          : values.crop,
                  })
                }
                className={`cursor-pointer rounded-lg py-1 text-xs font-semibold transition ${
                  values.padrinoType === opt.value
                    ? "bg-[#2d6a4f] text-[#f8f4ea]"
                    : "text-[#dfd4bd]/75 hover:text-[#f8f4ea]"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="col-span-5">
          <span className="mb-1 block text-xs font-medium text-[#dfd4bd]">Surcos</span>
          <div
            className={`flex items-center justify-between rounded-xl border px-1.5 py-1 ${fieldRing("quantity")}`}
          >
            <button
              type="button"
              aria-label="Reducir cantidad"
              disabled={values.quantity <= 1}
              onClick={() =>
                onChange({ ...values, quantity: Math.max(1, values.quantity - 1) })
              }
              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg bg-white/8 text-[#f8f4ea] hover:bg-white/15 disabled:opacity-35"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <span className="font-mono text-sm font-bold text-[#f8f4ea] tabular-nums">
              {values.quantity}
            </span>
            <button
              type="button"
              aria-label="Aumentar cantidad"
              disabled={values.quantity >= maxSelectable}
              onClick={() =>
                onChange({
                  ...values,
                  quantity: Math.min(maxSelectable, values.quantity + 1),
                })
              }
              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg bg-white/8 text-[#f8f4ea] hover:bg-white/15 disabled:opacity-35"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Selectable Punto de Recojo */}
      <div>
        <label
          htmlFor="puntoRecojoId"
          className="mb-1 flex items-center gap-1 text-xs font-medium text-[#dfd4bd]"
        >
          <MapPin className="h-3.5 w-3.5 text-amber-400" />
          Punto de Recojo (flete consolidado ~S/ 0.30/kg)
        </label>
        <select
          id="puntoRecojoId"
          name="puntoRecojoId"
          toolparamdescription="Punto de Recojo aliado en Mollendo o Arequipa donde el Padrino recoge su cosecha sin costo de courier"
          value={values.puntoRecojoId}
          onChange={(e) => onChange({ ...values, puntoRecojoId: e.target.value })}
          className={`w-full rounded-xl border px-2.5 py-2 text-xs font-medium text-[#f8f4ea] focus:outline-none transition ${fieldRing("puntoRecojoId")}`}
        >
          {PUNTOS_DE_RECOJO.map((hub) => (
            <option key={hub.id} value={hub.id} className="bg-[#151913] text-[#f8f4ea]">
              {hub.city} · {hub.name} ({hub.distanceKmFromParcel} km)
            </option>
          ))}
        </select>
      </div>

      {/* Inline Transparent Split Summary (no nested card) */}
      <div className="space-y-1 border-t border-white/10 pt-2 text-xs">
        <div className="flex items-center justify-between font-bold">
          <span>Aporte a custodia ({totalKg} kg mín.)</span>
          <span className="font-mono text-sm text-amber-300 tabular-nums">
            {formatPen(totalPen)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-2 text-[11px] text-[#52b788]">
          <span className="whitespace-nowrap">Directo Productor (70 %)</span>
          <span className="whitespace-nowrap font-mono font-semibold tabular-nums">
            {formatPen(totalProductorPen)} (+{unit.productorGainPct}%)
          </span>
        </div>
        <div className="flex items-center justify-between gap-2 text-[11px] text-[#dfd4bd]/75">
          <span className="whitespace-nowrap">Precio fijo vs. mercado</span>
          <span className="whitespace-nowrap font-mono tabular-nums">
            S/ {spec.padrinoPerKgPen.toFixed(2)}/kg (-{unit.padrinoSavingsPct}%)
          </span>
        </div>
      </div>

      {error ? (
        <div className="rounded-xl border border-red-400/45 bg-red-950/75 px-3 py-2 text-xs font-medium text-red-100">
          {error}
        </div>
      ) : null}

      {successNote ? (
        <div className="flex items-center gap-1.5 rounded-xl border border-emerald-400/45 bg-emerald-950/75 px-3 py-2 text-xs font-semibold text-emerald-100">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-300" />
          <span>{successNote}</span>
        </div>
      ) : null}

      <button
        type="submit"
        disabled={submitting || openCount === 0}
        className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#2d6a4f] px-4 py-2.5 text-sm font-bold text-[#f8f4ea] transition hover:bg-[#3fa374] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
      >
        {submitting ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Plantando bandera 3D...
          </>
        ) : (
          <>
            <Sprout className="h-4 w-4" />
            Adoptar {values.quantity} Surco{values.quantity > 1 ? "s" : ""} ·{" "}
            {formatPen(totalPen)}
          </>
        )}
      </button>
    </form>
  );
}
