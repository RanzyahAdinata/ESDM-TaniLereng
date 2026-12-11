import { Info } from 'lucide-react';

/**
 * Mandatory attribution & disclaimer footer required by
 * MAGMA API Hackathon 2026 (Ketentuan Teknis & Keamanan Bagian 8).
 */
export default function AttributionFooter({ lastUpdated }) {
  return (
    <footer className="mt-auto border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-xs text-amber-900 sm:flex-row sm:items-start">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
          <div className="space-y-1">
            <p className="font-semibold">
              Sumber Informasi Kebencanaan: MAGMA Indonesia, PVMBG
            </p>
            <p className="text-amber-800">
              Aplikasi ini bukan merupakan kanal peringatan resmi PVMBG. Status dan tingkat
              aktivitas kebencanaan resmi selalu mengacu pada{' '}
              <a
                href="https://magma.esdm.go.id"
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium underline hover:text-amber-950"
              >
                magma.esdm.go.id
              </a>
              .
            </p>
            {lastUpdated && (
              <p className="text-[11px] text-amber-700">
                Terakhir diperbarui: {new Date(lastUpdated).toLocaleString('id-ID')}
              </p>
            )}
          </div>
        </div>

        <div className="mt-4 flex flex-col items-center justify-between gap-2 text-xs text-slate-500 sm:flex-row">
          <p>&copy; 2026 Tim Lihat Kebunku Telyu — TaniLereng</p>
          <p>Dikembangkan untuk MAGMA API Hackathon 2026</p>
        </div>
      </div>
    </footer>
  );
}
