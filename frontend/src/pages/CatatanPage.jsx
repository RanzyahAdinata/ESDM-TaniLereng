import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Camera,
  Image as ImageIcon,
  MapPin,
  Printer,
  Trash2,
  X,
  CheckCircle2,
  AlertCircle,
  Calendar,
  User,
  Ruler,
  NotebookPen,
  Filter,
  Sparkles,
  Crosshair,
  ZoomIn,
  RefreshCw,
  Loader2,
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
    farmCard,
    blocks,
    notes,
    selectedBlock,
    saveNote,
    deleteNote,
  } = useWorkspace();

  const initialBlockId = searchParams.get('block') || selectedBlock?.id || blocks[0]?.id || '';
  const initialTag = searchParams.get('tag') || 'Retakan tanah';

  const cameraInputRef = useRef(null);
  const galleryInputRef = useRef(null);
  const videoRef = useRef(null);
  const streamRef = useRef(null);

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
  const [filterTag, setFilterTag] = useState('all');
  const [lightboxPhoto, setLightboxPhoto] = useState(null);

  // Live WebRTC Camera Modal state (so desktop/laptop opens webcam instead of OS file picker)
  const [cameraModalOpen, setCameraModalOpen] = useState(false);
  const [cameraLoading, setCameraLoading] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [cameraFacing, setCameraFacing] = useState('environment');
  const [hasMultipleCameras, setHasMultipleCameras] = useState(false);

  const stopCameraStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const closeCameraModal = useCallback(() => {
    stopCameraStream();
    setCameraModalOpen(false);
    setCameraLoading(false);
    setCameraError('');
  }, [stopCameraStream]);

  const startCameraStream = useCallback(
    async (facing = 'environment') => {
      stopCameraStream();
      setCameraLoading(true);
      setCameraError('');

      try {
        let stream;
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: {
              facingMode: { ideal: facing },
              width: { ideal: 1280 },
              height: { ideal: 720 },
            },
            audio: false,
          });
        } catch (constraintErr) {
          if (
            constraintErr?.name === 'OverconstrainedError' ||
            constraintErr?.name === 'NotFoundError'
          ) {
            stream = await navigator.mediaDevices.getUserMedia({
              video: true,
              audio: false,
            });
          } else {
            throw constraintErr;
          }
        }

        streamRef.current = stream;

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }

        // Check if device has multiple video inputs (e.g. front + rear camera)
        if (navigator.mediaDevices?.enumerateDevices) {
          const devices = await navigator.mediaDevices.enumerateDevices().catch(() => []);
          const videoInputs = devices.filter((d) => d.kind === 'videoinput');
          setHasMultipleCameras(videoInputs.length > 1);
        }
      } catch (err) {
        if (err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError') {
          setCameraError(
            'Izin akses kamera ditolak. Izinkan kamera di pengaturan peramban atau pilih foto dari galeri.'
          );
        } else if (err?.name === 'NotFoundError' || err?.name === 'DevicesNotFoundError') {
          setCameraError(
            'Kamera tidak ditemukan pada perangkat ini. Anda tetap bisa melampirkan foto dari galeri.'
          );
        } else if (err?.name === 'NotReadableError') {
          setCameraError(
            'Kamera sedang digunakan oleh aplikasi lain. Tutup aplikasi tersebut lalu coba lagi.'
          );
        } else {
          setCameraError(
            'Tidak dapat membuka kamera secara langsung. Silakan coba lagi atau pilih foto dari galeri.'
          );
        }
      } finally {
        setCameraLoading(false);
      }
    },
    [stopCameraStream]
  );

  // Attach active stream if video element mounts slightly after stream resolves
  useEffect(() => {
    if (cameraModalOpen && videoRef.current && streamRef.current) {
      if (videoRef.current.srcObject !== streamRef.current) {
        videoRef.current.srcObject = streamRef.current;
        videoRef.current.play().catch(() => {});
      }
    }
  }, [cameraModalOpen, cameraLoading]);

  // Always stop webcam tracks on unmount
  useEffect(() => () => stopCameraStream(), [stopCameraStream]);

  // Close camera modal with Escape key
  useEffect(() => {
    if (!cameraModalOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') closeCameraModal();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [cameraModalOpen, closeCameraModal]);

  function handleOpenCamera() {
    setPhotoError('');
    if (!navigator.mediaDevices?.getUserMedia) {
      // Graceful fallback for browsers without WebRTC MediaDevices support
      cameraInputRef.current?.click();
      return;
    }
    setCameraModalOpen(true);
    startCameraStream(cameraFacing);
  }

  function handleSwitchCamera() {
    const nextFacing = cameraFacing === 'environment' ? 'user' : 'environment';
    setCameraFacing(nextFacing);
    startCameraStream(nextFacing);
  }

  function handleCapturePhoto() {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) return;

    const maxWidth = 1280;
    let targetWidth = video.videoWidth;
    let targetHeight = video.videoHeight;
    if (targetWidth > maxWidth) {
      targetHeight = Math.round((targetHeight * maxWidth) / targetWidth);
      targetWidth = maxWidth;
    }

    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, targetWidth, targetHeight);

    // Canvas export strips EXIF metadata automatically
    const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
    setPhotoDataUrl(dataUrl);
    setPhotoError('');
    closeCameraModal();
  }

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
    setSavedFeedback('Catatan berhasil disimpan!');
    setTimeout(() => setSavedFeedback(''), 3200);
  }

  // Only display notes belonging to active region's blocks (zero orphaned notes!)
  const activeBlockIds = useMemo(() => new Set(blocks.map((b) => b.id)), [blocks]);

  const validRegionNotes = useMemo(
    () => notes.filter((n) => activeBlockIds.has(n.block_id)),
    [notes, activeBlockIds]
  );

  const filteredNotes = useMemo(() => {
    return validRegionNotes.filter((n) => {
      if (filterBlockId !== 'all' && n.block_id !== filterBlockId) return false;
      if (filterTag !== 'all' && !(Array.isArray(n.tags) && n.tags.includes(filterTag))) {
        return false;
      }
      return true;
    });
  }, [validRegionNotes, filterBlockId, filterTag]);

  const photoCount = useMemo(
    () => validRegionNotes.filter((n) => Boolean(n.photo_data_url)).length,
    [validRegionNotes]
  );

  const blockNameMap = useMemo(() => {
    const map = {};
    blocks.forEach((b) => {
      map[b.id] = b.name;
    });
    return map;
  }, [blocks]);

  function handleExportPdf() {
    window.print();
  }

  const todayFormatted = new Date().toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  return (
    <AppShell>
      <PageTransition className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6 lg:px-8 print:hidden">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Right Column on Desktop (First on Mobile): Guided Catat Kondisi Lapangan Form */}
          <div className="order-1 lg:order-2 lg:col-span-5 xl:col-span-4">
            <motion.form
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              onSubmit={handleSubmit}
              className="overflow-hidden rounded-3xl border border-[#DCE2D8] bg-white shadow-xs"
            >
              {/* Form Header */}
              <div className="border-b border-[#ECEEE9] bg-[#FAFBF9] px-5 py-4 sm:px-6">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#263024] text-[#F3DF7C]">
                    <NotebookPen className="h-4.5 w-4.5" />
                  </span>
                  <div>
                    <h1 className="text-[15px] font-extrabold text-[#1F261E] sm:text-base">
                      Catat Kondisi Lapangan
                    </h1>
                    <p className="text-[11.5px] text-neutral-500">
                      Foto &amp; fakta temuan tersimpan otomatis meski tanpa sinyal.
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-4 p-5 sm:p-6">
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

                {/* Step 1: Foto Bukti Lapangan */}
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-[#1F261E]">
                    1. Foto Lapangan <span className="font-normal text-neutral-400">(opsional)</span>
                  </label>

                  <AnimatePresence mode="wait">
                    {photoDataUrl ? (
                      <motion.div
                        key="photo-preview"
                        initial={{ opacity: 0, scale: 0.97 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.97 }}
                        className="relative overflow-hidden rounded-2xl border border-[#DCE2D8]"
                      >
                        <img
                          src={photoDataUrl}
                          alt="Pratinjau foto lapangan"
                          className="h-40 w-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => setPhotoDataUrl('')}
                          className="absolute top-2 right-2 cursor-pointer rounded-full bg-black/65 p-1.5 text-white transition-colors hover:bg-black/85"
                          aria-label="Hapus foto"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                        <span className="absolute bottom-2 left-2 rounded-full bg-black/65 px-2.5 py-0.5 text-[10px] font-medium text-white backdrop-blur-xs">
                          Terkompresi &bull; EXIF dihapus
                        </span>
                      </motion.div>
                    ) : (
                      <motion.div
                        key="photo-actions"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="grid grid-cols-2 gap-2.5"
                      >
                        <motion.button
                          type="button"
                          whileHover={{ y: -1 }}
                          whileTap={{ scale: 0.97 }}
                          onClick={handleOpenCamera}
                          className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-2xl bg-[#263024] py-3 text-xs font-bold text-white shadow-[0_2px_0_0_rgba(20,28,19,0.25)] transition-colors hover:bg-[#1B231A]"
                        >
                          <Camera className="h-4 w-4 text-[#F3DF7C]" />
                          <span>Foto Kamera</span>
                        </motion.button>
                        <motion.button
                          type="button"
                          whileHover={{ y: -1 }}
                          whileTap={{ scale: 0.97 }}
                          onClick={() => galleryInputRef.current?.click()}
                          className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-2xl border border-[#CFD8CA] bg-[#F5F9F3] py-3 text-xs font-bold text-[#1F261E] shadow-[0_2px_0_0_rgba(38,48,36,0.1)] transition-colors hover:bg-[#E8F1E4]"
                        >
                          <ImageIcon className="h-4 w-4 text-[#4E6642]" />
                          <span>Pilih Galeri</span>
                        </motion.button>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {photoError && (
                    <p className="mt-2 flex items-center gap-1.5 text-xs text-red-600">
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                      <span>{photoError}</span>
                    </p>
                  )}
                </div>

                {/* Step 2: Blok & Tanggal */}
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-[#1F261E]">
                    2. Lokasi Blok &amp; Tanggal
                  </label>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                    <select
                      value={blockId}
                      onChange={(e) => {
                        const nextId = e.target.value;
                        setBlockId(nextId);
                        const b = blocks.find((x) => x.id === nextId);
                        if (b) setCoords({ lat: b.lat, lng: b.lng, accuracy: null });
                      }}
                      className="cursor-pointer rounded-xl border border-[#D4DBD0] bg-[#FAFBF9] px-3 py-2.5 text-xs font-bold text-[#1F261E] transition-colors focus:border-[#4E6642] focus:bg-white focus:outline-none sm:col-span-7"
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
                      className="rounded-xl border border-[#D4DBD0] bg-[#FAFBF9] px-3 py-2.5 text-xs font-medium text-[#1F261E] transition-colors focus:border-[#4E6642] focus:bg-white focus:outline-none sm:col-span-5"
                    />
                  </div>
                </div>

                {/* Step 3: Jenis Temuan */}
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-[#1F261E]">
                    3. Jenis Temuan
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {OBSERVATION_TAGS.map((tag) => {
                      const active = selectedTags.includes(tag);
                      return (
                        <motion.button
                          key={tag}
                          type="button"
                          whileTap={{ scale: 0.95 }}
                          onClick={() => toggleTag(tag)}
                          className={`cursor-pointer rounded-full border px-3 py-1.5 text-xs font-bold transition-all ${
                            active
                              ? 'border-amber-400 bg-[#F3DF7C] text-[#1F261E] shadow-2xs'
                              : 'border-[#DCE2D8] bg-[#F8FAF6] text-neutral-600 hover:border-[#B9C7B2] hover:bg-[#EFF4EC]'
                          }`}
                        >
                          {tag}
                        </motion.button>
                      );
                    })}
                  </div>
                </div>

                {/* Step 4: Keterangan, Pelapor & Pengukuran */}
                <div className="space-y-2.5">
                  <label className="block text-xs font-bold text-[#1F261E]">
                    4. Detail Temuan Lapangan
                  </label>

                  <textarea
                    rows={3}
                    required
                    value={noteText}
                    onChange={(e) => setNoteText(e.target.value)}
                    placeholder="Tuliskan fakta temuan (cth: Retakan memanjang ±1 m di pinggir parit atas blok A)..."
                    className="w-full rounded-xl border border-[#D4DBD0] bg-[#FAFBF9] px-3.5 py-2.5 text-xs leading-relaxed text-[#1F261E] placeholder:text-neutral-400 transition-colors focus:border-[#4E6642] focus:bg-white focus:outline-none sm:text-[13px]"
                  />

                  <div className="relative">
                    <User className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-neutral-400" />
                    <input
                      type="text"
                      value={reporter}
                      onChange={(e) => setReporter(e.target.value)}
                      placeholder="Nama pelapor (cth: Pak Budi)"
                      className="w-full rounded-xl border border-[#D4DBD0] bg-[#FAFBF9] py-2.5 pr-3 pl-8.5 text-xs text-[#1F261E] placeholder:text-neutral-400 transition-colors focus:border-[#4E6642] focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <div className="flex items-center justify-between rounded-xl border border-[#D4DBD0] bg-[#FAFBF9] px-3 py-2 text-xs">
                      <span className="inline-flex items-center gap-1 font-medium text-neutral-500">
                        <Ruler className="h-3.5 w-3.5 text-neutral-400" />
                        Retakan:
                      </span>
                      <div className="flex items-center gap-1">
                        <input
                          type="number"
                          min="0"
                          step="0.5"
                          value={crackWidth}
                          onChange={(e) => setCrackWidth(e.target.value)}
                          placeholder="-"
                          className="w-12 bg-transparent text-right font-bold text-[#1F261E] focus:outline-none"
                        />
                        <span className="text-neutral-400">mm</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleGetGps}
                      title="Perbarui titik koordinat dari GPS perangkat"
                      className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#CFD8CA] bg-[#F5F9F3] px-3 py-2 text-[11px] font-bold text-[#263024] transition-colors hover:bg-[#E8F1E4]"
                    >
                      <Crosshair className="h-3.5 w-3.5 shrink-0 text-[#4E6642]" />
                      <span className="truncate">
                        {coords.lat != null
                          ? `${Number(coords.lat).toFixed(4)}, ${Number(coords.lng).toFixed(4)}`
                          : 'Ambil Titik GPS'}
                      </span>
                    </button>
                  </div>
                  {gpsStatus && <p className="text-[11px] text-neutral-500">{gpsStatus}</p>}
                </div>

                {/* Submit Button */}
                <motion.button
                  type="submit"
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.98 }}
                  className="w-full cursor-pointer rounded-2xl bg-[#F3DF7C] py-3 text-sm font-extrabold text-[#1F261E] shadow-[0_3px_0_0_rgba(180,140,10,0.28)] transition-colors hover:bg-[#EAD262]"
                >
                  Simpan Catatan Lapangan
                </motion.button>

                <AnimatePresence>
                  {savedFeedback && (
                    <motion.p
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      className="flex items-center justify-center gap-1.5 rounded-xl bg-[#EEF7EC] py-2 text-xs font-bold text-[#2E7D2B]"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      <span>{savedFeedback}</span>
                    </motion.p>
                  )}
                </AnimatePresence>
              </div>
            </motion.form>
          </div>

          {/* Left Column on Desktop (Second on Mobile): Riwayat Observasi */}
          <div className="order-2 lg:order-1 lg:col-span-7 xl:col-span-8">
            <div className="overflow-hidden rounded-3xl border border-[#DCE2D8] bg-white shadow-xs">
              {/* Rich Botanical Hero Header (matches Cek Lahan visual language) */}
              <div className="bg-gradient-to-br from-[#263024] via-[#2E3C2B] to-[#3B4E37] px-5 py-5 text-white sm:px-7">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#F3DF7C] px-2.5 py-0.5 text-[11px] font-extrabold text-[#1F261E]">
                        <Sparkles className="h-3 w-3" />
                        Jurnal Lapangan Petani
                      </span>
                      <span className="rounded-full bg-white/14 px-2.5 py-0.5 text-[11px] font-semibold text-white/90">
                        {validRegionNotes.length} Catatan &bull; {photoCount} Foto
                      </span>
                    </div>
                    <h2 className="mt-2 text-lg font-extrabold text-white sm:text-xl">
                      Riwayat Observasi ({filteredNotes.length})
                    </h2>
                  </div>

                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={handleExportPdf}
                    title="Cetak atau simpan Riwayat Observasi sebagai PDF"
                    className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 self-start rounded-xl bg-[#F3DF7C] px-3.5 py-2 text-xs font-extrabold text-[#1F261E] shadow-xs transition-colors hover:bg-[#EAD262] sm:self-auto"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    <span>Ekspor PDF</span>
                  </motion.button>
                </div>

                {/* Clean Single-Row Dropdown Filter Bar (handles 50+ blocks without pill clutter!) */}
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/75">
                    <Filter className="h-3.5 w-3.5 text-[#F3DF7C]" />
                    <span>Filter:</span>
                  </div>
                  <select
                    value={filterBlockId}
                    onChange={(e) => setFilterBlockId(e.target.value)}
                    aria-label="Filter berdasarkan blok lahan"
                    className="max-w-[220px] cursor-pointer rounded-xl border border-white/20 bg-white/12 px-3 py-1.5 text-xs font-bold text-white backdrop-blur-xs focus:border-[#F3DF7C] focus:outline-none [&>option]:text-[#1F261E]"
                  >
                    <option value="all">Semua Blok ({blocks.length})</option>
                    {blocks.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>

                  <select
                    value={filterTag}
                    onChange={(e) => setFilterTag(e.target.value)}
                    aria-label="Filter berdasarkan jenis temuan"
                    className="cursor-pointer rounded-xl border border-white/20 bg-white/12 px-3 py-1.5 text-xs font-bold text-white backdrop-blur-xs focus:border-[#F3DF7C] focus:outline-none [&>option]:text-[#1F261E]"
                  >
                    <option value="all">Semua Jenis Temuan</option>
                    {OBSERVATION_TAGS.map((tag) => (
                      <option key={tag} value={tag}>
                        {tag}
                      </option>
                    ))}
                  </select>

                  {(filterBlockId !== 'all' || filterTag !== 'all') && (
                    <button
                      type="button"
                      onClick={() => {
                        setFilterBlockId('all');
                        setFilterTag('all');
                      }}
                      className="cursor-pointer rounded-xl bg-white/10 px-2.5 py-1.5 text-[11px] font-semibold text-[#F3DF7C] hover:bg-white/20"
                    >
                      Reset Filter
                    </button>
                  )}
                </div>
              </div>

              {/* Body */}
              <div className="p-5 sm:p-6">
                <p className="rounded-xl border border-[#ECEEE9] bg-[#F8FAF6] px-3.5 py-2 text-xs text-neutral-600">
                  Seluruh riwayat di bawah adalah <strong>catatan pengguna</strong>, belum
                  diverifikasi, dan bukan status resmi PVMBG.
                </p>

                <div className="mt-4 space-y-3.5">
                  {filteredNotes.length === 0 ? (
                    <motion.div
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#D4DDD0] bg-[#FAFBF9] px-6 py-10 text-center"
                    >
                      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EEF4EB] text-[#4E6642]">
                        <NotebookPen className="h-6 w-6" />
                      </span>
                      <p className="mt-3 text-sm font-extrabold text-[#1F261E]">
                        Belum ada catatan observasi
                      </p>
                      <p className="mt-1 max-w-sm text-xs leading-relaxed text-neutral-500">
                        {filterBlockId !== 'all' || filterTag !== 'all'
                          ? 'Tidak ditemukan catatan untuk filter yang dipilih. Coba ubah filter atau tampilkan semua blok.'
                          : 'Gunakan form Catat Kondisi Lapangan di samping untuk mendokumentasikan foto, retakan, atau kondisi saluran air.'}
                      </p>
                    </motion.div>
                  ) : (
                    <AnimatePresence initial={false}>
                      {filteredNotes.map((note, idx) => {
                        const blockTitle = blockNameMap[note.block_id] || 'Blok Lahan';
                        const primaryTag = (note.tags && note.tags[0]) || 'Catatan';

                        return (
                          <motion.article
                            key={note.id}
                            layout="position"
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.96 }}
                            transition={{
                              duration: 0.24,
                              delay: Math.min(idx * 0.04, 0.2),
                              ease: [0.22, 1, 0.36, 1],
                            }}
                            className="group flex flex-col gap-4 rounded-2xl border border-[#E3E7E0] bg-white p-4 shadow-2xs transition-all hover:border-[#C5D2BF] hover:shadow-xs sm:flex-row sm:items-start"
                          >
                            {/* Clickable Photo Thumbnail */}
                            {note.photo_data_url ? (
                              <button
                                type="button"
                                onClick={() =>
                                  setLightboxPhoto({
                                    url: note.photo_data_url,
                                    caption: `${primaryTag} — ${blockTitle} (${note.observed_at})`,
                                  })
                                }
                                className="relative h-28 w-full shrink-0 cursor-pointer overflow-hidden rounded-xl border border-[#E5E7E3] sm:h-24 sm:w-24"
                              >
                                <img
                                  src={note.photo_data_url}
                                  alt={primaryTag}
                                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                                />
                                <span className="absolute right-1.5 bottom-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-black/55 text-white opacity-90">
                                  <ZoomIn className="h-3.5 w-3.5" />
                                </span>
                              </button>
                            ) : (
                              <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl border border-dashed border-[#DCE2D8] bg-[#F8FAF6] text-[#9EB096]">
                                <ImageIcon className="h-6 w-6" />
                              </div>
                            )}

                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <span className="rounded-full bg-[#F3DF7C] px-2.5 py-0.5 text-[11px] font-extrabold text-[#1F261E]">
                                      {primaryTag}
                                    </span>
                                    {note.crack_width_mm != null && note.crack_width_mm !== '' && (
                                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-amber-900 ring-1 ring-amber-200">
                                        <Ruler className="h-3 w-3" />
                                        {note.crack_width_mm} mm
                                      </span>
                                    )}
                                  </div>
                                  <h3 className="mt-1.5 truncate text-sm font-extrabold text-[#1F261E]">
                                    {blockTitle}
                                  </h3>
                                  <div className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11.5px] text-neutral-500">
                                    <span className="inline-flex items-center gap-1">
                                      <User className="h-3 w-3 text-neutral-400" />
                                      {note.reporter || 'Koordinator'}
                                    </span>
                                    <span className="inline-flex items-center gap-1">
                                      <Calendar className="h-3 w-3 text-neutral-400" />
                                      {note.observed_at}
                                    </span>
                                    {note.lat != null && note.lng != null && (
                                      <span className="inline-flex items-center gap-1">
                                        <MapPin className="h-3 w-3 text-[#6B855D]" />
                                        {Number(note.lat).toFixed(4)}, {Number(note.lng).toFixed(4)}
                                      </span>
                                    )}
                                  </div>
                                </div>

                                <div className="flex shrink-0 items-center gap-1.5">
                                  <span className="rounded-full border border-[#DCE5D8] bg-[#F4F9F2] px-2.5 py-0.5 text-[10.5px] font-bold text-[#3D5B34]">
                                    {!note.sync_status || note.sync_status === 'Tersimpan di HP'
                                      ? 'Tersimpan'
                                      : note.sync_status}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => deleteNote(note.id)}
                                    title="Hapus catatan"
                                    className="cursor-pointer rounded-lg p-1.5 text-neutral-400 transition-colors hover:bg-red-50 hover:text-red-600"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              </div>

                              <p className="mt-2.5 text-[13.5px] leading-relaxed text-[#2C342B]">
                                {note.note_text}
                              </p>
                            </div>
                          </motion.article>
                        );
                      })}
                    </AnimatePresence>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </PageTransition>

      {/* Dedicated A4 PDF Print Layout for Riwayat Observasi (Foto Temuan + Deskripsi) */}
      <section
        aria-label="Format Cetak PDF Riwayat Observasi Lapangan"
        className="hidden min-h-[297mm] w-full flex-col justify-between bg-white px-[14mm] py-[12mm] text-[#1F261E] print:flex"
      >
        <div>
          {/* Document Top Header */}
          <div className="flex items-start justify-between border-b-2 border-[#263024] pb-3.5">
            <div>
              <p className="text-xs font-extrabold tracking-wide text-[#4E6642] uppercase">
                TaniLereng &bull; Jurnal Lapangan Petani
              </p>
              <h1 className="mt-1 text-xl font-extrabold tracking-tight text-[#1F261E]">
                RIWAYAT OBSERVASI &amp; TEMUAN LAPANGAN
              </h1>
              <p className="mt-0.5 text-xs text-neutral-600">
                {farmCard?.group_name || 'Kelompok Tani Lereng'} &bull;{' '}
                {[farmCard?.district_name, farmCard?.city_name, farmCard?.province_name]
                  .filter(Boolean)
                  .join(', ')}
              </p>
            </div>
            <div className="text-right text-[11px] text-neutral-600">
              <p className="font-bold text-[#1F261E]">Dicetak: {todayFormatted}</p>
              <p className="mt-0.5">
                Total: <strong>{filteredNotes.length} Catatan</strong> ({filteredNotes.filter((n) => Boolean(n.photo_data_url)).length} Foto)
              </p>
              {filterBlockId !== 'all' && (
                <p className="mt-0.5 text-[#4E6642]">
                  Filter Blok: {blockNameMap[filterBlockId] || '-'}
                </p>
              )}
              {filterTag !== 'all' && (
                <p className="mt-0.5 text-[#4E6642]">Filter Jenis: {filterTag}</p>
              )}
            </div>
          </div>

          {/* Disclaimer Banner */}
          <p className="mt-3 rounded-lg border border-[#DCE2D8] bg-[#F8FAF6] px-3 py-2 text-[10.5px] text-neutral-700">
            Seluruh entri di bawah adalah <strong>catatan observasi pengguna</strong> (belum
            diverifikasi) untuk dokumentasi kesiapsiagaan lapangan, bukan status resmi PVMBG.
          </p>

          {/* Observation Cards with Photo + Full Description */}
          <div className="mt-4 space-y-3.5">
            {filteredNotes.length === 0 ? (
              <div className="rounded-xl border border-dashed border-neutral-300 p-6 text-center text-xs text-neutral-500">
                Belum ada catatan observasi lapangan untuk filter yang dipilih.
              </div>
            ) : (
              filteredNotes.map((note, idx) => {
                const blockTitle = blockNameMap[note.block_id] || 'Blok Lahan';
                const tagsList = Array.isArray(note.tags) && note.tags.length > 0 ? note.tags : ['Catatan'];

                return (
                  <article
                    key={note.id || idx}
                    className="break-inside-avoid rounded-xl border border-[#D4DBD0] bg-white p-3.5"
                  >
                    <div className="flex items-start gap-4">
                      {note.photo_data_url ? (
                        <img
                          src={note.photo_data_url}
                          alt={`Foto temuan ${tagsList[0]}`}
                          className="h-32 w-44 shrink-0 rounded-lg border border-[#DCE2D8] object-cover"
                        />
                      ) : (
                        <div className="flex h-24 w-32 shrink-0 flex-col items-center justify-center rounded-lg border border-dashed border-[#D4DBD0] bg-[#FAFBF9] text-[10px] text-neutral-400">
                          <span>Tanpa Foto</span>
                        </div>
                      )}

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="rounded-full bg-[#263024] px-2 py-0.5 text-[10px] font-bold text-white">
                              #{idx + 1}
                            </span>
                            {tagsList.map((t) => (
                              <span
                                key={t}
                                className="rounded-full bg-[#F3DF7C] px-2 py-0.5 text-[10px] font-extrabold text-[#1F261E]"
                              >
                                {t}
                              </span>
                            ))}
                            {note.crack_width_mm != null && note.crack_width_mm !== '' && (
                              <span className="rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-900">
                                Lebar Retakan: {note.crack_width_mm} mm
                              </span>
                            )}
                          </div>
                          <span className="text-[10.5px] font-semibold text-neutral-600">
                            {note.observed_at}
                          </span>
                        </div>

                        <h2 className="mt-1.5 text-sm font-extrabold text-[#1F261E]">
                          {blockTitle}
                        </h2>

                        <p className="mt-0.5 text-[10.5px] text-neutral-600">
                          Pelapor: <strong>{note.reporter || 'Koordinator'}</strong>
                          {note.lat != null && note.lng != null
                            ? ` • Koordinat GPS: ${Number(note.lat).toFixed(5)}, ${Number(note.lng).toFixed(5)}`
                            : ''}
                        </p>

                        <p className="mt-2 whitespace-pre-line text-xs leading-relaxed text-[#1F261E]">
                          {note.note_text}
                        </p>
                      </div>
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </div>

        {/* Document Footer */}
        <footer className="mt-6 flex items-center justify-between border-t border-[#DCE2D8] pt-3 text-[10px] text-neutral-500">
          <span>
            Sumber data kebencanaan resmi: <strong>MAGMA Indonesia, PVMBG</strong> &bull; Bukan kanal
            peringatan resmi PVMBG.
          </span>
          <span>TaniLereng &bull; Tim Lihat Kebunku Telyu</span>
        </footer>
      </section>

      {/* Live WebRTC Camera Capture Modal */}
      <AnimatePresence>
        {cameraModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeCameraModal}
            className="fixed inset-0 z-[1350] flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs print:hidden"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Ambil Foto Lapangan dengan Kamera"
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-xl overflow-hidden rounded-3xl border border-white/10 bg-[#1C241B] text-white shadow-2xl"
            >
              {/* Modal Header */}
              <div className="flex items-center justify-between border-b border-white/10 bg-[#263024] px-5 py-3.5">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/10 text-[#F3DF7C]">
                    <Camera className="h-4 w-4" />
                  </span>
                  <div>
                    <h2 className="text-sm font-extrabold text-white">Kamera Lapangan</h2>
                    <p className="text-[11px] text-white/65">
                      Arahkan kamera ke titik temuan lalu klik Ambil Foto
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={closeCameraModal}
                  aria-label="Tutup kamera"
                  className="cursor-pointer rounded-full bg-white/10 p-1.5 text-white/80 transition-colors hover:bg-white/20 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Live Video Viewport */}
              <div className="relative flex aspect-video w-full items-center justify-center bg-black">
                {!cameraError && (
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className={`h-full w-full object-cover ${cameraLoading ? 'opacity-0' : 'opacity-100'} transition-opacity duration-200`}
                  />
                )}

                {cameraLoading && !cameraError && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 text-white/80">
                    <Loader2 className="h-7 w-7 animate-spin text-[#F3DF7C]" />
                    <span className="text-xs font-semibold">Membuka kamera perangkat...</span>
                  </div>
                )}

                {cameraError && (
                  <div className="flex max-w-sm flex-col items-center px-6 py-8 text-center">
                    <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-red-500/15 text-red-300">
                      <AlertCircle className="h-6 w-6" />
                    </span>
                    <p className="mt-3 text-xs leading-relaxed text-white/85">{cameraError}</p>
                    <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => startCameraStream(cameraFacing)}
                        className="cursor-pointer rounded-xl bg-white/15 px-3.5 py-2 text-xs font-bold text-white transition-colors hover:bg-white/25"
                      >
                        Coba Lagi
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          closeCameraModal();
                          galleryInputRef.current?.click();
                        }}
                        className="cursor-pointer rounded-xl bg-[#F3DF7C] px-3.5 py-2 text-xs font-extrabold text-[#1F261E] transition-colors hover:bg-[#EBD15C]"
                      >
                        Pilih dari Galeri
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Footer Controls */}
              <div className="flex items-center justify-between gap-3 bg-[#263024] px-5 py-3.5">
                <button
                  type="button"
                  onClick={closeCameraModal}
                  className="cursor-pointer rounded-xl bg-white/10 px-4 py-2.5 text-xs font-bold text-white/90 transition-colors hover:bg-white/20"
                >
                  Batal
                </button>

                <button
                  type="button"
                  onClick={handleCapturePhoto}
                  disabled={cameraLoading || Boolean(cameraError)}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-[#F3DF7C] px-6 py-2.5 text-xs font-extrabold text-[#1F261E] shadow-[0_2px_0_0_rgba(0,0,0,0.28)] transition-all hover:bg-[#EBD15C] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <Camera className="h-4 w-4" />
                  <span>Ambil Foto</span>
                </button>

                {hasMultipleCameras ? (
                  <button
                    type="button"
                    onClick={handleSwitchCamera}
                    disabled={cameraLoading}
                    title="Ganti kamera depan/belakang"
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-white/10 px-3 py-2.5 text-xs font-bold text-white/90 transition-colors hover:bg-white/20 disabled:opacity-45"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Ganti</span>
                  </button>
                ) : (
                  <span className="w-[62px]" aria-hidden="true" />
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Photo Lightbox Modal */}
      <AnimatePresence>
        {lightboxPhoto && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLightboxPhoto(null)}
            className="fixed inset-0 z-[1300] flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.94 }}
              onClick={(e) => e.stopPropagation()}
              className="relative max-h-[88vh] w-full max-w-2xl overflow-hidden rounded-3xl bg-[#1C241B] shadow-2xl"
            >
              <img
                src={lightboxPhoto.url}
                alt={lightboxPhoto.caption}
                className="max-h-[76vh] w-full object-contain"
              />
              <div className="flex items-center justify-between gap-3 bg-[#263024] px-5 py-3 text-xs text-white">
                <span className="truncate font-semibold">{lightboxPhoto.caption}</span>
                <button
                  type="button"
                  onClick={() => setLightboxPhoto(null)}
                  className="shrink-0 cursor-pointer rounded-full bg-white/15 px-3 py-1 font-bold hover:bg-white/25"
                >
                  Tutup
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </AppShell>
  );
}
