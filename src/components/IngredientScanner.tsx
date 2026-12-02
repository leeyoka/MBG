import { ChangeEvent, DragEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  Check,
  CheckCircle2,
  Flame,
  ImagePlus,
  Loader2,
  Plus,
  RotateCcw,
  ScanLine,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { DateType, MealCategory } from '../lib/guardianEngine';

export interface ScannedIngredientItem {
  name: string;
  canonicalKeywords: string;
  category: MealCategory;
  isProcessed: boolean;
  dateType: DateType;
  estimatedDaysUntilExpiry: number;
  confidenceNote: string;
}

interface IngredientScannerProps {
  allergies: string[];
  existingIngredientNames: string[];
  recipesGenerating?: boolean;
  onAddScannedItems: (items: ScannedIngredientItem[], previewDataUrl: string) => void;
  onCookWithScannedItems: (
    items: ScannedIngredientItem[],
    sceneSummary: string,
    previewDataUrl: string
  ) => void;
}

const CATEGORY_LABELS: Record<MealCategory, { en: string; id: string }> = {
  staple: { en: 'Staple', id: 'Pokok' },
  protein: { en: 'Protein', id: 'Protein' },
  vegetable: { en: 'Vegetable', id: 'Sayur' },
  fruit: { en: 'Fruit', id: 'Buah' },
  drink: { en: 'Drink', id: 'Minuman' },
  seasoning: { en: 'Seasoning', id: 'Bumbu' },
};

async function compressBlobToJpeg(blob: Blob): Promise<{
  base64: string;
  mimeType: string;
  previewDataUrl: string;
}> {
  const objectUrl = URL.createObjectURL(blob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Unsupported image format in browser canvas'));
      el.src = objectUrl;
    });

    const maxEdge = 1280;
    const width = img.naturalWidth || img.width;
    const height = img.naturalHeight || img.height;
    const scale = Math.min(1, maxEdge / Math.max(width, height, 1));
    const targetW = Math.max(1, Math.round(width * scale));
    const targetH = Math.max(1, Math.round(height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas 2D context unavailable');
    }
    ctx.drawImage(img, 0, 0, targetW, targetH);

    const previewDataUrl = canvas.toDataURL('image/jpeg', 0.85);
    const base64 = previewDataUrl.replace(/^data:image\/jpeg;base64,/, '');
    return { base64, mimeType: 'image/jpeg', previewDataUrl };
  } catch {
    const fallbackDataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Could not read uploaded image'));
      reader.readAsDataURL(blob);
    });
    const mimeMatch = fallbackDataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,/);
    const mimeType = mimeMatch ? mimeMatch[1].toLowerCase() : blob.type || 'image/jpeg';
    const base64 = fallbackDataUrl.replace(/^data:image\/[a-zA-Z0-9.+-]+;base64,/, '');
    return { base64, mimeType, previewDataUrl: fallbackDataUrl };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function IngredientScanner({
  allergies,
  existingIngredientNames,
  recipesGenerating = false,
  onAddScannedItems,
  onCookWithScannedItems,
}: IngredientScannerProps) {
  const { lang } = useLanguage();
  const isId = lang === 'id';

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const mobileCameraInputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [dragActive, setDragActive] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [sceneSummary, setSceneSummary] = useState<string | null>(null);
  const [detectedItems, setDetectedItems] = useState<ScannedIngredientItem[]>([]);
  const [selectedIndices, setSelectedIndices] = useState<number[]>([]);
  const [addedFeedback, setAddedFeedback] = useState<string | null>(null);

  // Live Camera Capture State
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraStarting, setCameraStarting] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);

  const existingNormalizedSet = useMemo(
    () => new Set(existingIngredientNames.map((n) => n.trim().toLowerCase())),
    [existingIngredientNames]
  );

  const isAlreadyAdded = (name: string) =>
    existingNormalizedSet.has(name.trim().toLowerCase());

  const stopCameraStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraOpen(false);
    setCameraStarting(false);
  };

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  const runVisionScan = async (
    base64: string,
    mimeType: string,
    previewDataUrl: string
  ) => {
    setPreviewUrl(previewDataUrl);
    setScanning(true);
    setScanError(null);
    setSceneSummary(null);
    setDetectedItems([]);
    setSelectedIndices([]);
    setAddedFeedback(null);

    try {
      const res = await fetch('/api/mbg/scan-ingredients', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: base64,
          mimeType,
          allergies,
          lang,
        }),
      });

      const data = (await res.json()) as {
        sceneSummary?: string;
        detectedItems?: ScannedIngredientItem[];
        error?: string;
      };

      if (!res.ok) {
        throw new Error(
          data.error ||
            (isId
              ? 'Pemindaian bahan gagal. Coba unggah foto lain.'
              : 'Ingredient scan failed. Please try another photo.')
        );
      }

      const items = Array.isArray(data.detectedItems) ? data.detectedItems : [];
      const summary = data.sceneSummary || '';
      setSceneSummary(summary);
      setDetectedItems(items);
      setSelectedIndices(items.map((_, idx) => idx));
    } catch (err) {
      setScanError(
        err instanceof Error
          ? err.message
          : isId
          ? 'Gagal memindai foto bahan.'
          : 'Unable to scan ingredient photo.'
      );
    } finally {
      setScanning(false);
    }
  };

  const handleSelectedFile = async (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setScanError(
        isId
          ? 'Pilih file gambar yang valid (JPG, PNG, atau WEBP).'
          : 'Please select a valid image file (JPG, PNG, or WEBP).'
      );
      return;
    }

    const compressed = await compressBlobToJpeg(file);
    await runVisionScan(compressed.base64, compressed.mimeType, compressed.previewDataUrl);
  };

  const handleFileInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    void handleSelectedFile(file);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    void handleSelectedFile(file);
  };

  const openLiveCamera = async () => {
    setCameraError(null);
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia
    ) {
      mobileCameraInputRef.current?.click();
      return;
    }

    setCameraOpen(true);
    setCameraStarting(true);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
    } catch (err) {
      stopCameraStream();
      setCameraError(
        err instanceof Error
          ? isId
            ? `Kamera belum tersedia (${err.message}). Gunakan unggah foto di samping.`
            : `Camera unavailable (${err.message}). Use Upload Photo instead.`
          : isId
          ? 'Akses kamera ditolak. Gunakan unggah foto di samping.'
          : 'Camera permission denied. Please use Upload Photo instead.'
      );
    } finally {
      setCameraStarting(false);
    }
  };

  const captureCameraSnapshot = async () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) return;

    const maxEdge = 1280;
    const scale = Math.min(1, maxEdge / Math.max(video.videoWidth, video.videoHeight));
    const targetW = Math.max(1, Math.round(video.videoWidth * scale));
    const targetH = Math.max(1, Math.round(video.videoHeight * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, targetW, targetH);
    const previewDataUrl = canvas.toDataURL('image/jpeg', 0.85);
    const base64 = previewDataUrl.replace(/^data:image\/jpeg;base64,/, '');

    stopCameraStream();
    await runVisionScan(base64, 'image/jpeg', previewDataUrl);
  };

  const clearScanResult = () => {
    setPreviewUrl(null);
    setSceneSummary(null);
    setDetectedItems([]);
    setSelectedIndices([]);
    setAddedFeedback(null);
    setScanError(null);
    setCameraError(null);
  };

  const toggleIndexSelection = (idx: number) => {
    setSelectedIndices((prev) =>
      prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx]
    );
  };

  const handleAddSingleItem = (item: ScannedIngredientItem) => {
    if (!previewUrl) return;
    onAddScannedItems([item], previewUrl);
    setAddedFeedback(
      isId
        ? `"${item.name}" ditambahkan ke Bahan Masak & dicek Guardian.`
        : `"${item.name}" added to cooking ingredients & checked by Guardian.`
    );
  };

  const selectedItems = detectedItems.filter((_, idx) => selectedIndices.includes(idx));
  const pendingSelectedItems = selectedItems.filter((item) => !isAlreadyAdded(item.name));

  const handleAddSelectedToIngredients = () => {
    if (!previewUrl || selectedItems.length === 0) return;
    const itemsToAdd = pendingSelectedItems.length > 0 ? pendingSelectedItems : selectedItems;
    onAddScannedItems(itemsToAdd, previewUrl);
    setAddedFeedback(
      isId
        ? `${itemsToAdd.length} bahan dari foto berhasil ditambahkan ke Antrean Bahan Masak.`
        : `${itemsToAdd.length} scanned ingredients added to your Cooking Queue.`
    );
  };

  const handleUseForCooking = () => {
    if (!previewUrl) return;
    const itemsToUse = selectedItems.length > 0 ? selectedItems : detectedItems;
    if (itemsToUse.length === 0) return;
    onCookWithScannedItems(itemsToUse, sceneSummary || '', previewUrl);
    setAddedFeedback(
      isId
        ? `${itemsToUse.length} bahan dipakai untuk menyusun resep & sesi memasak!`
        : `${itemsToUse.length} ingredients sent to recipe generation & cooking mode!`
    );
  };

  return (
    <div className="rounded-2xl bg-[#14281D] text-white p-5 sm:p-6 space-y-4 border border-[#14281D]">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <p className="text-xs font-semibold text-[#FFD166] flex items-center gap-1.5">
            <ScanLine className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              {isId
                ? 'Pemindai Foto Bahan & Label Kemasan · Gemini Vision'
                : 'Photo Ingredient & Label Scanner · Gemini Vision'}
            </span>
          </p>
          <h3 className="font-display text-lg sm:text-xl font-bold text-white leading-snug">
            {isId
              ? 'Foto bahan dapur → Pilih & tambah ke Ingredients → Pakai untuk memasak'
              : 'Snap kitchen photo → Add items as ingredients → Cook with them'}
          </h3>
          <p className="text-xs sm:text-sm text-white/80 leading-relaxed">
            {isId
              ? 'Unggah atau foto bahan makanan, sayuran, lauk, maupun label bumbu. Pilih bahan yang ingin Anda tambahkan ke daftar masak, cek alerginya, lalu langsung buat resep & mulai memasak.'
              : 'Upload or snap produce, proteins, or condiment labels. Choose which detected items to add as cooking ingredients, check allergies, then generate recipes and start cooking.'}
          </p>
        </div>

        {(previewUrl || scanError) && !scanning && (
          <button
            type="button"
            onClick={clearScanResult}
            className="min-h-[38px] px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{isId ? 'Scan Foto Lain' : 'Scan Another Photo'}</span>
          </button>
        )}
      </div>

      {/* Hidden File Inputs */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileInputChange}
        className="hidden"
      />
      <input
        ref={mobileCameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFileInputChange}
        className="hidden"
      />

      {/* Live Camera Viewfinder */}
      {cameraOpen && (
        <div className="rounded-2xl bg-black/50 border border-white/20 p-3 space-y-3">
          <div className="relative aspect-video w-full rounded-xl overflow-hidden bg-black">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="w-full h-full object-cover"
            />
            {cameraStarting && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/60 text-xs font-semibold text-white gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-[#FFD166]" aria-hidden="true" />
                <span>{isId ? 'Membuka kamera...' : 'Opening camera...'}</span>
              </div>
            )}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={stopCameraStream}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
              <span>{isId ? 'Batal' : 'Cancel'}</span>
            </button>
            <button
              type="button"
              onClick={() => void captureCameraSnapshot()}
              disabled={cameraStarting}
              className="min-h-[42px] px-5 py-2 rounded-xl bg-[#FF8A3D] hover:bg-[#ff9c5c] text-[#1F2933] text-xs sm:text-sm font-bold inline-flex items-center gap-2 disabled:opacity-50 cursor-pointer"
            >
              <Camera className="w-4 h-4" aria-hidden="true" />
              <span>{isId ? 'Ambil Foto & Pindai' : 'Capture & Scan Ingredients'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Upload Dropzone + Primary Camera / Upload Actions */}
      {!cameraOpen && (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={handleDrop}
          className={`rounded-2xl border-2 border-dashed p-4 sm:p-5 transition-colors ${
            dragActive
              ? 'border-[#FFD166] bg-white/15'
              : 'border-white/25 bg-white/5 hover:border-white/40'
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt={isId ? 'Pratinjau foto bahan' : 'Ingredient photo preview'}
                  className="w-16 h-16 rounded-xl object-cover border border-white/25 shrink-0"
                />
              ) : (
                <div className="w-14 h-14 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center text-[#FFD166] shrink-0">
                  <ImagePlus className="w-6 h-6" aria-hidden="true" />
                </div>
              )}

              <div className="min-w-0">
                <p className="text-sm font-bold text-white">
                  {scanning
                    ? isId
                      ? 'Sedang mengenali bahan & membaca label...'
                      : 'Recognizing ingredients & reading labels...'
                    : previewUrl && detectedItems.length > 0
                    ? isId
                      ? `${detectedItems.length} bahan dikenali dari foto — pilih untuk ditambahkan`
                      : `${detectedItems.length} ingredients detected — choose items to add`
                    : isId
                    ? 'Tarik & letakkan foto ke sini, atau pilih lewat tombol'
                    : 'Drag & drop a photo here, or choose an option'}
                </p>
                <p className="text-xs text-white/75 mt-0.5">
                  {isId
                    ? 'Mendukung JPG, PNG, WEBP, atau foto langsung kamera.'
                    : 'Supports JPG, PNG, WEBP, or direct camera capture.'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => void openLiveCamera()}
                disabled={scanning}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-[#FF8A3D] hover:bg-[#ff9c5c] text-[#1F2933] text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 disabled:opacity-50 transition-colors cursor-pointer"
              >
                <Camera className="w-4 h-4" aria-hidden="true" />
                <span>{isId ? 'Buka Kamera' : 'Use Camera'}</span>
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={scanning}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-white hover:bg-[#FFF8F0] text-[#14281D] text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 disabled:opacity-50 transition-colors cursor-pointer"
              >
                <Upload className="w-4 h-4" aria-hidden="true" />
                <span>{isId ? 'Unggah Foto' : 'Upload Photo'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Scanning Progress Indicator */}
      {scanning && (
        <div className="rounded-xl bg-white/10 border border-white/15 px-4 py-3 flex items-center gap-3 text-xs sm:text-sm text-white">
          <Loader2 className="w-4 h-4 animate-spin text-[#FFD166] shrink-0" aria-hidden="true" />
          <span>
            {isId
              ? 'Gemini Vision sedang mengenali bahan makanan & label kemasan dari foto...'
              : 'Gemini Vision is identifying ingredients and packaging labels from your photo...'}
          </span>
        </div>
      )}

      {/* Post-Add Recipe Generation Status */}
      {!scanning && recipesGenerating && detectedItems.length > 0 && (
        <div className="rounded-xl bg-[#2F8F5B]/30 border border-[#7CE0A8]/40 px-4 py-3 flex items-center gap-3 text-xs sm:text-sm text-white">
          <Sparkles className="w-4 h-4 animate-pulse text-[#FFD166] shrink-0" aria-hidden="true" />
          <span>
            {isId
              ? 'Menyusun resep sehat & langkah memasak menggunakan bahan dari foto Anda...'
              : 'Generating healthy recipes & cooking steps using your scanned ingredients...'}
          </span>
        </div>
      )}

      {/* Error Message */}
      {(scanError || cameraError) && (
        <div
          role="alert"
          className="rounded-xl bg-[#C83E3B]/25 border border-[#FF9E9D]/50 px-4 py-3 flex items-start gap-2.5 text-xs sm:text-sm text-white"
        >
          <AlertTriangle className="w-4 h-4 text-[#FFD166] shrink-0 mt-0.5" aria-hidden="true" />
          <span>{scanError || cameraError}</span>
        </div>
      )}

      {/* Recognized Items Review & Explicit "Add to Ingredients -> Use for Cooking" Controls */}
      {!scanning && detectedItems.length > 0 && (
        <div className="rounded-2xl bg-white text-[#1F2933] p-4 sm:p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
            <div className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#2F8F5B] shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="text-xs font-bold text-[#2F8F5B]">
                  {isId
                    ? 'Langkah 2 · Pilih & Tambahkan ke Bahan Masak (Ingredients)'
                    : 'Step 2 · Select & Add Scanned Items to Cooking Ingredients'}
                </p>
                {sceneSummary && (
                  <p className="text-xs sm:text-sm text-[#1F2933] mt-0.5 leading-snug">
                    {sceneSummary}
                  </p>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                setSelectedIndices((prev) =>
                  prev.length === detectedItems.length ? [] : detectedItems.map((_, idx) => idx)
                )
              }
              className="text-xs font-semibold text-[#2F8F5B] hover:text-[#14281D] underline underline-offset-4 cursor-pointer self-start shrink-0"
            >
              {selectedIndices.length === detectedItems.length
                ? isId
                  ? 'Batal pilih semua'
                  : 'Unselect all'
                : isId
                ? 'Pilih semua'
                : 'Select all'}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {detectedItems.map((item, idx) => {
              const checked = selectedIndices.includes(idx);
              const added = isAlreadyAdded(item.name);

              return (
                <div
                  key={`${item.name}-${idx}`}
                  className={`rounded-xl border p-3 space-y-2 transition-colors ${
                    added
                      ? 'bg-[#2F8F5B]/10 border-[#2F8F5B]/40'
                      : checked
                      ? 'bg-[#FFF8F0] border-[#14281D]/30'
                      : 'bg-[#FFF8F0]/50 border-[#1F2933]/10 opacity-75'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <label className="flex items-start gap-2 cursor-pointer min-w-0 flex-1">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleIndexSelection(idx)}
                        className="mt-0.5 w-4 h-4 accent-[#2F8F5B] rounded cursor-pointer shrink-0"
                      />
                      <span className="text-xs sm:text-sm font-bold text-[#14281D] leading-snug">
                        {item.name}
                      </span>
                    </label>

                    <span
                      className={`text-[11px] font-semibold px-2 py-0.5 rounded-md shrink-0 ${
                        item.isProcessed
                          ? 'bg-[#FF8A3D]/20 text-[#9A3A00]'
                          : 'bg-[#2F8F5B]/15 text-[#14281D]'
                      }`}
                    >
                      {isId
                        ? CATEGORY_LABELS[item.category].id
                        : CATEGORY_LABELS[item.category].en}{' '}
                      ·{' '}
                      {item.isProcessed
                        ? isId
                          ? 'Kemasan'
                          : 'Packaged'
                        : isId
                        ? 'Segar'
                        : 'Fresh'}
                    </span>
                  </div>

                  {item.confidenceNote && (
                    <p className="text-xs text-[#52606D] leading-snug pl-6">
                      {item.confidenceNote}
                    </p>
                  )}

                  <div className="pl-6 pt-0.5 flex items-center justify-between gap-2">
                    {added ? (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-[#2F8F5B]">
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>
                          {isId ? 'Sudah masuk Bahan Masak' : 'Added to Ingredients'}
                        </span>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleAddSingleItem(item)}
                        className="min-h-[34px] px-3 py-1 rounded-lg bg-[#2F8F5B] hover:bg-[#257449] text-white text-xs font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{isId ? 'Tambah ke Bahan' : 'Add to Ingredients'}</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {addedFeedback && (
            <p className="text-xs font-semibold text-[#2F8F5B] bg-[#2F8F5B]/10 border border-[#2F8F5B]/25 rounded-xl px-3.5 py-2">
              {addedFeedback}
            </p>
          )}

          {/* Action Bar: Add Selected -> Use for Cooking */}
          <div className="pt-2 border-t border-[#1F2933]/10 flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              onClick={handleAddSelectedToIngredients}
              disabled={selectedItems.length === 0}
              className="flex-1 min-h-[44px] px-4 py-2 rounded-xl bg-[#2F8F5B] hover:bg-[#257449] text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 disabled:opacity-45 transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>
                {pendingSelectedItems.length > 0
                  ? isId
                    ? `Tambah ${pendingSelectedItems.length} ke Bahan Masak`
                    : `Add ${pendingSelectedItems.length} to Ingredients`
                  : isId
                  ? `Semua Bahan Pilihan Sudah Masuk (${selectedItems.length})`
                  : `All Selected Added (${selectedItems.length})`}
              </span>
            </button>

            <button
              type="button"
              onClick={handleUseForCooking}
              disabled={recipesGenerating || (selectedItems.length === 0 && detectedItems.length === 0)}
              className="flex-1 min-h-[44px] px-4 py-2 rounded-xl bg-[#14281D] hover:bg-[#1e3a2a] text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 disabled:opacity-45 transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              {recipesGenerating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-[#FFD166]" aria-hidden="true" />
                  <span>{isId ? 'Membuat Resep...' : 'Preparing Recipes...'}</span>
                </>
              ) : (
                <>
                  <Flame className="w-4 h-4 text-[#FFD166]" aria-hidden="true" />
                  <span>
                    {isId
                      ? 'Buat Resep & Pakai untuk Memasak →'
                      : 'Generate Recipes & Cook with These →'}
                  </span>
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
