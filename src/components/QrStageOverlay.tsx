import { QRCodeSVG } from "qrcode.react";
import { Smartphone, X } from "lucide-react";

interface QrStageModalProps {
  readonly open: boolean;
  readonly connectedClients: number;
  readonly openSurcosCount: number;
  readonly adoptedCount: number;
  readonly onClose: () => void;
}

export function QrStageModal({
  open,
  connectedClients,
  openSurcosCount,
  adoptedCount,
  onClose,
}: QrStageModalProps) {
  if (!open) {
    return null;
  }

  const joinUrl = `${window.location.origin}/unirse`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Código QR de adopción en vivo"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-2xl border border-[#dfd4bd] bg-[#f8f4ea] p-6 text-[#181f15]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#2d6a4f] px-2.5 py-0.5 text-[11px] font-bold text-[#f8f4ea]">
              <Smartphone className="h-3.5 w-3.5" />
              <span>{connectedClients} conectados · {adoptedCount}/170 adoptados</span>
            </div>
            <h2 className="font-display mt-2 text-xl font-bold leading-tight">
              Escanea y adopta tu Surco en vivo
            </h2>
            <p className="mt-1 text-xs text-[#3a4536]">
              Tu bandera 3D cae en la parcela de Cocachacra en menos de 1 segundo.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar código QR"
            className="cursor-pointer rounded-full p-1.5 text-[#3a4536] hover:bg-black/8 hover:text-[#181f15]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="my-4 flex justify-center rounded-xl border border-[#dfd4bd] bg-white p-4">
          <QRCodeSVG value={joinUrl} size={236} level="M" />
        </div>

        <div className="space-y-1 text-center">
          <div className="truncate rounded-lg bg-[#efe8d8] px-3 py-1.5 font-mono text-xs font-bold text-[#1b4332]">
            {joinUrl.replace(/^https?:\/\//, "")}
          </div>
          <p className="text-xs font-medium text-[#3a4536]">
            {openSurcosCount} Surcos libres en 3 sectores (Ajo · Arroz · Mixta)
          </p>
        </div>
      </div>
    </div>
  );
}
