import { useMemo, useState } from 'react';
import { MessageSquareShare, Printer, Copy, Check, Image as ImageIcon } from 'lucide-react';
import AppShell from '../components/AppShell.jsx';
import PageTransition from '../components/PageTransition.jsx';
import { useWorkspace } from '../context/WorkspaceContext.jsx';
import { extractZoneLabel } from '../components/MagmaStatusCards.jsx';

export default function RingkasanPage() {
  const { farmCard, blocks, checks, notes, zoneByBlock } = useWorkspace();

  const [scope, setScope] = useState('all'); // 'all' or block.id
  const [includeContacts, setIncludeContacts] = useState(true);
  const [includeThumbnails, setIncludeThumbnails] = useState(true);
  const [copied, setCopied] = useState(false);

  const scopedBlocks = useMemo(() => {
    if (scope === 'all') return blocks;
    return blocks.filter((b) => b.id === scope);
  }, [blocks, scope]);

  const primaryBlock = scopedBlocks[0] || blocks[0];
  const primaryZoneEntry = primaryBlock ? zoneByBlock[primaryBlock.id] : null;
  const primaryZoneLabel = extractZoneLabel(primaryZoneEntry) || 'Lihat peta resmi MAGMA';
  const fetchedTime = primaryZoneEntry?.meta?.diambil_pada
    ? new Date(primaryZoneEntry.meta.diambil_pada).toLocaleString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }) + ' WIB'
    : new Date().toLocaleDateString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });

  const todayFormatted = new Date().toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  const rows = useMemo(() => {
    return scopedBlocks.map((b) => {
      const bChecks = checks.filter((c) => c.block_id === b.id);
      const lastCheck = bChecks[0];
      const bNotes = notes.filter((n) => n.block_id === b.id);
      const latestNote = bNotes[0];

      return {
        block: b,
        lastCheckDate: lastCheck?.checked_at
          ? new Date(lastCheck.checked_at).toLocaleDateString('id-ID', {
              day: '2-digit',
              month: 'short',
              year: 'numeric',
            })
          : 'Belum dicek',
        notesCount: bNotes.length,
        latestNote,
      };
    });
  }, [scopedBlocks, checks, notes]);

  // Build plain-text WhatsApp-ready factual summary (no scores/assessments!)
  function buildWhatsAppText() {
    const lines = [
      'RINGKASAN FAKTA KONDISI LAHAN — TANILERENG',
      `${farmCard.group_name} | ${farmCard.district_name}, ${farmCard.city_name}`,
      `Tanggal: ${todayFormatted}`,
      '',
      `ZONA MAGMA RESMI: ${primaryZoneLabel.toUpperCase()}`,
      `Diambil: ${fetchedTime} | Sumber: MAGMA Indonesia, PVMBG`,
      '',
      'RINGKASAN PER BLOK:',
    ];

    rows.forEach((r) => {
      const ownerPart = r.block.owner_name ? ` (${r.block.owner_name})` : '';
      const finding = r.latestNote
        ? `${r.latestNote.tags?.[0] || 'Temuan'}${
            r.latestNote.crack_width_mm ? ` ${r.latestNote.crack_width_mm} mm` : ''
          } — ${r.latestNote.note_text}`
        : 'Tidak ditemukan saat dicek';
      lines.push(
        `- ${r.block.name}${ownerPart} | Cek terakhir: ${r.lastCheckDate} | ${r.notesCount} Catatan | ${finding}`
      );
    });

    if (includeContacts) {
      lines.push(
        '',
        'KARTU KEBUN (Diisi pengelola setempat):',
        `BPBD: ${farmCard.bpbd_contact || '-'} | PPL: ${farmCard.ppl_contact || '-'} | Titik Kumpul: ${
          farmCard.assembly_point || '-'
        }`
      );
    }

    lines.push(
      '',
      'Catatan pengguna, belum diverifikasi, bukan status resmi.',
      'Sumber data resmi: MAGMA Indonesia, PVMBG (https://magma.esdm.go.id).',
      'Aplikasi ini bukan kanal peringatan resmi PVMBG.'
    );

    return lines.join('\n');
  }

  async function handleShareWhatsApp() {
    const text = buildWhatsAppText();
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Ringkasan Fakta Kondisi Lahan — TaniLereng',
          text,
        });
        return;
      } catch {
        // Fallback to wa.me if user dismissed or unsupported
      }
    }
    const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  async function handleCopyText() {
    const text = buildWhatsAppText();
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback
    }
  }

  function handlePrint() {
    window.print();
  }

  return (
    <AppShell>
      <PageTransition className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left Column: Cakupan Ringkasan + Bagikan & Cetak (hidden on print) */}
          <div className="space-y-4 lg:col-span-4 xl:col-span-3 print:hidden">
            {/* Cakupan Ringkasan */}
            <div className="rounded-3xl border border-[#E5E7E3] bg-white p-5 shadow-2xs">
              <h2 className="text-sm font-bold text-[#1F261E]">Cakupan Ringkasan</h2>

              <select
                value={scope}
                onChange={(e) => setScope(e.target.value)}
                className="mt-3 w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2.5 text-xs font-medium text-[#1F261E] focus:border-[#263024] focus:outline-none sm:text-sm"
              >
                <option value="all">
                  {farmCard.group_name} ({blocks.length} Blok)
                </option>
                {blocks.map((b) => (
                  <option key={b.id} value={b.id}>
                    Hanya {b.name}
                  </option>
                ))}
              </select>

              <div className="mt-4 space-y-3">
                <ToggleRow
                  label="Kontak Kartu Kebun"
                  checked={includeContacts}
                  onChange={setIncludeContacts}
                />
                <ToggleRow
                  label="Miniatur Foto Temuan"
                  checked={includeThumbnails}
                  onChange={setIncludeThumbnails}
                />
              </div>
            </div>

            {/* Bagikan & Cetak */}
            <div className="rounded-3xl border border-[#E5E7E3] bg-white p-5 shadow-2xs">
              <h2 className="text-sm font-bold text-[#1F261E]">Bagikan &amp; Cetak</h2>
              <div className="mt-3.5 space-y-2.5">
                <button
                  type="button"
                  onClick={handleShareWhatsApp}
                  className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-[#F3DF7C] py-3 text-xs font-bold text-[#1F261E] transition-colors hover:bg-[#E7D065] sm:text-sm"
                >
                  <MessageSquareShare className="h-4 w-4" />
                  <span>Kirim ke WhatsApp</span>
                </button>

                <button
                  type="button"
                  onClick={handlePrint}
                  className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-[#263024] py-3 text-xs font-bold text-white transition-colors hover:bg-[#1B231A] sm:text-sm"
                >
                  <Printer className="h-4 w-4" />
                  <span>Cetak / Simpan PDF</span>
                </button>

                <button
                  type="button"
                  onClick={handleCopyText}
                  className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl border border-[#D9DDD7] bg-white py-3 text-xs font-semibold text-[#1F261E] transition-colors hover:bg-[#F3F5F1] sm:text-sm"
                >
                  {copied ? <Check className="h-4 w-4 text-[#2E7D2B]" /> : <Copy className="h-4 w-4" />}
                  <span>{copied ? 'Teks Disalin!' : 'Salin Teks'}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Right Column: Printable Factual Summary Sheet (matches TaniLereng — Ringkasan.png) */}
          <div className="lg:col-span-8 xl:col-span-9">
            <article className="rounded-3xl border border-[#E5E7E3] bg-white p-6 shadow-2xs sm:p-8 print:rounded-none print:border-0 print:p-0 print:shadow-none">
              <h1 className="text-lg font-extrabold tracking-tight text-[#1F261E] uppercase sm:text-xl">
                RINGKASAN FAKTA KONDISI LAHAN
              </h1>
              <p className="mt-1 text-xs text-neutral-500 sm:text-sm">
                {farmCard.group_name} | {farmCard.district_name}, {farmCard.city_name} |{' '}
                {todayFormatted}
              </p>

              {/* Official MAGMA Zone Bar */}
              <div className="mt-5 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#E5E7E3] bg-[#FBFBF9] px-4 py-3 text-xs">
                <p className="text-neutral-700">
                  Zona MAGMA: <strong className="uppercase">{primaryZoneLabel}</strong> | Diambil:{' '}
                  {fetchedTime} | Sumber: <strong>MAGMA Indonesia, PVMBG</strong>
                </p>
                <span className="rounded-full bg-[#F3DF7C] px-3 py-0.5 text-[11px] font-bold text-[#1F261E] uppercase">
                  {primaryZoneLabel}
                </span>
              </div>

              {/* Factual Table Per Blok */}
              <div className="mt-5 overflow-x-auto rounded-2xl border border-[#E5E7E3]">
                <table className="w-full min-w-[540px] border-collapse text-left text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-[#E5E7E3] bg-[#F8F9F7] text-xs font-bold text-[#1F261E]">
                      <th className="px-4 py-3">Blok</th>
                      <th className="px-4 py-3">Cek Terakhir</th>
                      <th className="px-4 py-3">Catatan</th>
                      <th className="px-4 py-3">Temuan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ECEEE9]">
                    {rows.map((r) => (
                      <tr key={r.block.id} className="bg-white">
                        <td className="px-4 py-3.5 font-bold text-[#1F261E]">
                          {r.block.name.split('(')[0].trim()}
                          {r.block.owner_name ? ` (${r.block.owner_name})` : ''}
                        </td>
                        <td className="px-4 py-3.5 text-neutral-600">{r.lastCheckDate}</td>
                        <td className="px-4 py-3.5 text-neutral-700">
                          {r.latestNote ? (
                            <>
                              {r.notesCount} {r.latestNote.tags?.[0] || 'Catatan'}
                              {r.latestNote.crack_width_mm != null
                                ? ` (${r.latestNote.crack_width_mm} mm)`
                                : ''}
                            </>
                          ) : (
                            '0 Temuan'
                          )}
                        </td>
                        <td className="px-4 py-3.5 text-neutral-700">
                          <div className="flex items-center gap-3">
                            {includeThumbnails && r.latestNote && (
                              r.latestNote.photo_data_url ? (
                                <img
                                  src={r.latestNote.photo_data_url}
                                  alt="Foto temuan"
                                  className="h-10 w-10 shrink-0 rounded-lg border border-[#E5E7E3] object-cover"
                                />
                              ) : (
                                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#E5E7E3] bg-[#F8F9F7] text-neutral-300">
                                  <ImageIcon className="h-4 w-4" />
                                </span>
                              )
                            )}
                            <span className="line-clamp-2 text-xs">
                              {r.latestNote
                                ? r.latestNote.note_text
                                : 'Tidak ditemukan saat dicek'}
                            </span>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Kartu Kebun Contacts Box */}
              {includeContacts && (
                <div className="mt-5 rounded-2xl border border-[#E5E7E3] bg-[#FBFBF9] px-4 py-3.5 text-xs">
                  <p className="font-bold text-[#1F261E]">
                    Kartu Kebun (Diisi pengelola setempat)
                  </p>
                  <p className="mt-1 text-neutral-600">
                    BPBD: {farmCard.bpbd_contact || '-'} | PPL: {farmCard.ppl_contact || '-'} |
                    Titik Kumpul: {farmCard.assembly_point || '-'}
                  </p>
                </div>
              )}

              {/* Mandatory Factual Disclaimer */}
              <p className="mt-5 text-[11px] leading-relaxed text-neutral-500">
                Catatan pengguna, belum diverifikasi, bukan status resmi. Sumber data resmi:{' '}
                <strong>MAGMA Indonesia, PVMBG</strong>. Bukan kanal peringatan resmi PVMBG.
              </p>
            </article>
          </div>
        </div>
      </PageTransition>
    </AppShell>
  );
}

function ToggleRow({ label, checked, onChange }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-3 select-none">
      <span className="text-xs font-medium text-neutral-700">{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
          checked ? 'bg-[#263024]' : 'bg-neutral-300'
        }`}
      >
        <span
          className={`inline-block h-4.5 w-4.5 rounded-full transition-transform ${
            checked ? 'translate-x-5.5 bg-[#F3DF7C]' : 'translate-x-1 bg-white'
          }`}
        />
      </button>
    </label>
  );
}
