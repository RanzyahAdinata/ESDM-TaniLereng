import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  MessageSquareShare,
  Printer,
  Copy,
  Check,
  Image as ImageIcon,
  CloudRain,
  FileText,
  SlidersHorizontal,
  Layers,
  CheckCircle2,
  NotebookPen,
  Phone,
  UserCheck,
  Flag,
  Sparkles,
} from 'lucide-react';
import AppShell from '../components/AppShell.jsx';
import PageTransition from '../components/PageTransition.jsx';
import { useWorkspace } from '../context/WorkspaceContext.jsx';
import { extractZoneLabel, getZoneTheme } from '../components/MagmaStatusCards.jsx';
import { DEFAULT_CHECKLIST_ITEMS } from '../services/localStore.js';

const CHECK_ITEM_LABELS = Object.fromEntries(
  DEFAULT_CHECKLIST_ITEMS.map((i) => [i.kode, i.judul])
);

export default function RingkasanPage() {
  const {
    farmCard,
    blocks,
    checks,
    notes,
    zoneByBlock,
    weatherByBlock,
    isOnline,
    loadZoneForBlock,
    loadWeatherForBlock,
  } = useWorkspace();

  const [scope, setScope] = useState('all'); // 'all' or block.id
  const [includeContacts, setIncludeContacts] = useState(true);
  const [includeThumbnails, setIncludeThumbnails] = useState(true);
  const [copied, setCopied] = useState(false);

  // Reset scope to 'all' if selected block no longer exists (e.g. after switching region)
  useEffect(() => {
    if (scope !== 'all' && !blocks.some((b) => b.id === scope)) {
      setScope('all');
    }
  }, [blocks, scope]);

  const scopedBlocks = useMemo(() => {
    if (scope === 'all') return blocks;
    const found = blocks.filter((b) => b.id === scope);
    return found.length > 0 ? found : blocks;
  }, [blocks, scope]);

  const primaryBlock = scopedBlocks[0] || blocks[0];
  const primaryZoneEntry = primaryBlock ? zoneByBlock[primaryBlock.id] : null;
  const primaryZoneLabel = extractZoneLabel(primaryZoneEntry) || 'Lihat peta resmi MAGMA';
  const primaryWeather = primaryBlock ? weatherByBlock[primaryBlock.id]?.data : null;

  // Immediately fetch fresh zone & weather for the newly selected scope block if missing or stale (>15 min)
  useEffect(() => {
    if (!isOnline || !primaryBlock) return;
    if (!zoneByBlock[primaryBlock.id]) {
      loadZoneForBlock(primaryBlock);
    }
    const existingWeather = weatherByBlock[primaryBlock.id];
    const fetchedAt = existingWeather?.meta?.diambil_pada
      ? new Date(existingWeather.meta.diambil_pada).getTime()
      : 0;
    const isStale = !fetchedAt || Date.now() - fetchedAt > 15 * 60 * 1000;
    if (!existingWeather || isStale) {
      loadWeatherForBlock(primaryBlock, { refresh: Boolean(existingWeather) });
    }
  }, [isOnline, primaryBlock, zoneByBlock, weatherByBlock, loadZoneForBlock, loadWeatherForBlock]);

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

  const checkedBlocksCount = useMemo(
    () => rows.filter((r) => r.checkedPoints > 0).length,
    [rows]
  );
  const totalNotesCount = useMemo(
    () => rows.reduce((sum, r) => sum + r.notesCount, 0),
    [rows]
  );

  return (
    <AppShell>
      {/* Interactive Web View (hidden during print/PDF export) */}
      <PageTransition className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6 lg:px-8 print:hidden">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left Column: Cakupan Ringkasan + Bagikan & Cetak (2-col side-by-side on tablet md:, hidden on print) */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:col-span-4 lg:grid-cols-1 lg:content-start xl:col-span-3 print:hidden">
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="rounded-3xl border border-[#DCE2D8] bg-white p-5 shadow-xs"
            >
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#EEF4EB] text-[#4E6642]">
                  <SlidersHorizontal className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="text-[15px] font-extrabold text-[#1F261E]">Cakupan Ringkasan</h2>
                  <p className="text-[11px] text-neutral-500">Pilih blok &amp; isi yang disertakan</p>
                </div>
              </div>

              <label className="mt-4 block text-xs font-semibold text-neutral-500">
                Wilayah / Blok Lahan
              </label>
              <select
                value={scope}
                onChange={(e) => setScope(e.target.value)}
                className="mt-1.5 w-full cursor-pointer rounded-xl border border-[#D4DBD0] bg-[#FAFBF9] px-3.5 py-2.5 text-xs font-bold text-[#1F261E] transition-colors focus:border-[#4E6642] focus:bg-white focus:outline-none sm:text-sm"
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

              <div className="mt-4 space-y-3 border-t border-[#ECEEE9] pt-4">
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
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
              className="rounded-3xl border border-[#DCE2D8] bg-white p-5 shadow-xs"
            >
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#263024] text-[#F3DF7C]">
                  <FileText className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="text-[15px] font-extrabold text-[#1F261E]">Bagikan &amp; Cetak</h2>
                  <p className="text-[11px] text-neutral-500">Kirim cepat ke penyuluh atau BPBD</p>
                </div>
              </div>

              <div className="mt-4 space-y-2.5">
                <motion.button
                  type="button"
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={handleShareWhatsApp}
                  className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-[#F3DF7C] py-3 text-sm font-extrabold text-[#1F261E] shadow-[0_3px_0_0_rgba(180,140,10,0.28)] transition-colors hover:bg-[#EAD262]"
                >
                  <MessageSquareShare className="h-4 w-4" />
                  <span>Kirim ke WhatsApp</span>
                </motion.button>

                <motion.button
                  type="button"
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={handlePrint}
                  className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-[#263024] py-3 text-sm font-bold text-white shadow-[0_3px_0_0_rgba(18,24,17,0.3)] transition-colors hover:bg-[#1B231A]"
                >
                  <Printer className="h-4 w-4 text-[#F3DF7C]" />
                  <span>Cetak / Simpan PDF</span>
                </motion.button>

                <motion.button
                  type="button"
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={handleCopyText}
                  className={`flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl border py-3 text-sm font-bold transition-colors ${
                    copied
                      ? 'border-[#6B855D] bg-[#EFF7ED] text-[#2E7D2B]'
                      : 'border-[#CFD8CA] bg-[#FAFBF9] text-[#1F261E] hover:bg-[#F0F4EE]'
                  }`}
                >
                  {copied ? (
                    <Check className="h-4 w-4 text-[#2E7D2B]" />
                  ) : (
                    <Copy className="h-4 w-4 text-[#4E6642]" />
                  )}
                  <span>{copied ? 'Teks Disalin!' : 'Salin Teks Ringkasan'}</span>
                </motion.button>
              </div>
            </motion.div>
          </div>

          {/* Right Column: Rich Botanical Summary Sheet */}
          <div className="lg:col-span-8 xl:col-span-9">
            <article className="overflow-hidden rounded-3xl border border-[#DCE2D8] bg-white shadow-xs print:rounded-none print:border-0 print:p-0 print:shadow-none">
              {/* Botanical Hero Header */}
              <div className="bg-gradient-to-br from-[#263024] via-[#2E3C2B] to-[#3B4E37] px-5 py-5 text-white sm:px-7 sm:py-6">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#F3DF7C] px-2.5 py-0.5 text-[11px] font-extrabold text-[#1F261E]">
                        <Sparkles className="h-3 w-3" />
                        Ringkasan Fakta Kondisi Lahan
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-bold uppercase ${getZoneTheme(primaryZoneLabel).badgeClass}`}
                      >
                        Zona: {primaryZoneLabel}
                      </span>
                    </div>
                    <h1 className="mt-2 text-lg leading-snug font-extrabold text-white sm:text-xl">
                      {scope !== 'all' && primaryBlock ? primaryBlock.name : farmCard.group_name}
                    </h1>
                    <p className="mt-0.5 text-xs text-white/75 sm:text-[13px]">
                      {scope !== 'all' ? `${farmCard.group_name} • ` : ''}
                      {farmCard.district_name}, {farmCard.city_name} &bull; {todayFormatted}
                    </p>
                  </div>

                  <p className="shrink-0 rounded-xl bg-white/12 px-3 py-2 text-[11px] leading-snug text-white/85 backdrop-blur-xs">
                    <span className="block font-bold text-[#F3DF7C]">MAGMA Indonesia, PVMBG</span>
                    <span>Diambil: {fetchedTime}</span>
                  </p>
                </div>

                {/* 4 Compact KPI Summary Chips */}
                <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  <div className="rounded-2xl bg-white/10 px-3.5 py-2.5 backdrop-blur-xs">
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-white/75">
                      <Layers className="h-3 w-3 text-[#F3DF7C]" />
                      Total Blok
                    </span>
                    <p className="mt-0.5 text-base font-extrabold text-white">{rows.length}</p>
                  </div>
                  <div className="rounded-2xl bg-white/10 px-3.5 py-2.5 backdrop-blur-xs">
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-white/75">
                      <CheckCircle2 className="h-3 w-3 text-[#8FD17A]" />
                      Sudah Dicek
                    </span>
                    <p className="mt-0.5 text-base font-extrabold text-white">
                      {checkedBlocksCount}/{rows.length}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-white/10 px-3.5 py-2.5 backdrop-blur-xs">
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-white/75">
                      <NotebookPen className="h-3 w-3 text-[#F3DF7C]" />
                      Total Catatan
                    </span>
                    <p className="mt-0.5 text-base font-extrabold text-white">{totalNotesCount}</p>
                  </div>
                  <div className="rounded-2xl bg-white/10 px-3.5 py-2.5 backdrop-blur-xs">
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-white/75">
                      <CloudRain className="h-3 w-3 text-sky-300" />
                      Hujan 24 Jam
                    </span>
                    <p className="mt-0.5 text-base font-extrabold text-white">
                      {primaryWeather ? `${primaryWeather.last24hMm} mm` : 'Memuat...'}
                    </p>
                    {primaryWeather && (
                      <span className="block truncate text-[10px] text-white/65">
                        Hari ini: {primaryWeather.todayMm} mm
                        {primaryWeather.terrain?.elevationM != null
                          ? ` • ${primaryWeather.terrain.elevationM.toLocaleString('id-ID')} mdpl`
                          : ''}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Table & Contacts Body */}
              <div className="p-5 sm:p-7">
                {/* Factual Table Per Blok (clean pills, zero awkward wraps) */}
                <div className="overflow-x-auto rounded-2xl border border-[#DCE2D8]">
                  <table className="w-full min-w-[640px] border-collapse text-left text-xs sm:text-sm">
                    <thead>
                      <tr className="border-b border-[#DCE2D8] bg-[#F5F8F3] text-[11.5px] font-extrabold tracking-wide text-[#263024] uppercase">
                        <th className="px-4 py-3">Blok &amp; Zona PVMBG</th>
                        <th className="px-4 py-3 whitespace-nowrap">Cek Terakhir</th>
                        <th className="px-4 py-3 whitespace-nowrap">Ringkasan Fakta</th>
                        <th className="px-4 py-3">Catatan Terbaru</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#ECEEE9]">
                      {rows.map((r) => (
                        <tr
                          key={r.block.id}
                          className="bg-white align-top transition-colors hover:bg-[#FAFBF9]"
                        >
                          <td className="px-4 py-3.5">
                            <p className="font-bold text-[#1F261E]">
                              {r.block.name}
                              {r.block.owner_name ? ` (${r.block.owner_name})` : ''}
                            </p>
                            <div className="mt-1 flex flex-wrap items-center gap-1.5">
                              <span className="text-xs text-neutral-500">{r.block.land_type}</span>
                              {r.zoneLabel && (
                                <span
                                  title={r.zoneLabel}
                                  className={`max-w-[160px] truncate rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${getZoneTheme(r.zoneLabel).badgeClass}`}
                                >
                                  {r.zoneLabel}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="px-4 py-3.5 whitespace-nowrap">
                            {r.checkedPoints > 0 ? (
                              <div>
                                <span className="inline-flex items-center gap-1 rounded-full bg-[#EFF7ED] px-2.5 py-0.5 text-[11px] font-bold text-[#2E7D2B]">
                                  <Check className="h-3 w-3" />
                                  {r.lastCheckDate}
                                </span>
                                <p className="mt-1 text-[11px] text-neutral-500">
                                  {r.checkTypeLabel} ({r.checkedPoints}/{r.totalCheckPoints} poin)
                                </p>
                              </div>
                            ) : (
                              <span className="inline-flex items-center rounded-full bg-[#FAF2C3] px-2.5 py-0.5 text-[11px] font-bold text-[#5C4700]">
                                Belum dicek
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3.5 whitespace-nowrap text-neutral-700">
                            <p className="font-bold text-[#1F261E]">
                              {r.notesCount} Catatan
                              {r.checkFindings.length > 0
                                ? ` • ${r.checkFindings.length} Temuan`
                                : ''}
                            </p>
                            {r.checkFindings.length > 0 && (
                              <p className="mt-0.5 max-w-[180px] truncate text-xs text-amber-800">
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
                                  <span className="font-medium text-[#2E7D2B]">
                                    Tidak ditemukan tanda saat dicek
                                  </span>
                                ) : (
                                  <span className="text-neutral-400">Belum ada catatan</span>
                                )}
                              </div>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Kartu Kebun Contacts Grid */}
                {includeContacts && (
                  <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                    <div className="flex items-start gap-2.5 rounded-2xl border border-[#ECEEE9] bg-[#FAFBF9] px-3.5 py-3 text-xs">
                      <Phone className="mt-0.5 h-4 w-4 shrink-0 text-[#6B855D]" />
                      <div className="min-w-0">
                        <span className="block text-[11px] font-medium text-neutral-500">BPBD Setempat</span>
                        <span className="font-bold text-[#1F261E]">{farmCard.bpbd_contact || '-'}</span>
                      </div>
                    </div>
                    <div className="flex items-start gap-2.5 rounded-2xl border border-[#ECEEE9] bg-[#FAFBF9] px-3.5 py-3 text-xs">
                      <UserCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#6B855D]" />
                      <div className="min-w-0">
                        <span className="block text-[11px] font-medium text-neutral-500">Penyuluh (PPL)</span>
                        <span className="font-bold text-[#1F261E]">{farmCard.ppl_contact || '-'}</span>
                      </div>
                    </div>
                    <div className="flex items-start gap-2.5 rounded-2xl border border-[#ECEEE9] bg-[#FAFBF9] px-3.5 py-3 text-xs">
                      <Flag className="mt-0.5 h-4 w-4 shrink-0 text-[#6B855D]" />
                      <div className="min-w-0">
                        <span className="block text-[11px] font-medium text-neutral-500">Titik Kumpul</span>
                        <span className="font-bold text-[#1F261E]">{farmCard.assembly_point || '-'}</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Mandatory Factual Disclaimer */}
                <p className="mt-5 text-xs leading-relaxed text-neutral-500">
                  Catatan pengguna, belum diverifikasi, bukan status resmi. Sumber data resmi:{' '}
                  <strong>MAGMA Indonesia, PVMBG</strong>. Bukan kanal peringatan resmi PVMBG.
                </p>
              </div>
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
