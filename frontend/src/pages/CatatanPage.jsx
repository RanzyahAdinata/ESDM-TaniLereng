import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Camera,
  Image as ImageIcon,
  MapPin,
  Download,
  Trash2,
  X,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import AppShell from '../components/AppShell.jsx';
import PageTransition from '../components/PageTransition.jsx';
import { useWorkspace } from '../context/WorkspaceContext.jsx';
import {
  OBSERVATION_TAGS,
  compressImageStripExif,
} from '../services/localStore.js';

export default function CatatanPage() {
  const [searchParams] = useSearchParams();
  const {
    blocks,
    notes,
    selectedBlock,
    saveNote,
    deleteNote,
    exportBackupJson,
  } = useWorkspace();

  const initialBlockId = searchParams.get('block') || selectedBlock?.id || blocks[0]?.id || '';
  const initialTag = searchParams.get('tag') || 'Retakan tanah';

  const cameraInputRef = useRef(null);
  const galleryInputRef = useRef(null);

  const [blockId, setBlockId] = useState(initialBlockId);
  const [observedAt, setObservedAt] = useState(() => new Date().toISOString().slice(0, 10));
  const [reporter, setReporter] = useState('');
  const [selectedTags, setSelectedTags] = useState([
    OBSERVATION_TAGS.includes(initialTag) ? initialTag : 'Retakan tanah',
  ]);
  const [crackWidth, setCrackWidth] = useState('');
  const [noteText, setNoteText] = useState('');
  const [coords, setCoords] = useState(() => {
    const b = blocks.find((x) => x.id === initialBlockId) || blocks[0];
    return b ? { lat: b.lat, lng: b.lng, accuracy: null } : { lat: null, lng: null, accuracy: null };
  });
  const [photoDataUrl, setPhotoDataUrl] = useState('');
  const [photoError, setPhotoError] = useState('');
  const [gpsStatus, setGpsStatus] = useState('');
  const [savedFeedback, setSavedFeedback] = useState('');
  const [filterBlockId, setFilterBlockId] = useState('all');

  // Keep selected blockId valid whenever user switches region/blocks
  useEffect(() => {
    if (blocks.length === 0) return;
    const exists = blocks.some((b) => b.id === blockId);
    if (!exists) {
      const target = blocks[0];
      setBlockId(target.id);
      setCoords({ lat: target.lat, lng: target.lng, accuracy: null });
      setFilterBlockId('all');
    }
  }, [blocks, blockId]);

  function toggleTag(tag) {
    setSelectedTags((prev) =>
      prev.includes(tag) ? (prev.length > 1 ? prev.filter((t) => t !== tag) : prev) : [...prev, tag]
    );
  }

  async function handlePhotoSelected(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoError('');
    try {
      const compressed = await compressImageStripExif(file, 1280, 0.78);
      setPhotoDataUrl(compressed);
    } catch (err) {
      setPhotoError(err.message);
    } finally {
      e.target.value = '';
    }
  }

  function handleGetGps() {
    if (!navigator.geolocation) {
      setGpsStatus('Peramban tidak mendukung GPS; memakai koordinat blok.');
      return;
    }
    setGpsStatus('Mengambil titik GPS...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({
          lat: Number(pos.coords.latitude.toFixed(5)),
          lng: Number(pos.coords.longitude.toFixed(5)),
          accuracy: Math.round(pos.coords.accuracy),
        });
        setGpsStatus(`GPS akurat ±${Math.round(pos.coords.accuracy)} m`);
      },
      () => {
        const b = blocks.find((x) => x.id === blockId);
        if (b) setCoords({ lat: b.lat, lng: b.lng, accuracy: null });
        setGpsStatus('Izin GPS ditolak; memakai titik koordinat blok.');
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!noteText.trim() || !blockId) return;

    await saveNote({
      block_id: blockId,
      observed_at: observedAt,
      reporter: reporter.trim() || 'Koordinator',
      tags: selectedTags,
      note_text: noteText.trim(),
      crack_width_mm: crackWidth !== '' ? Number(crackWidth) : null,
      lat: coords.lat,
      lng: coords.lng,
      accuracy_m: coords.accuracy,
      photo_data_url: photoDataUrl || '',
    });

    setNoteText('');
    setCrackWidth('');
    setPhotoDataUrl('');
    setSavedFeedback('Catatan berhasil disimpan.');
    setTimeout(() => setSavedFeedback(''), 3000);
  }

  // Only display notes belonging to active region's blocks (zero orphaned notes!)
  const activeBlockIds = useMemo(() => new Set(blocks.map((b) => b.id)), [blocks]);

  const filteredNotes = useMemo(() => {
    const validNotes = notes.filter((n) => activeBlockIds.has(n.block_id));
    if (filterBlockId === 'all') return validNotes;
    return validNotes.filter((n) => n.block_id === filterBlockId);
  }, [notes, activeBlockIds, filterBlockId]);

  const blockNameMap = useMemo(() => {
    const map = {};
    blocks.forEach((b) => {
      map[b.id] = b.name;
    });
    return map;
  }, [blocks]);

  return (
    <AppShell>
      <PageTransition className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Right Column on Desktop (First on Mobile): Catat Kondisi Lapangan */}
          <div className="order-1 lg:order-2 lg:col-span-5 xl:col-span-4">
            <form
              onSubmit={handleSubmit}
              className="rounded-3xl border border-[#E5E7E3] bg-white p-5 shadow-2xs sm:p-6"
            >
              <h1 className="text-base font-bold text-[#1F261E] sm:text-lg">
                Catat Kondisi Lapangan
              </h1>

              {/* Hidden File Inputs (Camera + Gallery) */}
              <input
                ref={cameraInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                capture="environment"
                onChange={handlePhotoSelected}
                className="hidden"
              />
              <input
                ref={galleryInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handlePhotoSelected}
                className="hidden"
              />

              {/* Photo Action Buttons */}
              <div className="mt-4 grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => cameraInputRef.current?.click()}
                  className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-2xl bg-[#263024] py-3 text-xs font-semibold text-white transition-colors hover:bg-[#1B231A]"
                >
                  <Camera className="h-4 w-4" />
                  <span>Foto Kamera</span>
                </button>
                <button
                  type="button"
                  onClick={() => galleryInputRef.current?.click()}
                  className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-2xl border border-[#D9DDD7] bg-white py-3 text-xs font-semibold text-[#1F261E] transition-colors hover:bg-[#F3F5F1]"
                >
                  <ImageIcon className="h-4 w-4" />
                  <span>Galeri</span>
                </button>
              </div>

              {photoError && (
                <p className="mt-2 flex items-center gap-1.5 text-xs text-red-600">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  <span>{photoError}</span>
                </p>
              )}

              {photoDataUrl && (
                <div className="relative mt-3 overflow-hidden rounded-2xl border border-[#E5E7E3]">
                  <img
                    src={photoDataUrl}
                    alt="Pratinjau foto lapangan"
                    className="h-40 w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => setPhotoDataUrl('')}
                    className="absolute top-2 right-2 cursor-pointer rounded-full bg-black/60 p-1.5 text-white hover:bg-black/80"
                    aria-label="Hapus foto"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                  <span className="absolute bottom-2 left-2 rounded-full bg-black/60 px-2.5 py-0.5 text-[10px] text-white">
                    Terkompresi (EXIF dihapus)
                  </span>
                </div>
              )}

              {/* Block & Date Row */}
              <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-12">
                <select
                  value={blockId}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    setBlockId(nextId);
                    const b = blocks.find((x) => x.id === nextId);
                    if (b) setCoords({ lat: b.lat, lng: b.lng, accuracy: null });
                  }}
                  className="rounded-xl border border-neutral-300 bg-white px-3 py-2.5 text-xs font-medium text-[#1F261E] focus:border-[#263024] focus:outline-none sm:col-span-7"
                >
                  {blocks.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
                <input
                  type="date"
                  value={observedAt}
                  onChange={(e) => setObservedAt(e.target.value)}
                  className="rounded-xl border border-neutral-300 bg-white px-3 py-2.5 text-xs text-[#1F261E] focus:border-[#263024] focus:outline-none sm:col-span-5"
                />
              </div>

              {/* Reporter */}
              <input
                type="text"
                value={reporter}
                onChange={(e) => setReporter(e.target.value)}
                placeholder="Pelapor: cth. Pak Budi (Petani)"
                className="mt-3 w-full rounded-xl border border-neutral-300 bg-[#FBFBF9] px-3.5 py-2.5 text-xs text-[#1F261E] placeholder:text-neutral-400 focus:border-[#263024] focus:bg-white focus:outline-none"
              />

              {/* Non-Score Tags */}
              <div className="mt-3.5 flex flex-wrap gap-2">
                {OBSERVATION_TAGS.map((tag) => {
                  const active = selectedTags.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => toggleTag(tag)}
                      className={`cursor-pointer rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                        active
                          ? 'bg-[#F3DF7C] text-[#1F261E] ring-1 ring-[#263024]/20'
                          : 'border border-[#E2E5DF] bg-[#F8F9F7] text-neutral-600 hover:bg-neutral-100'
                      }`}
                    >
                      {tag}
                    </button>
                  );
                })}
              </div>

              {/* Crack Width (Optional) + GPS */}
              <div className="mt-3.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <div className="flex items-center justify-between rounded-xl border border-neutral-300 bg-white px-3 py-2 text-xs">
                  <span className="text-neutral-500">Lebar Retakan:</span>
                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      min="0"
                      step="0.5"
                      value={crackWidth}
                      onChange={(e) => setCrackWidth(e.target.value)}
                      placeholder="-"
                      className="w-12 text-right font-semibold text-[#1F261E] focus:outline-none"
                    />
                    <span className="text-neutral-400">mm</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleGetGps}
                  className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-neutral-300 bg-[#FBFBF9] px-3 py-2 text-[11px] font-medium text-neutral-700 hover:bg-neutral-100"
                >
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-[#263024]" />
                  <span className="truncate">
                    {coords.lat != null
                      ? `GPS: ${Number(coords.lat).toFixed(4)}, ${Number(coords.lng).toFixed(4)}`
                      : 'Ambil Titik GPS'}
                  </span>
                </button>
              </div>
              {gpsStatus && <p className="mt-1 text-[11px] text-neutral-500">{gpsStatus}</p>}

              {/* Note Textarea */}
              <textarea
                rows={3}
                required
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                placeholder="Tuliskan fakta temuan di lapangan (cth: Retakan memanjang di pinggir saluran atas blok A)..."
                className="mt-3 w-full rounded-xl border border-neutral-300 bg-[#FBFBF9] px-3.5 py-2.5 text-xs text-[#1F261E] placeholder:text-neutral-400 focus:border-[#263024] focus:bg-white focus:outline-none sm:text-sm"
              />

              {/* Submit Button */}
              <button
                type="submit"
                className="mt-4 w-full cursor-pointer rounded-2xl bg-[#F3DF7C] py-3 text-sm font-bold text-[#1F261E] shadow-xs transition-colors hover:bg-[#E7D065]"
              >
                Simpan
              </button>
              <p className="mt-2 text-center text-xs leading-relaxed text-neutral-500">
                Tersimpan di perangkat (bisa dipakai tanpa sinyal) dan otomatis tersinkron saat
                terhubung internet.
              </p>

              {savedFeedback && (
                <p className="mt-2.5 flex items-center justify-center gap-1.5 text-xs font-semibold text-[#2E7D2B]">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>{savedFeedback}</span>
                </p>
              )}
            </form>
          </div>

          {/* Left Column on Desktop (Second on Mobile): Riwayat Observasi */}
          <div className="order-2 lg:order-1 lg:col-span-7 xl:col-span-8">
            <div className="rounded-3xl border border-[#E5E7E3] bg-white p-5 shadow-2xs sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-base font-bold text-[#1F261E] sm:text-lg">
                    Riwayat Observasi ({filteredNotes.length})
                  </h2>

                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => setFilterBlockId('all')}
                      className={`cursor-pointer rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                        filterBlockId === 'all'
                          ? 'bg-[#263024] text-white'
                          : 'bg-[#F3F5F1] text-neutral-600 hover:bg-neutral-200'
                      }`}
                    >
                      Semua
                    </button>
                    {blocks.map((b) => (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => setFilterBlockId(b.id)}
                        className={`cursor-pointer rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                          filterBlockId === b.id
                            ? 'bg-[#263024] text-white'
                            : 'bg-[#F3F5F1] text-neutral-600 hover:bg-neutral-200'
                        }`}
                      >
                        {b.name.split('—')[0].split('(')[0].trim()}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={exportBackupJson}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#D9DDD7] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#1F261E] hover:bg-[#F3F5F1]"
                >
                  <Download className="h-3.5 w-3.5" />
                  Ekspor JSON
                </button>
              </div>

              <p className="mt-3 rounded-xl bg-[#F8F9F7] px-3.5 py-2 text-xs text-neutral-600">
                Seluruh riwayat di bawah adalah <strong>catatan pengguna</strong>, belum
                diverifikasi, dan bukan status resmi PVMBG.
              </p>

              <div className="mt-4 space-y-3.5">
                {filteredNotes.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-[#D9DDD7] bg-[#F8F9F7] p-8 text-center text-xs text-neutral-500">
                    Belum ada catatan observasi untuk filter ini. Gunakan form Catat Kondisi
                    Lapangan di samping untuk mencatat temuan baru.
                  </div>
                ) : (
                  filteredNotes.map((note) => {
                    const blockTitle = blockNameMap[note.block_id] || 'Blok Lahan';
                    const primaryTag = (note.tags && note.tags[0]) || 'Catatan';

                    return (
                      <article
                        key={note.id}
                        className="flex flex-col gap-4 rounded-2xl border border-[#E5E7E3] bg-[#FBFBF9] p-4 sm:flex-row sm:items-start"
                      >
                        {/* Thumbnail */}
                        {note.photo_data_url ? (
                          <img
                            src={note.photo_data_url}
                            alt={primaryTag}
                            className="h-24 w-full shrink-0 rounded-xl object-cover sm:h-20 sm:w-20"
                          />
                        ) : (
                          <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl border border-[#E5E7E3] bg-white text-neutral-300">
                            <ImageIcon className="h-6 w-6" />
                          </div>
                        )}

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div>
                              <h3 className="text-sm font-bold text-[#1F261E]">
                                {primaryTag}
                                {note.crack_width_mm != null && note.crack_width_mm !== ''
                                  ? ` | ${note.crack_width_mm} mm`
                                  : ''}
                              </h3>
                              <p className="mt-0.5 text-xs text-neutral-500">
                                {blockTitle} | {note.reporter || 'Koordinator'} |{' '}
                                {note.observed_at}
                              </p>
                            </div>

                            <div className="flex items-center gap-1.5">
                              <span className="rounded-full border border-[#E2E5DF] bg-white px-2.5 py-0.5 text-[11px] font-semibold text-neutral-600">
                                {!note.sync_status || note.sync_status === 'Tersimpan di HP'
                                  ? 'Tersimpan'
                                  : note.sync_status}
                              </span>
                              <button
                                type="button"
                                onClick={() => deleteNote(note.id)}
                                title="Hapus catatan"
                                className="cursor-pointer rounded-lg p-1 text-neutral-400 hover:bg-neutral-200/60 hover:text-neutral-700"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>

                          <p className="mt-2 text-sm leading-relaxed text-neutral-700">
                            {note.note_text}
                          </p>
                        </div>
                      </article>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </div>
      </PageTransition>
    </AppShell>
  );
}
