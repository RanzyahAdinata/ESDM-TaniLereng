import { useMemo, useState } from 'react';
import { MessageSquareShare, Printer, Copy, Check, Image as ImageIcon, CloudRain } from 'lucide-react';
import AppShell from '../components/AppShell.jsx';
import PageTransition from '../components/PageTransition.jsx';
import { useWorkspace } from '../context/WorkspaceContext.jsx';
import { extractZoneLabel, getZoneTheme } from '../components/MagmaStatusCards.jsx';
import { DEFAULT_CHECKLIST_ITEMS } from '../services/localStore.js';

const CHECK_ITEM_LABELS = Object.fromEntries(
  DEFAULT_CHECKLIST_ITEMS.map((i) => [i.kode, i.judul])
);

export default function RingkasanPage() {
  const { farmCard, blocks, checks, notes, zoneByBlock, weatherByBlock } = useWorkspace();

  const [scope, setScope] = useState('all'); // 'all' or block.id
  const [includeContacts, setIncludeContacts] = useState(true);
  const [includeThumbnails, setIncludeThumbnails] = useState(true);
  const [copied, setCopied] = useState(false);

  const scopedBlocks = useMemo(() => {
    if (scope === 'all') return blocks;
    const found = blocks.filter((b) => b.id === scope);
    return found.length > 0 ? found : blocks;
  }, [blocks, scope]);

  const primaryBlock = scopedBlocks[0] || blocks[0];
  const primaryZoneEntry = primaryBlock ? zoneByBlock[primaryBlock.id] : null;
  const primaryZoneLabel = extractZoneLabel(primaryZoneEntry) || 'Lihat peta resmi MAGMA';
  const primaryWeather = primaryBlock ? weatherByBlock[primaryBlock.id]?.data : null;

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

  const todayFullPdf = new Date().toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const pdfDocNumber = `NO. ${String(new Date().getDate()).padStart(2, '0')}`;

  // Combine real Cek Lahan results + real Catatan Observasi + real MAGMA Zone per block
  const rows = useMemo(() => {
    return scopedBlocks.map((b) => {
      const bChecks = checks.filter((c) => c.block_id === b.id && c.submitted === true);
      const lastCheck = bChecks[0] || null;
      const checkItems = lastCheck?.items || [];
      const totalCheckPoints = checkItems.length || 5;
      const checkedPoints = checkItems.filter((i) => i.status !== 'belum_dicek').length;
      const checkTypeLabel =
        lastCheck?.check_type === 'hujan_lebat'
          ? 'Cek Pasca Hujan'
          : lastCheck?.check_type === 'tanda_baru'
            ? 'Cek Tanda Baru'
            : 'Cek Rutin';
      const checkFindings = checkItems
        .filter((i) => i.status === 'ada_temuan')
        .map((i) => CHECK_ITEM_LABELS[i.kode] || i.kode);

      const bNotes = notes.filter((n) => n.block_id === b.id);
      const latestNote = bNotes[0] || null;
      const zoneLabel = extractZoneLabel(zoneByBlock[b.id]);

      return {
        block: b,
        zoneLabel,
        lastCheckDate: lastCheck?.checked_at
          ? new Date(lastCheck.checked_at).toLocaleDateString('id-ID', {
              day: '2-digit',
              month: 'short',
              year: 'numeric',
            })
          : 'Belum dicek',
        checkedPoints,
        totalCheckPoints,
        checkTypeLabel,
        checkFindings,
        notesCount: bNotes.length,
        latestNote,
      };
    });
  }, [scopedBlocks, checks, notes, zoneByBlock]);

  // Build plain-text WhatsApp-ready factual summary (no fabricated scores/assessments!)
  function buildWhatsAppText() {
    const lines = [
      'RINGKASAN FAKTA KONDISI LAHAN — TANILERENG',
      `${farmCard.group_name} | ${farmCard.district_name}, ${farmCard.city_name}`,
      `Tanggal: ${todayFormatted}`,
      '',
      `SUMBER ZONA RESMI: MAGMA Indonesia, PVMBG (Diambil: ${fetchedTime})`,
    ];

    if (primaryWeather) {
      lines.push(
        `CURAH HUJAN 24 JAM (Open-Meteo): ${primaryWeather.last24hMm} mm (Hari ini: ${primaryWeather.todayMm} mm)`
      );
    }

    lines.push('', 'RINGKASAN PER BLOK:');

    rows.forEach((r) => {
      const ownerPart = r.block.owner_name ? ` (${r.block.owner_name})` : '';
      const zonePart = r.zoneLabel ? ` | Zona PVMBG: ${r.zoneLabel.toUpperCase()}` : '';
      const checkPart =
        r.checkedPoints > 0
          ? `Cek: ${r.lastCheckDate} (${r.checkedPoints}/5 poin)`
          : 'Belum dicek';

      let findingSummary = 'Tidak ditemukan tanda saat dicek';
      if (r.latestNote) {
        findingSummary = `${r.latestNote.tags?.[0] || 'Catatan'}${
          r.latestNote.crack_width_mm != null ? ` ${r.latestNote.crack_width_mm} mm` : ''
        } — ${r.latestNote.note_text}`;
      } else if (r.checkFindings.length > 0) {
        findingSummary = `Temuan cek: ${r.checkFindings.join('; ')}`;
      } else if (r.checkedPoints === 0) {
        findingSummary = 'Belum ada catatan lapangan';
      }

      lines.push(
        `- ${r.block.name}${ownerPart}${zonePart} | ${checkPart} | ${r.notesCount} Catatan | ${findingSummary}`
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
      {/* Interactive Web View (hidden during print/PDF export) */}
      <PageTransition className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6 lg:px-8 print:hidden">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left Column: Cakupan Ringkasan + Bagikan & Cetak (hidden on print) */}
          <div className="space-y-4 lg:col-span-4 xl:col-span-3 print:hidden">
            <div className="rounded-3xl border border-[#E5E7E3] bg-white p-5 shadow-2xs">
              <h2 className="text-[15px] font-extrabold text-[#1F261E]">Cakupan Ringkasan</h2>

              <select
                value={scope}
                onChange={(e) => setScope(e.target.value)}
                className="mt-3 w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2.5 text-sm font-medium text-[#1F261E] focus:border-[#263024] focus:outline-none"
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

            <div className="rounded-3xl border border-[#E5E7E3] bg-white p-5 shadow-2xs">
              <h2 className="text-[15px] font-extrabold text-[#1F261E]">Bagikan &amp; Cetak</h2>
              <div className="mt-3.5 space-y-2.5">
                <button
                  type="button"
                  onClick={handleShareWhatsApp}
                  className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-[#F3DF7C] py-3 text-sm font-bold text-[#1F261E] transition-colors hover:bg-[#E7D065]"
                >
                  <MessageSquareShare className="h-4 w-4" />
                  <span>Kirim ke WhatsApp</span>
                </button>

                <button
                  type="button"
                  onClick={handlePrint}
                  className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-[#263024] py-3 text-sm font-bold text-white transition-colors hover:bg-[#1B231A]"
                >
                  <Printer className="h-4 w-4" />
                  <span>Cetak / Simpan PDF</span>
                </button>

                <button
                  type="button"
                  onClick={handleCopyText}
                  className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl border border-[#D9DDD7] bg-white py-3 text-sm font-semibold text-[#1F261E] transition-colors hover:bg-[#F3F5F1]"
                >
                  {copied ? (
                    <Check className="h-4 w-4 text-[#6B855D]" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                  <span>{copied ? 'Teks Disalin!' : 'Salin Teks'}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Right Column: Printable Factual Summary Sheet */}
          <div className="lg:col-span-8 xl:col-span-9">
            <article className="rounded-3xl border border-[#E5E7E3] bg-white p-6 shadow-2xs sm:p-8 print:rounded-none print:border-0 print:p-0 print:shadow-none">
              <h1 className="text-lg font-extrabold tracking-tight text-[#1F261E] uppercase sm:text-xl">
                RINGKASAN FAKTA KONDISI LAHAN
              </h1>
              <p className="mt-1 text-xs font-medium text-neutral-600 sm:text-sm">
                {farmCard.group_name} | {farmCard.district_name}, {farmCard.city_name} |{' '}
                {todayFormatted}
              </p>

              {/* Official MAGMA + Rainfall Facts Bar */}
              <div className="mt-5 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#E5E7E3] bg-[#FBFBF9] px-4 py-3 text-xs">
                <p className="text-neutral-700">
                  Sumber Resmi: <strong>MAGMA Indonesia, PVMBG</strong> &bull; Diambil:{' '}
                  {fetchedTime}
                  {primaryWeather && (
                    <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-sky-50 px-2.5 py-0.5 font-semibold text-sky-900 ring-1 ring-sky-200">
                      <CloudRain className="h-3 w-3" />
                      Hujan 24j: {primaryWeather.last24hMm} mm (Open-Meteo)
                    </span>
                  )}
                </p>
                <span
                  className={`rounded-full px-3 py-0.5 text-xs font-bold uppercase ${getZoneTheme(primaryZoneLabel).badgeClass}`}
                >
                  {primaryZoneLabel}
                </span>
              </div>

              {/* Factual Table Per Blok (accurate per-block Zone + Cek Lahan + Catatan!) */}
              <div className="mt-5 overflow-x-auto rounded-2xl border border-[#E5E7E3]">
                <table className="w-full min-w-[600px] border-collapse text-left text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-[#E5E7E3] bg-[#F8F9F7] text-xs font-bold text-[#1F261E]">
                      <th className="px-4 py-3">Blok &amp; Zona PVMBG</th>
                      <th className="px-4 py-3">Cek Terakhir</th>
                      <th className="px-4 py-3">Ringkasan Fakta</th>
                      <th className="px-4 py-3">Catatan Terbaru</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ECEEE9]">
                    {rows.map((r) => (
                      <tr key={r.block.id} className="bg-white align-top">
                        <td className="px-4 py-3.5">
                          <p className="font-bold text-[#1F261E]">
                            {r.block.name}
                            {r.block.owner_name ? ` (${r.block.owner_name})` : ''}
                          </p>
                          <div className="mt-1 flex flex-wrap items-center gap-1.5">
                            <span className="text-xs text-neutral-500">{r.block.land_type}</span>
                            {r.zoneLabel && (
                              <span
                                className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${getZoneTheme(r.zoneLabel).badgeClass}`}
                              >
                                {r.zoneLabel}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-neutral-700">
                          <p className="font-medium">{r.lastCheckDate}</p>
                          <p className="text-xs text-neutral-500">
                            {r.checkedPoints > 0
                              ? `${r.checkTypeLabel} (${r.checkedPoints}/${r.totalCheckPoints} poin)`
                              : 'Belum diperiksa'}
                          </p>
                        </td>
                        <td className="px-4 py-3.5 text-neutral-700">
                          <p className="font-semibold">
                            {r.notesCount} Catatan
                            {r.checkFindings.length > 0
                              ? ` • ${r.checkFindings.length} Temuan Cek`
                              : ''}
                          </p>
                          {r.checkFindings.length > 0 && (
                            <p className="mt-0.5 text-xs text-neutral-600">
                              {r.checkFindings[0]}
                            </p>
                          )}
                        </td>
                        <td className="px-4 py-3.5 text-neutral-700">
                          <div className="flex items-start gap-3">
                            {includeThumbnails && r.latestNote && (
                              r.latestNote.photo_data_url ? (
                                <img
                                  src={r.latestNote.photo_data_url}
                                  alt="Foto temuan"
                                  className="h-11 w-11 shrink-0 rounded-lg border border-[#E5E7E3] object-cover"
                                />
                              ) : (
                                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-[#E5E7E3] bg-[#F8F9F7] text-neutral-300">
                                  <ImageIcon className="h-4 w-4" />
                                </span>
                              )
                            )}
                            <div className="text-xs leading-relaxed">
                              {r.latestNote ? (
                                <>
                                  <p className="font-bold text-[#1F261E]">
                                    {r.latestNote.tags?.[0] || 'Catatan'}
                                    {r.latestNote.crack_width_mm != null
                                      ? ` (${r.latestNote.crack_width_mm} mm)`
                                      : ''}
                                  </p>
                                  <p className="line-clamp-2 text-neutral-600">
                                    {r.latestNote.note_text}
                                  </p>
                                </>
                              ) : r.checkedPoints > 0 && r.checkFindings.length === 0 ? (
                                <span className="text-neutral-600">
                                  Tidak ditemukan tanda saat dicek
                                </span>
                              ) : (
                                <span className="text-neutral-500">Belum ada catatan</span>
                              )}
                            </div>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Kartu Kebun Contacts Box */}
              {includeContacts && (
                <div className="mt-5 rounded-2xl border border-[#E5E7E3] bg-[#FBFBF9] px-4 py-3.5 text-xs sm:text-sm">
                  <p className="font-bold text-[#1F261E]">
                    Kartu Kebun (Diisi pengelola setempat)
                  </p>
                  <p className="mt-1 text-neutral-700">
                    BPBD: {farmCard.bpbd_contact || '-'} | PPL: {farmCard.ppl_contact || '-'} |
                    Titik Kumpul: {farmCard.assembly_point || '-'}
                  </p>
                </div>
              )}

              {/* Mandatory Factual Disclaimer */}
              <p className="mt-5 text-xs leading-relaxed text-neutral-600">
                Catatan pengguna, belum diverifikasi, bukan status resmi. Sumber data resmi:{' '}
                <strong>MAGMA Indonesia, PVMBG</strong>. Bukan kanal peringatan resmi PVMBG.
              </p>
            </article>
          </div>
        </div>
      </PageTransition>

      {/* Dedicated A4 PDF Print Layout (exact template design with live user & PVMBG data) */}
      <section
        aria-label="Format Cetak PDF Ringkasan Fakta Kondisi Lahan"
        className="relative hidden min-h-[297mm] w-full flex-col justify-between overflow-hidden bg-[#FAFBF8] px-[16mm] pt-[12mm] pb-[14mm] text-[#1F261E] print:flex"
      >
        {/* Main Content above bottom sage hill waves */}
        <div className="relative z-10">
          {/* Top Document Bar */}
          <div className="flex items-center justify-between text-[11px] font-semibold">
            <p className="text-[#1F261E]">
              Tani<span className="text-[#6B855D]">Lereng</span>{' '}
              <span className="font-normal text-neutral-600">
                &ndash; Jujur di Data, Sigap di Lereng
              </span>
            </p>
            <span className="font-bold tracking-wider text-[#1F261E]">{pdfDocNumber}</span>
          </div>

          {/* Brand Icon + Main Heading */}
          <div className="mt-6">
            <img
              src="/assets/favicon.png"
              alt="Logo TaniLereng"
              className="h-12 w-12 object-contain"
            />
            <h1 className="mt-4 text-[26px] font-black tracking-tight text-[#1F261E]">
              RINGKASAN FAKTA KONDISI LAHAN
            </h1>
          </div>

          {/* 2-Column Metadata Header */}
          <div className="mt-5 grid grid-cols-12 gap-6 text-[12.5px] leading-relaxed">
            <div className="col-span-6 space-y-2">
              <p>
                <strong className="text-[#1F261E]">Tanggal:</strong>{' '}
                <span className="text-neutral-700">{todayFullPdf}</span>
              </p>
              <div>
                <p className="font-bold text-[#1F261E]">Lokasi:</p>
                <p className="mt-0.5 text-neutral-700">
                  {farmCard.group_name || 'Kelompok Tani Lereng'}
                </p>
                <p className="text-neutral-700">
                  {[farmCard.district_name, farmCard.city_name, farmCard.province_name]
                    .filter(Boolean)
                    .join(', ')}
                </p>
              </div>
            </div>

            <div className="col-span-6 space-y-2">
              <p>
                <strong className="text-[#1F261E]">Sumber Resmi:</strong>{' '}
                <span className="text-neutral-700">MAGMA Indonesia, PVMBG</span>
              </p>
              <p>
                <strong className="text-[#1F261E]">Diambil:</strong>{' '}
                <span className="text-neutral-700">{fetchedTime}</span>
              </p>
              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                {primaryWeather && (
                  <span className="rounded-lg border border-sky-500/80 bg-white px-3 py-1 text-[10.5px] font-bold tracking-wide text-sky-700 uppercase">
                    HUJAN 24J: {primaryWeather.last24hMm}mm (Open-Meteo)
                  </span>
                )}
                <span
                  className={`rounded-lg border px-3 py-1 text-[10.5px] font-bold tracking-wide uppercase ${
                    primaryZoneLabel.toLowerCase().includes('tinggi')
                      ? 'border-red-400 bg-red-50 text-red-800'
                      : primaryZoneLabel.toLowerCase().includes('menengah')
                        ? 'border-amber-400 bg-amber-50 text-amber-800'
                        : 'border-emerald-400 bg-emerald-50 text-emerald-800'
                  }`}
                >
                  {primaryZoneLabel}
                </span>
              </div>
            </div>
          </div>

          {/* Main Factual Table with Sage Green Header */}
          <div className="mt-7 overflow-hidden rounded-2xl border border-[#D8DFD4] bg-white">
            <table className="w-full border-collapse text-left text-[12px]">
              <thead>
                <tr className="bg-[#BCCBB5] text-[#1F261E]">
                  <th className="w-[44%] px-4 py-3 font-bold">Blok &amp; Zona PVMBG</th>
                  <th className="w-[24%] px-4 py-3 font-bold">Cek Terakhir</th>
                  <th className="w-[32%] px-4 py-3 font-bold">Ringkasan Fakta</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECEEE9]">
                {rows.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="px-4 py-6 text-center text-neutral-500">
                      Belum ada blok lahan pertanian yang terdaftar pada wilayah ini.
                    </td>
                  </tr>
                ) : (
                  rows.map((r) => (
                    <tr key={r.block.id} className="align-top">
                      <td className="px-4 py-3.5">
                        <p className="font-bold text-[#1F261E]">
                          {r.block.name}
                          {r.block.owner_name ? ` (${r.block.owner_name})` : ''}
                        </p>
                        <div className="mt-1.5 flex flex-wrap items-center gap-2">
                          <span className="text-[11px] text-neutral-500">
                            {r.block.land_type || 'Pertanian Lereng'}
                          </span>
                          {r.zoneLabel && (
                            <span
                              className={`rounded-md border px-2.5 py-0.5 text-[9.5px] font-bold uppercase ${
                                r.zoneLabel.toLowerCase().includes('tinggi')
                                  ? 'border-red-300 bg-red-50 text-red-800'
                                  : r.zoneLabel.toLowerCase().includes('menengah')
                                    ? 'border-amber-300 bg-amber-50 text-amber-800'
                                    : 'border-emerald-300 bg-emerald-50 text-emerald-800'
                              }`}
                            >
                              {r.zoneLabel}
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="px-4 py-3.5">
                        <p className="font-bold text-[#1F261E]">{r.lastCheckDate}</p>
                        <p className="mt-0.5 text-[11px] text-neutral-500">
                          {r.checkedPoints > 0
                            ? `${r.checkedPoints}/${r.totalCheckPoints} poin (${r.checkTypeLabel})`
                            : 'Belum Diperiksa'}
                        </p>
                      </td>

                      <td className="px-4 py-3.5">
                        <div className="flex items-start gap-2.5">
                          <div className="min-w-0 flex-1">
                            <p className="font-bold text-[#1F261E]">{r.notesCount} Catatan</p>
                            {r.latestNote ? (
                              <p className="mt-0.5 text-[11px] leading-snug text-neutral-600">
                                <strong>{r.latestNote.tags?.[0] || 'Temuan'}:</strong>{' '}
                                {r.latestNote.note_text}
                              </p>
                            ) : r.checkFindings.length > 0 ? (
                              <p className="mt-0.5 text-[11px] leading-snug text-neutral-600">
                                Temuan: {r.checkFindings.join(', ')}
                              </p>
                            ) : r.checkedPoints > 0 ? (
                              <p className="mt-0.5 text-[11px] text-neutral-500">
                                Tidak ditemukan tanda saat dicek
                              </p>
                            ) : null}
                          </div>
                          {includeThumbnails && r.latestNote?.photo_data_url && (
                            <img
                              src={r.latestNote.photo_data_url}
                              alt="Foto temuan"
                              className="h-11 w-11 shrink-0 rounded-lg border border-[#E5E7E3] object-cover"
                            />
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Bottom 2-Column Info Cards (Kartu Kebun + Mandatory Disclaimer) */}
          <div className="mt-5 grid grid-cols-2 gap-4 text-[11px] leading-relaxed">
            {includeContacts && (
              <div className="rounded-2xl border border-[#D8DFD4] bg-white/95 px-4 py-3.5">
                <p className="font-bold text-[#1F261E]">
                  Kartu Kebun (Diisi pengelola setempat)
                </p>
                <p className="mt-1.5 text-neutral-600">
                  BPBD: {farmCard.bpbd_contact || '-'} | PPL: {farmCard.ppl_contact || '-'} | Titik
                  Kumpul: {farmCard.assembly_point || '-'}
                </p>
              </div>
            )}

            <div
              className={`rounded-2xl border border-[#D8DFD4] bg-white/95 px-4 py-3.5 ${
                includeContacts ? '' : 'col-span-2'
              }`}
            >
              <p className="text-neutral-600">
                Catatan pengguna, belum diverifikasi, bukan status resmi. Sumber data resmi:{' '}
                <strong className="text-[#1F261E]">MAGMA Indonesia, PVMBG</strong>. Bukan kanal
                peringatan resmi PVMBG.
              </p>
            </div>
          </div>
        </div>

        {/* Bottom Decorative Layered Sage Hills (matches reference PDF design) */}
        <svg
          aria-hidden="true"
          viewBox="0 0 794 210"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-0 h-[56mm] w-full"
        >
          {/* Darker sage left hill */}
          <path
            d="M0,42 C145,28 290,95 445,180 L445,210 L0,210 Z"
            fill="#6B855D"
          />
          {/* Lighter sage sweeping right wave */}
          <path
            d="M28,210 C190,115 390,118 560,126 C665,131 735,96 794,42 L794,210 Z"
            fill="#BDCBB6"
          />
        </svg>

        {/* Bottom-Right Page Indicator */}
        <div className="relative z-10 mt-10 flex justify-end">
          <span className="text-[10.5px] font-semibold text-white">Page 1 of 1</span>
        </div>
      </section>
    </AppShell>
  );
}

function ToggleRow({ label, checked, onChange }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-3 select-none">
      <span className="text-xs font-semibold text-neutral-700 sm:text-sm">{label}</span>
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
