import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  Flame,
  Info,
  Loader2,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Send,
  ShieldAlert,
  Sparkles,
  Trash2,
  Undo2,
  Video,
  Volume2,
  VolumeX,
  X,
  XCircle,
} from 'lucide-react';
import { motion } from 'motion/react';
import { FOOD_PHOTOS } from '../data/mbgData';
import { useLanguage } from '../context/LanguageContext';
import {
  CATALOG_FOODS,
  CatalogFoodItem,
  ContinuedRecipe,
  EvaluatedPlateItem,
  FamilyMemberProfile,
  MealCategory,
  computeMealBalance,
  evaluateIngredient,
  formatAllergenName,
  getDefaultContinuedRecipes,
  getDefaultFamilyProfile,
} from '../lib/guardianEngine';
import { AllergenTooltip } from './AllergenTooltip';
import { FoodPhoto } from './FoodPhoto';
import { GeminiCollaborator } from './GeminiCollaborator';
import { IngredientScanner, ScannedIngredientItem } from './IngredientScanner';

const CATEGORY_FILTERS: { id: 'all' | MealCategory; labelEn: string; labelId: string }[] = [
  { id: 'all', labelEn: 'All Items', labelId: 'Semua Bahan' },
  { id: 'staple', labelEn: 'Staple', labelId: 'Makanan Pokok' },
  { id: 'protein', labelEn: 'Protein', labelId: 'Protein' },
  { id: 'vegetable', labelEn: 'Vegetable', labelId: 'Sayuran' },
  { id: 'fruit', labelEn: 'Fruit', labelId: 'Buah' },
  { id: 'drink', labelEn: 'Drink', labelId: 'Minuman' },
  { id: 'seasoning', labelEn: 'Seasoning', labelId: 'Bumbu' },
];

const QUICK_TEST_CHIPS = [
  { label: 'kecap manis', category: 'seasoning' as MealCategory, processed: true },
  { label: 'telor ayam', category: 'protein' as MealCategory, processed: false },
  { label: 'kacang hijau', category: 'vegetable' as MealCategory, processed: false },
  { label: 'terasi bakar', category: 'seasoning' as MealCategory, processed: true },
  { label: 'whey protein', category: 'drink' as MealCategory, processed: true },
];

const QUICK_ALLERGY_CHIPS = [
  { term: 'dairy', labelEn: 'dairy', labelId: 'susu / dairy' },
  { term: 'gluten', labelEn: 'gluten', labelId: 'gluten' },
  { term: 'sesame', labelEn: 'sesame', labelId: 'wijen' },
  { term: 'cashew', labelEn: 'cashew', labelId: 'kacang mede' },
  { term: 'fish', labelEn: 'fish', labelId: 'ikan' },
  { term: 'MSG', labelEn: 'MSG', labelId: 'MSG / vetsin' },
];

interface GeminiSource {
  title: string;
  url: string;
}

interface GeminiIngredientNote {
  ingredient: string;
  riskLevel: string;
  note: string;
}

interface GeminiAssistResponse {
  summary: string;
  ingredientNotes: GeminiIngredientNote[];
  nextRecipes: Array<{
    title: string;
    prepMinutes: number;
    whyItFits: string;
    safeSwaps?: string;
    steps: string[];
  }>;
  youtubeSearchQuery: string;
  sources: GeminiSource[];
}

interface YouTubeVideoItem {
  videoId: string;
  title: string;
  channel: string;
  url: string;
  thumbnail: string;
}

function buildInitialSamplePlate(
  profile: FamilyMemberProfile[],
  lang: 'en' | 'id'
): EvaluatedPlateItem[] {
  const sampleIds = ['nasi-putih', 'sayur-brokoli', 'bumbu-pecel-instan', 'buah-pepaya'];
  return sampleIds
    .map((id) => CATALOG_FOODS.find((f) => f.id === id))
    .filter((item): item is CatalogFoodItem => Boolean(item))
    .map((item) =>
      evaluateIngredient(item.indonesianLabel, profile, {
        sourceId: item.id,
        category: item.category,
        isProcessed: item.isProcessed,
        dateType: item.defaultDateType,
        daysUntilExpiry: item.daysUntilExpiry,
        photo: item.photo,
        lang,
      })
    );
}

const CATEGORY_LABEL_ID: Record<MealCategory, string> = {
  staple: 'Pokok',
  protein: 'Protein',
  vegetable: 'Sayur',
  fruit: 'Buah',
  drink: 'Minuman',
  seasoning: 'Bumbu',
};

const CATEGORY_LABEL_EN: Record<MealCategory, string> = {
  staple: 'Staple',
  protein: 'Protein',
  vegetable: 'Vegetable',
  fruit: 'Fruit',
  drink: 'Drink',
  seasoning: 'Seasoning',
};

export function PrototypeSection() {
  const { lang } = useLanguage();
  const isId = lang === 'id';

  const [familyProfile, setFamilyProfile] = useState<FamilyMemberProfile[]>(() =>
    getDefaultFamilyProfile(lang)
  );
  const [customAllergyInput, setCustomAllergyInput] = useState('');
  const [plateItems, setPlateItems] = useState<EvaluatedPlateItem[]>(() =>
    buildInitialSamplePlate(getDefaultFamilyProfile(lang), lang)
  );
  const [undoStack, setUndoStack] = useState<EvaluatedPlateItem[][]>([]);
  const [categoryFilter, setCategoryFilter] = useState<'all' | MealCategory>('all');
  const [customInput, setCustomInput] = useState('');
  const [wozProbeMode, setWozProbeMode] = useState(false);
  const [labelChecks, setLabelChecks] = useState<Record<string, boolean>>({});

  // Cooking Mode (S4) + 6-Step Continued Recipes State
  const [cookingModeActive, setCookingModeActive] = useState(false);
  const [audioMuted, setAudioMuted] = useState(false);
  const [cookingStepIndex, setCookingStepIndex] = useState(0);
  const [cookingOutcome, setCookingOutcome] = useState<string | null>(null);
  const [activeRecipe, setActiveRecipe] = useState<ContinuedRecipe>(
    () => getDefaultContinuedRecipes(lang)[0]
  );

  // Gemini AI Open-Source Collaborator State
  const [geminiQuestion, setGeminiQuestion] = useState('');
  const [geminiLoading, setGeminiLoading] = useState(false);
  const [geminiError, setGeminiError] = useState<string | null>(null);
  const [geminiData, setGeminiData] = useState<GeminiAssistResponse | null>(null);

  // Embedded YouTube Video Recommendations State
  const [youtubeVideos, setYoutubeVideos] = useState<YouTubeVideoItem[]>([]);
  const [youtubeQuery, setYoutubeQuery] = useState('');
  const [youtubeLoading, setYoutubeLoading] = useState(false);
  const [youtubeError, setYoutubeError] = useState<string | null>(null);
  const [selectedVideoId, setSelectedVideoId] = useState<string | null>(null);

  const balance = useMemo(() => computeMealBalance(plateItems, lang), [plateItems, lang]);

  const activeAllergyNames = useMemo(
    () => familyProfile.filter((m) => m.active).map((m) => m.allergen),
    [familyProfile]
  );

  const activePlateIngredientNames = useMemo(
    () => plateItems.filter((i) => i.resolution !== 'rejected').map((i) => i.name),
    [plateItems]
  );

  const notCheckedCount = useMemo(
    () =>
      plateItems.filter((item) => item.status !== 'clear' && item.resolution === 'pending').length,
    [plateItems]
  );

  const activeWarnings = useMemo(
    () =>
      plateItems
        .filter(
          (item) =>
            item.resolution !== 'rejected' &&
            (item.status === 'contains' || item.status === 'needs_review')
        )
        .map((item) =>
          item.status === 'contains'
            ? `${item.name} (${item.matchedAllergens.map((a) => formatAllergenName(a, lang)).join(', ')})`
            : `${item.name} (${isId ? 'perlu dicek' : 'needs review'}: ${item.reason})`
        ),
    [plateItems, lang, isId]
  );

  const youtubeSectionRef = useRef<HTMLDivElement | null>(null);
  const recipesSectionRef = useRef<HTMLDivElement | null>(null);

  const cookingAlertItem = useMemo(() => {
    const risky = plateItems.find(
      (i) =>
        i.resolution !== 'rejected' &&
        (i.status === 'contains' || i.matchedAllergens.length > 0 || i.status === 'needs_review')
    );
    return risky ?? null;
  }, [plateItems]);

  const combinedContinuedRecipes = useMemo<ContinuedRecipe[]>(() => {
    const defaultRecipes = getDefaultContinuedRecipes(lang);
    const aiRecipes: ContinuedRecipe[] = (geminiData?.nextRecipes ?? []).map((r, idx) => ({
      id: `gemini-recipe-${idx}`,
      title: r.title,
      prepMinutes: r.prepMinutes || 20,
      whyItFits: r.whyItFits,
      safeSwaps: r.safeSwaps,
      steps:
        Array.isArray(r.steps) && r.steps.length > 0
          ? r.steps
          : isId
          ? [
              'Periksa seluruh bahan dan label kemasan fisik terlebih dahulu.',
              'Siapkan sayuran dan makanan pokok dengan peralatan masak bersih.',
              'Masak sumber protein hingga matang dengan bumbu aman.',
              'Gabungkan hidangan dan pastikan bebas kontaminasi silang.',
              'Sajikan dengan porsi seimbang mencakup 5 kelompok gizi.',
              'Hidangkan segar dan catat sisa makanan dengan perkiraan tanggal.',
            ]
          : [
              'Review all ingredients and physical package labels first.',
              'Prepare vegetables and grains using clean cookware.',
              'Cook protein thoroughly with safe seasonings.',
              'Combine dishes and verify zero cross-contact.',
              'Plate with balanced portions across all 5 groups.',
              'Serve fresh and log leftovers with estimated dates.',
            ],
    }));
    return [...aiRecipes, ...defaultRecipes];
  }, [geminiData, lang, isId]);

  // Sync built-in labels, re-evaluate existing plate items, and translate default recipes when language toggles
  useEffect(() => {
    const defaults = getDefaultFamilyProfile(lang);
    setFamilyProfile((prev) => {
      const next = prev.map((member) => {
        const match = defaults.find((d) => d.id === member.id);
        if (match) {
          return { ...member, label: match.label, displayLabel: match.displayLabel };
        }
        return {
          ...member,
          label: isId ? 'Profil alergi kustom' : 'Custom family profile',
        };
      });

      setPlateItems((prevItems) =>
        prevItems.map((existing) => {
          const fresh = evaluateIngredient(existing.name, next, {
            sourceId: existing.sourceId,
            category: existing.category,
            isProcessed: existing.isProcessed,
            dateType: existing.dateType,
            daysUntilExpiry: existing.daysUntilExpiry,
            photo: existing.photo,
            simulateWozFalseClear: wozProbeMode,
            simulateWozFalseAlarm: wozProbeMode,
            lang,
          });
          return {
            ...fresh,
            uid: existing.uid,
            resolution: existing.resolution,
            labelChecked: existing.labelChecked,
            confirmedBy: existing.confirmedBy,
          };
        })
      );

      return next;
    });

    const defaultRecipes = getDefaultContinuedRecipes(lang);
    setActiveRecipe((prev) => defaultRecipes.find((r) => r.id === prev.id) ?? prev);
  }, [lang, isId, wozProbeMode]);

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const pushHistory = (nextItems: EvaluatedPlateItem[]) => {
    setUndoStack((prev) => [...prev.slice(-14), plateItems]);
    setPlateItems(nextItems);
  };

  const reEvaluatePlate = (updatedProfile: FamilyMemberProfile[]) => {
    const reEvaluated = plateItems.map((existing) => {
      const fresh = evaluateIngredient(existing.name, updatedProfile, {
        sourceId: existing.sourceId,
        category: existing.category,
        isProcessed: existing.isProcessed,
        dateType: existing.dateType,
        daysUntilExpiry: existing.daysUntilExpiry,
        photo: existing.photo,
        simulateWozFalseClear: wozProbeMode,
        simulateWozFalseAlarm: wozProbeMode,
        lang,
      });
      return {
        ...fresh,
        uid: existing.uid,
        resolution: fresh.status === 'clear' ? 'confirmed' : 'pending',
      } as EvaluatedPlateItem;
    });
    pushHistory(reEvaluated);
  };

  const handleToggleAllergy = (memberId: string) => {
    const updatedProfile = familyProfile.map((m) =>
      m.id === memberId ? { ...m, active: !m.active } : m
    );
    setFamilyProfile(updatedProfile);
    reEvaluatePlate(updatedProfile);
  };

  const handleAddCustomAllergy = (rawTerm: string) => {
    const clean = rawTerm.trim();
    if (!clean) return;
    const normalized = clean.toLowerCase();
    const existing = familyProfile.find((m) => m.allergen.toLowerCase() === normalized);

    let updatedProfile: FamilyMemberProfile[];
    if (existing) {
      updatedProfile = familyProfile.map((m) =>
        m.id === existing.id ? { ...m, active: true } : m
      );
    } else {
      const newMember: FamilyMemberProfile = {
        id: `custom-${Date.now()}`,
        label: isId ? 'Profil alergi kustom' : 'Custom family profile',
        allergen: normalized,
        displayLabel: formatAllergenName(clean, lang),
        severity: 'Moderate',
        active: true,
        isCustom: true,
      };
      updatedProfile = [...familyProfile, newMember];
    }

    setFamilyProfile(updatedProfile);
    setCustomAllergyInput('');
    reEvaluatePlate(updatedProfile);
  };

  const handleCustomAllergySubmit = (e: FormEvent) => {
    e.preventDefault();
    handleAddCustomAllergy(customAllergyInput);
  };

  const handleRemoveCustomAllergy = (memberId: string) => {
    const updatedProfile = familyProfile.filter((m) => m.id !== memberId);
    setFamilyProfile(updatedProfile);
    reEvaluatePlate(updatedProfile);
  };

  const handleAddCatalogItem = (item: CatalogFoodItem) => {
    const evaluated = evaluateIngredient(item.indonesianLabel, familyProfile, {
      sourceId: item.id,
      category: item.category,
      isProcessed: item.isProcessed,
      dateType: item.defaultDateType,
      daysUntilExpiry: item.daysUntilExpiry,
      photo: item.photo,
      simulateWozFalseClear: wozProbeMode,
      simulateWozFalseAlarm: wozProbeMode,
      lang,
    });
    pushHistory([evaluated, ...plateItems]);
  };

  const handleAddCustomString = (
    rawText: string,
    category: MealCategory = 'seasoning',
    isProcessed = false
  ) => {
    const trimmed = rawText.trim();
    if (!trimmed) return;
    const lower = trimmed.toLowerCase();
    const matchedCatalog = CATALOG_FOODS.find(
      (c) =>
        c.indonesianLabel.toLowerCase().includes(lower) ||
        lower.includes(c.indonesianLabel.toLowerCase()) ||
        c.name.toLowerCase().includes(lower)
    );
    const evaluated = evaluateIngredient(trimmed, familyProfile, {
      sourceId: matchedCatalog?.id ?? 'custom-input',
      category,
      isProcessed,
      dateType: 'estimated',
      daysUntilExpiry: 2,
      photo: matchedCatalog?.photo,
      simulateWozFalseClear: wozProbeMode,
      simulateWozFalseAlarm: wozProbeMode,
      lang,
    });
    pushHistory([evaluated, ...plateItems]);
    setCustomInput('');
  };

  const handleCustomSubmit = (e: FormEvent) => {
    e.preventDefault();
    handleAddCustomString(customInput);
  };

  const handleConfirmItem = (uid: string) => {
    const target = plateItems.find((i) => i.uid === uid);
    if (!target) return;
    if (target.isProcessed && !labelChecks[uid]) return;

    const next = plateItems.map((item) =>
      item.uid === uid
        ? {
            ...item,
            resolution: (item.status === 'contains'
              ? 'overridden'
              : 'confirmed') as EvaluatedPlateItem['resolution'],
            confirmedBy:
              item.status === 'contains'
                ? isId
                  ? 'Diabaikan oleh Dina (ringan)'
                  : 'Overridden by Dina'
                : isId
                ? 'Dikonfirmasi oleh Dina'
                : 'Confirmed by Dina',
            labelChecked: true,
          }
        : item
    );
    pushHistory(next);
  };

  const handleSwapItem = (uid: string) => {
    const next = plateItems.map((item) => {
      if (item.uid !== uid) return item;
      const catalogMatch = CATALOG_FOODS.find((c) => c.id === item.sourceId);
      const swapName =
        catalogMatch?.safeSwapName ??
        (isId ? 'Pengganti bahan segar yang aman' : 'Safe whole-food substitute');
      return {
        ...item,
        name: swapName,
        status: 'clear' as const,
        matchedAllergens: [],
        matchedMembers: [],
        reason: isId
          ? `Diganti dari "${item.name}" dan sudah dicek aman.`
          : `Swapped from "${item.name}" and re-checked clear.`,
        resolution: 'swapped' as const,
        confirmedBy: isId ? 'Diganti & dikonfirmasi Dina' : 'Swapped & confirmed by Dina',
        isProcessed: false,
        labelChecked: true,
      };
    });
    pushHistory(next);
  };

  const handleRejectItem = (uid: string) => {
    const next = plateItems.map((item) =>
      item.uid === uid
        ? {
            ...item,
            resolution: 'rejected' as const,
            confirmedBy: isId ? 'Dikeluarkan dari menu' : 'Rejected from menu',
          }
        : item
    );
    pushHistory(next);
  };

  const handleEscalateItem = (uid: string) => {
    const next = plateItems.map((item) =>
      item.uid === uid
        ? {
            ...item,
            resolution: 'escalated' as const,
            confirmedBy: isId
              ? 'Dikirim ke keluarga · menunggu (ditahan)'
              : 'Sent to family · waiting (held)',
          }
        : item
    );
    pushHistory(next);
  };

  const handleRemoveItem = (uid: string) => {
    pushHistory(plateItems.filter((i) => i.uid !== uid));
  };

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    const previous = undoStack[undoStack.length - 1];
    setUndoStack((prev) => prev.slice(0, -1));
    setPlateItems(previous);
  };

  const handleResetDemo = () => {
    setUndoStack([]);
    setLabelChecks({});
    setFamilyProfile(getDefaultFamilyProfile(lang));
    setPlateItems([]);
    setCookingModeActive(false);
    setCookingStepIndex(0);
    setCookingOutcome(null);
  };

  const handleLoadSample = () => {
    setUndoStack([]);
    setLabelChecks({});
    setPlateItems(buildInitialSamplePlate(familyProfile, lang));
    setCookingOutcome(null);
  };

  const speakText = (message: string) => {
    if (audioMuted) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(message);
    utterance.rate = 0.92;
    utterance.lang = isId ? 'id-ID' : 'en-US';
    window.speechSynthesis.speak(utterance);
  };

  const speakCookingWarning = (item: EvaluatedPlateItem | null) => {
    const message = item
      ? item.matchedAllergens.length > 0
        ? isId
          ? `Berhenti. ${item.name} mungkin mengandung ${item.matchedAllergens
              .map((a) => formatAllergenName(a, lang))
              .join(' atau ')}. Ada anggota keluarga yang alergi.`
          : `Stop. ${item.name} may contain ${item.matchedAllergens
              .map((a) => formatAllergenName(a, lang))
              .join(' or ')}. A family member is allergic.`
        : isId
        ? `Perlu dicek. Periksa label untuk ${item.name}. Jenis tanggal: ${item.dateType === 'printed' ? 'tercetak' : 'perkiraan'}.`
        : `Needs review. Check label for ${item.name}. Date is ${item.dateType}.`
      : isId
      ? `Langkah ${cookingStepIndex + 1} dari ${activeRecipe.steps.length}: ${
          activeRecipe.steps[cookingStepIndex] ?? 'Siap disajikan.'
        }`
      : `Step ${cookingStepIndex + 1} of ${activeRecipe.steps.length}: ${
          activeRecipe.steps[cookingStepIndex] ?? 'Ready to serve.'
        }`;
    speakText(message);
  };

  const openCookingMode = (recipeToLoad?: ContinuedRecipe) => {
    if (recipeToLoad) {
      setActiveRecipe(recipeToLoad);
    }
    setCookingStepIndex(0);
    setCookingModeActive(true);
    setCookingOutcome(null);
    if (!recipeToLoad && cookingAlertItem) {
      speakCookingWarning(cookingAlertItem);
    }
  };

  const handleStartNextRecipe = (recipe: ContinuedRecipe) => {
    setActiveRecipe(recipe);
    setCookingStepIndex(0);
    setCookingModeActive(true);
    setCookingOutcome(
      isId
        ? `Memulai resep berikutnya: ${recipe.title}`
        : `Started next recipe: ${recipe.title}`
    );
    speakText(
      isId
        ? `Memulai ${recipe.title}. Langkah 1: ${recipe.steps[0] ?? ''}`
        : `Starting ${recipe.title}. Step 1: ${recipe.steps[0] ?? ''}`
    );
  };

  const fetchYouTubeMatches = useCallback(
    async (overrideQuery?: string, overrideIngredients?: string[]) => {
      setYoutubeLoading(true);
      setYoutubeError(null);
      try {
        const res = await fetch('/api/mbg/youtube-match', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ingredients: overrideIngredients ?? activePlateIngredientNames,
            allergies: activeAllergyNames,
            customQuery: overrideQuery,
            lang,
          }),
        });
        const data = (await res.json()) as {
          query?: string;
          videos?: YouTubeVideoItem[];
          error?: string;
        };
        if (!res.ok) {
          throw new Error(
            data.error ||
              (isId ? 'Gagal memuat rekomendasi YouTube.' : 'Could not load YouTube matches.')
          );
        }
        const videos = Array.isArray(data.videos) ? data.videos : [];
        setYoutubeQuery(data.query || '');
        setYoutubeVideos(videos);
        if (videos.length > 0) {
          setSelectedVideoId((prev) =>
            prev && videos.some((v) => v.videoId === prev) ? prev : videos[0].videoId
          );
        } else {
          setSelectedVideoId(null);
        }
      } catch (err) {
        setYoutubeError(
          err instanceof Error
            ? err.message
            : isId
            ? 'Tidak dapat mengambil rekomendasi YouTube.'
            : 'Unable to fetch YouTube recommendations.'
        );
      } finally {
        setYoutubeLoading(false);
      }
    },
    [activePlateIngredientNames, activeAllergyNames, lang, isId]
  );

  // Load initial matching YouTube recipes on first mount
  useEffect(() => {
    void fetchYouTubeMatches();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const runGeminiAssistWithContext = useCallback(
    async (
      ingredientsList: string[],
      warningsList: string[],
      customQuestion?: string,
      scrollToRecipes = false
    ) => {
      setGeminiLoading(true);
      setGeminiError(null);
      try {
        const res = await fetch('/api/mbg/gemini-assist', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ingredients: ingredientsList,
            allergies: activeAllergyNames,
            warnings: warningsList,
            question: (customQuestion ?? geminiQuestion).trim(),
            lang,
          }),
        });
        const data = (await res.json()) as GeminiAssistResponse & { error?: string };
        if (!res.ok) {
          throw new Error(
            data.error || (isId ? 'Kolaborasi Gemini gagal.' : 'Gemini collaboration failed.')
          );
        }
        setGeminiData(data);
        if (data.youtubeSearchQuery) {
          void fetchYouTubeMatches(data.youtubeSearchQuery, ingredientsList);
        }
        if (scrollToRecipes) {
          setTimeout(() => {
            recipesSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          }, 120);
        }
      } catch (err) {
        setGeminiError(
          err instanceof Error
            ? err.message
            : isId
            ? 'Tidak dapat terhubung ke asisten Gemini.'
            : 'Unable to connect to Gemini assistant.'
        );
      } finally {
        setGeminiLoading(false);
      }
    },
    [activeAllergyNames, geminiQuestion, lang, isId, fetchYouTubeMatches]
  );

  const handleGeminiAssist = async (e?: FormEvent) => {
    if (e) e.preventDefault();
    await runGeminiAssistWithContext(activePlateIngredientNames, activeWarnings);
  };

  const evaluateAndMergeScannedItems = (
    items: ScannedIngredientItem[],
    previewDataUrl: string
  ) => {
    const existingSet = new Set(
      plateItems.filter((i) => i.resolution !== 'rejected').map((i) => i.name.trim().toLowerCase())
    );
    const itemsToEvaluate = items.filter(
      (scanned) => !existingSet.has(scanned.name.trim().toLowerCase())
    );

    if (itemsToEvaluate.length === 0) {
      return plateItems;
    }

    const evaluatedNewItems = itemsToEvaluate.map((scanned, idx) => {
      const lowerName = scanned.name.toLowerCase();
      const lowerExtra = scanned.canonicalKeywords.toLowerCase();
      const matchedCatalog = CATALOG_FOODS.find(
        (c) =>
          lowerName.includes(c.indonesianLabel.toLowerCase()) ||
          c.indonesianLabel.toLowerCase().includes(lowerName) ||
          lowerName.includes(c.name.toLowerCase()) ||
          lowerExtra.includes(c.indonesianLabel.toLowerCase())
      );

      return evaluateIngredient(scanned.name, familyProfile, {
        sourceId: matchedCatalog?.id ?? `scan-${idx}`,
        category: scanned.category,
        isProcessed: scanned.isProcessed,
        dateType: scanned.dateType,
        daysUntilExpiry: scanned.estimatedDaysUntilExpiry,
        extraKeywords: scanned.canonicalKeywords,
        photo: matchedCatalog?.photo ?? {
          url: previewDataUrl,
          alt: scanned.name,
          caption: scanned.name,
        },
        simulateWozFalseClear: wozProbeMode,
        simulateWozFalseAlarm: wozProbeMode,
        lang,
      });
    });

    const combinedPlate = [...evaluatedNewItems, ...plateItems];
    pushHistory(combinedPlate);
    return combinedPlate;
  };

  const handleAddScannedItems = (
    items: ScannedIngredientItem[],
    previewDataUrl: string
  ) => {
    evaluateAndMergeScannedItems(items, previewDataUrl);
  };

  const handleCookWithScannedItems = (
    items: ScannedIngredientItem[],
    sceneSummary: string,
    previewDataUrl: string
  ) => {
    const combinedPlate = evaluateAndMergeScannedItems(items, previewDataUrl);
    const nextIngredients = combinedPlate
      .filter((i) => i.resolution !== 'rejected')
      .map((i) => i.name);
    const nextWarnings = combinedPlate
      .filter(
        (item) =>
          item.resolution !== 'rejected' &&
          (item.status === 'contains' || item.status === 'needs_review')
      )
      .map((item) =>
        item.status === 'contains'
          ? `${item.name} (${item.matchedAllergens.map((a) => formatAllergenName(a, lang)).join(', ')})`
          : `${item.name} (${isId ? 'perlu dicek' : 'needs review'}: ${item.reason})`
      );

    const scanPrompt = isId
      ? `Bahan dari foto sudah ditambahkan (${sceneSummary || items.map((i) => i.name).join(', ')}). Gunakan bahan-bahan di piring ini untuk menyarankan 3 resep sehat rumahan 6-langkah yang siap dimasak & bebas alergi keluarga aktif.`
      : `Scanned ingredients have been added (${sceneSummary || items.map((i) => i.name).join(', ')}). Use these plate ingredients to suggest 3 ready-to-cook 6-step healthy recipes avoiding active family allergies.`;

    void runGeminiAssistWithContext(nextIngredients, nextWarnings, scanPrompt, true);
  };

  const filteredCatalog =
    categoryFilter === 'all'
      ? CATALOG_FOODS
      : CATALOG_FOODS.filter((item) => item.category === categoryFilter);

  const isWarningStep = cookingStepIndex === 2 && Boolean(cookingAlertItem);
  const selectedVideo = youtubeVideos.find((v) => v.videoId === selectedVideoId) ?? youtubeVideos[0] ?? null;

  return (
    <section
      id="demo"
      className="relative py-16 sm:py-20 border-t border-[#1F2933]/10 overflow-hidden"
    >
      {/* Floating culinary accents flanking the interactive demo */}
      <motion.div
        aria-hidden="true"
        animate={{ y: [0, -16, 0], rotate: [0, 5, 0], scale: [1, 1.04, 1] }}
        transition={{ duration: 6.2, repeat: Infinity, ease: 'easeInOut' }}
        className="hidden lg:block absolute top-12 right-8 w-24 h-24 rounded-full overflow-hidden border-4 border-white shadow-xl opacity-95 pointer-events-none"
      >
        <FoodPhoto src={FOOD_PHOTOS.nasiGoreng.url} alt="" aspectClass="w-full h-full" />
      </motion.div>

      <motion.div
        aria-hidden="true"
        animate={{ y: [0, 14, 0], rotate: [0, -4, 0] }}
        transition={{ duration: 7.2, repeat: Infinity, ease: 'easeInOut', delay: 0.7 }}
        className="hidden lg:block absolute bottom-16 left-8 w-20 h-20 rounded-2xl overflow-hidden border-4 border-white shadow-xl opacity-90 pointer-events-none"
      >
        <FoodPhoto src={FOOD_PHOTOS.eggGrainBowl.url} alt="" aspectClass="w-full h-full" />
      </motion.div>

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        {/* Section Header */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="flex flex-col lg:flex-row lg:items-end justify-between gap-6"
        >
          <div className="max-w-3xl">
            <p className="text-sm font-semibold text-[#FF8A3D] mb-2">
              {isId
                ? '04 · Pemindai Dapur & Meal Guardian'
                : '04 · Live Kitchen Scanner & Meal Guardian'}
            </p>
            <h2 className="font-display font-bold text-[#14281D] text-[clamp(1.85rem,3.6vw,2.8rem)] leading-tight">
              {isId
                ? 'Pindai foto bahan dapur langsung—cek '
                : 'Scan real kitchen ingredients—check '}
              <span className="font-editorial text-[#2F8F5B]">
                {isId ? 'alergi & buat resep sehat.' : 'allergies & generate recipes.'}
              </span>
            </h2>
            <p className="text-base sm:text-lg text-[#52606D] mt-3">
              {isId
                ? 'Unggah atau foto bahan makanan dan label bumbu dengan kamera untuk langsung dicek & dimasukkan ke antrean Guardian, lalu otomatis buat resep sehat bebas alergi beserta video masaknya.'
                : 'Upload or snap ingredients and packaged condiment labels to check & add them into Guardian automatically, then generate allergy-safe healthy recipes and cooking tutorials.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handleUndo}
              disabled={undoStack.length === 0}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-[#1F2933]/15 bg-white text-sm font-semibold text-[#1F2933] inline-flex items-center gap-2 disabled:opacity-40 hover:bg-[#F5EDE1] transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              <Undo2 className="w-4 h-4" aria-hidden="true" />
              <span>{isId ? 'Urungkan' : 'Undo'}</span>
            </button>
            <button
              type="button"
              onClick={handleLoadSample}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-[#2F8F5B]/30 bg-[#2F8F5B]/10 text-sm font-semibold text-[#14281D] hover:bg-[#2F8F5B]/20 transition-colors cursor-pointer"
            >
              {isId ? 'Muat Contoh Menu' : 'Load Sample Menu'}
            </button>
            <button
              type="button"
              onClick={handleResetDemo}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-[#1F2933]/15 bg-white text-sm font-semibold text-[#1F2933] inline-flex items-center gap-2 hover:bg-[#F5EDE1] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>{isId ? 'Kosongkan Piring' : 'Reset Plate'}</span>
            </button>
          </div>
        </motion.div>

        {/* Interactive Demo Workspace */}
        <div className="bg-white rounded-[28px] border border-[#1F2933]/10 p-5 sm:p-8 shadow-sm space-y-8">
          {/* Top Control Bar: Family Allergy Profile (Fixed + Typeable Custom Allergies) */}
          <div className="space-y-4 pb-6 border-b border-[#1F2933]/10">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <p className="text-xs font-semibold text-[#52606D] mb-2">
                  {isId
                    ? 'Profil Alergi Keluarga Aktif (Pilihan Dwibahasa Tetap + Alergi Kustom)'
                    : 'Active Family Allergy Profile (Fixed Bilingual Picker + Custom Typed Allergies)'}
                </p>
                <div className="flex flex-wrap gap-2">
                  {familyProfile.map((member) => (
                    <div key={member.id} className="inline-flex items-stretch">
                      <button
                        type="button"
                        onClick={() => handleToggleAllergy(member.id)}
                        aria-pressed={member.active}
                        className={`min-h-[44px] px-3.5 py-2 text-xs sm:text-sm font-semibold border rounded-l-xl border-r-0 transition-colors cursor-pointer ${
                          member.active
                            ? 'bg-[#14281D] text-white border-[#14281D]'
                            : 'bg-[#FFF8F0] text-[#52606D] border-[#1F2933]/15 hover:text-[#1F2933]'
                        }`}
                      >
                        {member.displayLabel} ·{' '}
                        {member.active ? (isId ? 'AKTIF' : 'ON') : isId ? 'NONAKTIF' : 'OFF'}
                      </button>

                      <AllergenTooltip
                        allergen={member.allergen}
                        align="left"
                        placement="bottom"
                        iconOnly
                        ariaLabel={
                          isId
                            ? `Pelajari tentang ${member.displayLabel}`
                            : `Learn about ${member.displayLabel}`
                        }
                        triggerClassName={`min-h-[44px] px-2.5 border transition-colors cursor-pointer inline-flex items-center justify-center ${
                          member.isCustom ? 'border-r-0' : 'rounded-r-xl'
                        } ${
                          member.active
                            ? 'bg-[#14281D] text-[#FFD166] hover:bg-[#1e3a2a] border-[#14281D] border-l-white/20'
                            : 'bg-[#FFF8F0] text-[#2F8F5B] hover:bg-[#F5EDE1] border-[#1F2933]/15'
                        }`}
                      >
                        <Info className="w-4 h-4" aria-hidden="true" />
                      </AllergenTooltip>

                      {member.isCustom && (
                        <button
                          type="button"
                          onClick={() => handleRemoveCustomAllergy(member.id)}
                          aria-label={
                            isId
                              ? `Hapus alergi kustom ${member.displayLabel}`
                              : `Remove custom allergy ${member.displayLabel}`
                          }
                          className={`min-h-[44px] px-2.5 rounded-r-xl border transition-colors cursor-pointer ${
                            member.active
                              ? 'bg-[#14281D] text-white/80 hover:text-white border-[#14281D] border-l-white/20'
                              : 'bg-[#FFF8F0] text-[#52606D] hover:text-[#C83E3B] border-[#1F2933]/15'
                          }`}
                        >
                          <X className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => setWozProbeMode((prev) => !prev)}
                  aria-pressed={wozProbeMode}
                  className={`min-h-[44px] px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold border transition-colors cursor-pointer ${
                    wozProbeMode
                      ? 'bg-[#FF8A3D] text-[#1F2933] border-[#FF8A3D]'
                      : 'bg-[#FFF8F0] text-[#1F2933] border-[#1F2933]/15 hover:bg-[#F5EDE1]'
                  }`}
                >
                  {wozProbeMode
                    ? isId
                      ? 'Uji Kegagalan WoZ: AKTIF (W1–W3)'
                      : 'WoZ Failure Probe: ON (W1–W3)'
                    : isId
                    ? 'Simulasikan Uji Kegagalan WoZ'
                    : 'Simulate WoZ Failure Probe'}
                </button>
              </div>
            </div>

            {/* Typeable Custom Allergy Bar */}
            <form
              onSubmit={handleCustomAllergySubmit}
              className="flex flex-col sm:flex-row sm:items-center gap-2.5 pt-1"
            >
              <label htmlFor="custom-allergy-input" className="sr-only">
                {isId
                  ? 'Ketik alergi atau intoleransi tambahan'
                  : 'Type additional allergy or intolerance'}
              </label>
              <input
                id="custom-allergy-input"
                type="text"
                value={customAllergyInput}
                onChange={(e) => setCustomAllergyInput(e.target.value)}
                placeholder={
                  isId
                    ? 'Ketik alergi atau intoleransi lain (mis. wijen, susu/dairy, gluten, kacang mede, MSG)...'
                    : 'Type more allergies or intolerances (e.g. sesame, dairy, gluten, cashew, MSG)...'
                }
                className="flex-1 min-h-[44px] px-4 py-2 rounded-xl border border-[#1F2933]/20 bg-[#FFF8F0] text-sm text-[#1F2933] placeholder:text-[#52606D]"
              />
              <button
                type="submit"
                className="min-h-[44px] px-4 py-2 rounded-xl bg-[#14281D] text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-[#1e3a2a] transition-colors cursor-pointer shrink-0"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>{isId ? 'Tambah Alergi' : 'Add Allergy'}</span>
              </button>
              <div className="flex flex-wrap items-center gap-1.5">
                {QUICK_ALLERGY_CHIPS.map((chip) => (
                  <button
                    key={chip.term}
                    type="button"
                    onClick={() => handleAddCustomAllergy(chip.term)}
                    className="min-h-[36px] px-2.5 py-1 rounded-lg bg-[#FFF8F0] border border-[#1F2933]/15 text-xs font-medium text-[#52606D] hover:text-[#14281D] hover:border-[#2F8F5B] transition-colors cursor-pointer"
                  >
                    + {isId ? chip.labelId : chip.labelEn}
                  </button>
                ))}
              </div>
            </form>

            {/* Interactive Educational Allergen Guide Bar */}
            <div className="pt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#52606D]">
              <span className="font-semibold text-[#14281D] inline-flex items-center gap-1.5">
                <Info className="w-3.5 h-3.5 text-[#2F8F5B]" aria-hidden="true" />
                <span>
                  {isId
                    ? 'Panduan Alergen Umum (arahkan kursor atau ketuk istilah):'
                    : 'Common Allergen Guide (hover or tap any term):'}
                </span>
              </span>
              {(['peanut', 'shrimp', 'egg', 'soy', 'milk', 'wheat', 'fish', 'sesame', 'cashew'] as const).map(
                (allergenKey) => (
                  <AllergenTooltip
                    key={allergenKey}
                    allergen={allergenKey}
                    align="left"
                    placement="bottom"
                    triggerClassName="inline-flex items-center gap-1 text-xs font-medium text-[#2F8F5B] hover:text-[#14281D] underline decoration-dotted underline-offset-4 cursor-pointer py-1"
                  />
                )
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* LEFT: Photo Ingredient Scanner, Meal Builder Catalog & Custom Input (7 cols) */}
            <div className="lg:col-span-7 space-y-6">
              <IngredientScanner
                allergies={activeAllergyNames}
                existingIngredientNames={activePlateIngredientNames}
                recipesGenerating={geminiLoading}
                onAddScannedItems={handleAddScannedItems}
                onCookWithScannedItems={handleCookWithScannedItems}
              />

              <form onSubmit={handleCustomSubmit} className="space-y-3">
                <label
                  htmlFor="custom-ingredient-input"
                  className="block text-sm font-semibold text-[#14281D]"
                >
                  {isId
                    ? 'Atau ketik bahan apa saja secara manual'
                    : 'Or type any ingredient manually'}
                </label>
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    id="custom-ingredient-input"
                    type="text"
                    value={customInput}
                    onChange={(e) => setCustomInput(e.target.value)}
                    placeholder={
                      isId
                        ? 'mis. kecap manis, telor ayam, rebon, wijen, sodium caseinate'
                        : 'e.g. kecap manis, telor ayam, rebon, wijen, sodium caseinate'
                    }
                    className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl border border-[#1F2933]/20 bg-[#FFF8F0] text-sm text-[#1F2933] placeholder:text-[#52606D]"
                  />
                  <button
                    type="submit"
                    className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#2F8F5B] text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-[#257449] transition-colors cursor-pointer shrink-0"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                    <span>{isId ? 'Cek & Tambah' : 'Check & Add'}</span>
                  </button>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="text-[#52606D] font-medium">
                    {isId ? 'Kasus uji cepat E1:' : 'Quick E1 test cases:'}
                  </span>
                  {QUICK_TEST_CHIPS.map((chip) => (
                    <button
                      key={chip.label}
                      type="button"
                      onClick={() =>
                        handleAddCustomString(chip.label, chip.category, chip.processed)
                      }
                      className="min-h-[36px] px-3 py-1 rounded-lg bg-[#FFF8F0] border border-[#1F2933]/15 font-mono text-xs text-[#1F2933] hover:border-[#2F8F5B] hover:bg-[#2F8F5B]/10 transition-colors cursor-pointer"
                    >
                      + {chip.label}
                    </button>
                  ))}
                </div>
              </form>

              {/* Category Filter Bar */}
              <div
                role="tablist"
                aria-label={isId ? 'Saring komponen menu' : 'Filter meal components'}
                className="flex items-center gap-1.5 overflow-x-auto pb-1"
              >
                {CATEGORY_FILTERS.map((cat) => {
                  const active = categoryFilter === cat.id;
                  return (
                    <button
                      key={cat.id}
                      role="tab"
                      type="button"
                      aria-selected={active}
                      onClick={() => setCategoryFilter(cat.id)}
                      className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#2F8F5B] text-white'
                          : 'bg-[#FFF8F0] text-[#52606D] hover:text-[#1F2933]'
                      }`}
                    >
                      {isId ? cat.labelId : cat.labelEn}
                    </button>
                  );
                })}
              </div>

              {/* Food Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {filteredCatalog.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleAddCatalogItem(item)}
                    className="group text-left bg-[#FFF8F0] hover:bg-[#F5ECE0] border border-[#1F2933]/10 rounded-2xl p-3 flex items-center gap-3.5 transition-colors cursor-pointer min-h-[72px]"
                  >
                    <FoodPhoto
                      src={item.photo.url}
                      alt={item.photo.alt}
                      aspectClass="w-16 h-16 rounded-xl shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium text-[#2F8F5B]">
                        {isId ? CATEGORY_LABEL_ID[item.category] : CATEGORY_LABEL_EN[item.category]} ·{' '}
                        {isId
                          ? `tanggal ${item.defaultDateType === 'printed' ? 'tercetak' : 'perkiraan'}`
                          : `${item.defaultDateType} date`}
                      </p>
                      <p className="text-sm font-bold text-[#14281D] truncate">
                        {item.indonesianLabel}
                      </p>
                      <p className="text-xs text-[#52606D] truncate">{item.name}</p>
                    </div>
                    <span
                      aria-hidden="true"
                      className="w-9 h-9 rounded-xl bg-white border border-[#1F2933]/10 flex items-center justify-center text-[#2F8F5B] group-hover:bg-[#2F8F5B] group-hover:text-white transition-colors shrink-0"
                    >
                      <Plus className="w-4 h-4" />
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* RIGHT: Live Balance Meter, Guardian Plate & HITL Queue (5 cols) */}
            <div className="lg:col-span-5 space-y-5">
              {/* Balanced Plate Meter */}
              <div className="bg-[#FFF8F0] rounded-2xl p-5 border border-[#1F2933]/10 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-lg font-bold text-[#14281D]">
                    {isId ? 'Meter Gizi Seimbang' : 'Meal Balance Meter'}
                  </h3>
                  <span className="font-mono tabular-nums text-sm font-bold text-[#2F8F5B]">
                    {balance.scorePercent}% {isId ? 'terpenuhi' : 'covered'}
                  </span>
                </div>

                <div
                  role="progressbar"
                  aria-valuenow={balance.scorePercent}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={isId ? 'Cakupan gizi seimbang' : 'Meal balance coverage'}
                  className="h-3 w-full rounded-full bg-[#1F2933]/10 overflow-hidden"
                >
                  <div
                    className="h-full rounded-full bg-[#2F8F5B] transition-all duration-300"
                    style={{ width: `${balance.scorePercent}%` }}
                  />
                </div>

                <div className="grid grid-cols-5 gap-1.5 text-center pt-1">
                  {(['staple', 'protein', 'vegetable', 'fruit', 'drink'] as MealCategory[]).map(
                    (grp) => {
                      const hasGroup = balance.coveredGroups.includes(grp);
                      return (
                        <div
                          key={grp}
                          className={`py-1.5 px-1 rounded-lg text-[11px] font-semibold border ${
                            hasGroup
                              ? 'bg-[#2F8F5B]/15 border-[#2F8F5B]/40 text-[#14281D]'
                              : 'bg-white border-[#1F2933]/10 text-[#52606D]'
                          }`}
                        >
                          {isId ? CATEGORY_LABEL_ID[grp] : CATEGORY_LABEL_EN[grp]}
                        </div>
                      );
                    }
                  )}
                </div>

                <p className="text-xs text-[#52606D] leading-relaxed">{balance.guidance}</p>
              </div>

              {/* Guardian Plate Status & HITL Queue */}
              <div className="bg-[#FFF8F0] rounded-2xl p-5 border border-[#1F2933]/10 space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h3 className="font-display text-lg font-bold text-[#14281D]">
                      {isId ? 'Antrean Menu Guardian' : 'Guardian Menu Queue'}
                    </h3>
                    <p className="text-xs text-[#52606D]">
                      <span className="font-mono font-semibold text-[#1F2933]">
                        {notCheckedCount} {isId ? 'belum dicek' : 'not checked'}
                      </span>{' '}
                      <span aria-hidden="true">·</span> {plateItems.length}{' '}
                      {isId ? 'total bahan' : 'total items'}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => openCookingMode()}
                    className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#14281D] text-white text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#1e3a2a] transition-colors cursor-pointer shrink-0"
                  >
                    <Flame className="w-4 h-4 text-[#FFD166]" aria-hidden="true" />
                    <span>{isId ? 'Mode Masak (S4)' : 'Cook Mode (S4)'}</span>
                  </button>
                </div>

                {plateItems.length === 0 ? (
                  <div className="bg-white rounded-2xl border border-dashed border-[#1F2933]/20 p-6 text-center space-y-3">
                    <p className="text-sm font-semibold text-[#14281D]">
                      {isId
                        ? 'Piring menu mingguan Anda masih kosong.'
                        : 'Your weekly meal plate is empty.'}
                    </p>
                    <p className="text-xs text-[#52606D]">
                      {isId
                        ? 'Ketuk bahan makanan di kiri atau muat menu contoh untuk melihat peringatan 3-status Guardian dan kontrol HITL.'
                        : 'Tap any food on the left or reload the sample menu to inspect Guardian’s 3-state alerts and HITL controls.'}
                    </p>
                    <button
                      type="button"
                      onClick={handleLoadSample}
                      className="min-h-[44px] px-4 py-2 rounded-xl bg-[#2F8F5B] text-white text-xs font-semibold hover:bg-[#257449] transition-colors cursor-pointer"
                    >
                      {isId ? 'Muat Contoh Menu' : 'Load Sample Menu'}
                    </button>
                  </div>
                ) : (
                  <ul className="space-y-3">
                    {plateItems.map((item) => {
                      const isContains = item.status === 'contains';
                      const isReview = item.status === 'needs_review';
                      const isRejected = item.resolution === 'rejected';
                      const needsAction =
                        (isContains || isReview) && item.resolution === 'pending';

                      return (
                        <li
                          key={item.uid}
                          className={`rounded-2xl p-4 border transition-colors ${
                            isRejected
                              ? 'bg-white/60 border-[#1F2933]/10 opacity-65'
                              : isContains
                              ? 'bg-[#FFF5F5] border-[#C83E3B]/35'
                              : isReview
                              ? 'bg-white border-[#FF8A3D]/50'
                              : 'bg-white border-[#2F8F5B]/25'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-3">
                            {item.photo && (
                              <FoodPhoto
                                src={item.photo.url}
                                alt={item.photo.alt}
                                aspectClass="w-12 h-12 rounded-xl shrink-0 mt-0.5"
                              />
                            )}
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center flex-wrap gap-1.5 text-xs font-bold mb-1">
                                {isContains ? (
                                  <span className="inline-flex items-center flex-wrap gap-1 text-[#C83E3B]">
                                    <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
                                    <span>{isId ? 'Mengandung' : 'Contains'}</span>
                                    {item.matchedAllergens.map((allergen, idx) => (
                                      <span key={allergen} className="inline-flex items-center gap-1">
                                        {idx > 0 && <span>,</span>}
                                        <AllergenTooltip
                                          allergen={allergen}
                                          align="left"
                                          triggerClassName="inline-flex items-center gap-1 underline decoration-dotted underline-offset-4 text-[#C83E3B] hover:text-[#9f2b29] cursor-pointer font-bold"
                                        >
                                          <span>{formatAllergenName(allergen, lang)}</span>
                                          <Info className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                        </AllergenTooltip>
                                      </span>
                                    ))}
                                  </span>
                                ) : isReview ? (
                                  <span className="inline-flex items-center flex-wrap gap-1 text-[#B84A00]">
                                    <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                                    <span>{isId ? 'Perlu dicek' : 'Needs review'}</span>
                                    {item.matchedAllergens.length > 0 && (
                                      <>
                                        <span aria-hidden="true">·</span>
                                        {item.matchedAllergens.map((allergen, idx) => (
                                          <span key={allergen} className="inline-flex items-center gap-1">
                                            {idx > 0 && <span>,</span>}
                                            <AllergenTooltip
                                              allergen={allergen}
                                              align="left"
                                              triggerClassName="inline-flex items-center gap-1 underline decoration-dotted underline-offset-4 text-[#B84A00] hover:text-[#14281D] cursor-pointer font-bold"
                                            >
                                              <span>{formatAllergenName(allergen, lang)}</span>
                                              <Info className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                            </AllergenTooltip>
                                          </span>
                                        ))}
                                      </>
                                    )}
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 text-[#2F8F5B]">
                                    <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                                    <span>{isId ? 'Aman' : 'Clear'}</span>
                                  </span>
                                )}
                                <span aria-hidden="true" className="text-[#52606D]">
                                  ·
                                </span>
                                <span className="text-[#52606D] font-medium inline-flex items-center gap-1">
                                  <Clock className="w-3 h-3" aria-hidden="true" />
                                  {isId
                                    ? item.dateType === 'printed'
                                      ? 'tercetak'
                                      : 'perkiraan'
                                    : item.dateType}{' '}
                                  ({item.daysUntilExpiry}
                                  {isId ? 'h' : 'd'}{' '}
                                  {item.expiryUrgency === 'use_soon'
                                    ? isId
                                      ? '· Pakai segera'
                                      : '· Use soon'
                                    : ''}
                                  )
                                </span>
                              </div>

                              <p className="text-base font-bold text-[#14281D]">{item.name}</p>
                            </div>

                            <button
                              type="button"
                              onClick={() => handleRemoveItem(item.uid)}
                              aria-label={
                                isId
                                  ? `Hapus ${item.name} dari piring`
                                  : `Remove ${item.name} from plate`
                              }
                              className="min-w-[36px] min-h-[36px] rounded-lg text-[#52606D] hover:text-[#C83E3B] hover:bg-[#FFF5F5] flex items-center justify-center transition-colors cursor-pointer shrink-0"
                            >
                              <Trash2 className="w-4 h-4" aria-hidden="true" />
                            </button>
                          </div>

                          {item.readAs && (
                            <p className="text-xs font-mono text-[#1F2933] mt-1.5">
                              {isId ? 'Dibaca sistem:' : 'I read this as:'}{' '}
                              <span className="font-semibold">{item.readAs}</span>
                            </p>
                          )}
                          <p className="text-xs text-[#52606D] mt-1 leading-snug">{item.reason}</p>

                          {item.wozNote && (
                            <p className="text-xs font-semibold text-[#B84A00] mt-1.5">
                              {item.wozNote}
                            </p>
                          )}

                          {item.confirmedBy && item.resolution !== 'pending' && (
                            <p className="text-xs font-semibold text-[#14281D] mt-2 pt-2 border-t border-[#1F2933]/10">
                              Status: {item.confirmedBy}
                            </p>
                          )}

                          {needsAction && (
                            <div className="mt-3 pt-3 border-t border-[#1F2933]/10 space-y-2.5">
                              {item.isProcessed && (
                                <label className="flex items-center gap-2 text-xs font-medium text-[#1F2933] cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={Boolean(labelChecks[item.uid])}
                                    onChange={(e) =>
                                      setLabelChecks((prev) => ({
                                        ...prev,
                                        [item.uid]: e.target.checked,
                                      }))
                                    }
                                    className="w-4 h-4 accent-[#2F8F5B] rounded"
                                  />
                                  <span>
                                    {isId
                                      ? 'Saya sudah membaca label kemasan fisik'
                                      : 'I have read the physical package label'}
                                  </span>
                                </label>
                              )}

                              <div className="grid grid-cols-2 gap-2">
                                <button
                                  type="button"
                                  onClick={() => handleConfirmItem(item.uid)}
                                  disabled={item.isProcessed && !labelChecks[item.uid]}
                                  className="min-h-[44px] px-3 py-2 rounded-xl bg-[#2F8F5B] text-white text-xs font-semibold hover:bg-[#257449] disabled:opacity-40 transition-colors cursor-pointer disabled:cursor-not-allowed"
                                >
                                  {isContains
                                    ? isId
                                      ? 'Abaikan (Ringan)'
                                      : 'Override (Mild)'
                                    : isId
                                    ? 'Konfirmasi'
                                    : 'Confirm'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleSwapItem(item.uid)}
                                  className="min-h-[44px] px-3 py-2 rounded-xl bg-[#2F8F5B]/15 text-[#14281D] text-xs font-semibold inline-flex items-center justify-center gap-1 hover:bg-[#2F8F5B]/25 transition-colors cursor-pointer"
                                >
                                  <ArrowLeftRight className="w-3.5 h-3.5" aria-hidden="true" />
                                  <span>{isId ? 'Ganti bahan' : 'Swap item'}</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleRejectItem(item.uid)}
                                  className="min-h-[44px] px-3 py-2 rounded-xl bg-[#C83E3B]/10 text-[#C83E3B] text-xs font-semibold inline-flex items-center justify-center gap-1 hover:bg-[#C83E3B]/20 transition-colors cursor-pointer"
                                >
                                  <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                                  <span>{isId ? 'Tolak' : 'Reject'}</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleEscalateItem(item.uid)}
                                  className="min-h-[44px] px-3 py-2 rounded-xl bg-[#1F2933]/10 text-[#1F2933] text-xs font-semibold inline-flex items-center justify-center gap-1 hover:bg-[#1F2933]/15 transition-colors cursor-pointer"
                                >
                                  <Send className="w-3.5 h-3.5" aria-hidden="true" />
                                  <span>{isId ? 'Tanya keluarga' : 'Ask family'}</span>
                                </button>
                              </div>
                            </div>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </div>
          </div>

          {/* AFTER-WARNING SUGGESTED HEALTHY RECIPES */}
          {plateItems.length > 0 && (
            <div
              ref={recipesSectionRef}
              className="rounded-[24px] bg-[#FFF8F0] border border-[#1F2933]/15 p-5 sm:p-6 space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-[#2F8F5B]">
                    {activeWarnings.length > 0
                      ? isId
                        ? `Setelah Peringatan Menu (${activeWarnings.length} ditandai) · Alternatif Sehat & Aman`
                        : `After Meal Warnings (${activeWarnings.length} flagged) · Safe Healthy Alternatives`
                      : isId
                      ? 'Paduan Bahan Seimbang · Siap Dimasak'
                      : 'Balanced Pantry Matches · Ready to Cook'}
                  </p>
                  <h3 className="font-display text-lg sm:text-xl font-bold text-[#14281D] mt-0.5">
                    {isId
                      ? 'Saran Resep Sehat Memanfaatkan Bahan Pilihan Anda'
                      : 'Suggested Healthy Recipes Utilizing Your Selected Ingredients'}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => void handleGeminiAssist()}
                  disabled={geminiLoading}
                  className="min-h-[40px] px-4 py-2 rounded-xl bg-[#14281D] text-white text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#1e3a2a] disabled:opacity-50 transition-colors cursor-pointer shrink-0"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#FFD166]" aria-hidden="true" />
                  <span>
                    {geminiLoading
                      ? isId
                        ? 'Memperbarui...'
                        : 'Refreshing...'
                      : isId
                      ? 'Buat Resep & Sumber AI'
                      : 'Generate AI Recipes & Sources'}
                  </span>
                </button>
              </div>

              {geminiError && (
                <div
                  role="alert"
                  className="rounded-xl bg-[#FFF5F5] border border-[#C83E3B]/35 p-4 text-xs sm:text-sm text-[#C83E3B] font-medium flex flex-wrap items-center justify-between gap-3"
                >
                  <span>{geminiError}</span>
                  <button
                    type="button"
                    onClick={() => void handleGeminiAssist()}
                    disabled={geminiLoading}
                    className="min-h-[36px] px-3.5 py-1.5 rounded-lg bg-[#C83E3B] text-white text-xs font-bold hover:bg-[#ad3230] disabled:opacity-50 transition-colors cursor-pointer shrink-0"
                  >
                    {isId ? 'Coba Lagi' : 'Retry'}
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {combinedContinuedRecipes.slice(0, 3).map((recipe) => (
                  <article
                    key={recipe.id}
                    className="bg-white rounded-2xl p-4 sm:p-5 border border-[#1F2933]/10 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-2">
                      <p className="text-xs font-mono font-semibold text-[#2F8F5B]">
                        ~{recipe.prepMinutes} {isId ? 'mnt' : 'min'} · {recipe.steps.length}{' '}
                        {isId ? 'langkah' : 'steps'}
                      </p>
                      <h4 className="font-display text-base font-bold text-[#14281D] leading-snug">
                        {recipe.title}
                      </h4>
                      <p className="text-xs text-[#52606D] leading-relaxed">{recipe.whyItFits}</p>
                      {recipe.safeSwaps && (
                        <p className="text-xs font-medium text-[#B84A00]">
                          {isId ? 'Pengganti aman:' : 'Warning swap:'} {recipe.safeSwaps}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-col sm:flex-row gap-2">
                      <button
                        type="button"
                        onClick={() => handleStartNextRecipe(recipe)}
                        className="flex-1 min-h-[40px] px-3 py-2 rounded-xl bg-[#2F8F5B] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-[#257449] transition-colors cursor-pointer"
                      >
                        <Flame className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{isId ? 'Masak 6-Langkah' : '6-Step Cook'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          void fetchYouTubeMatches(
                            `${recipe.title} ${isId ? 'resep masak sehat' : 'healthy cooking tutorial'}`
                          );
                          youtubeSectionRef.current?.scrollIntoView({
                            behavior: 'smooth',
                            block: 'nearest',
                          });
                        }}
                        className="flex-1 min-h-[40px] px-3 py-2 rounded-xl bg-[#FFF8F0] border border-[#1F2933]/15 text-[#14281D] text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:border-[#FF8A3D] transition-colors cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5 text-[#FF8A3D]" aria-hidden="true" />
                        <span>{isId ? 'Tonton Tutorial' : 'Watch Tutorial'}</span>
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          )}

          {/* Interactive Cooking Mode (S4) — Full 6-Step Flow + Continued Next Recipes */}
          {cookingModeActive && (
            <div
              role="region"
              aria-label={
                isId
                  ? 'Mode memasak langkah demi langkah dan jaring pengaman'
                  : 'Cooking mode step-by-step and safety net'
              }
              className="rounded-[24px] bg-[#14281D] text-white p-6 sm:p-8 border border-white/15 space-y-6"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold text-[#FFD166]">
                    {isId ? 'Mode Masak (S4)' : 'Cooking Mode (S4)'} · {activeRecipe.title} ·{' '}
                    {isId ? 'Langkah' : 'Step'} {cookingStepIndex + 1} {isId ? 'dari' : 'of'}{' '}
                    {activeRecipe.steps.length}
                  </p>
                  <h3 className="font-display text-2xl font-bold text-white mt-1">
                    {isWarningStep && cookingAlertItem
                      ? isId
                        ? `BERHENTI — Cek ${cookingAlertItem.name}`
                        : `STOP — Check ${cookingAlertItem.name}`
                      : isId
                      ? `Langkah ${cookingStepIndex + 1}: Panduan Masak Aktif`
                      : `Step ${cookingStepIndex + 1}: Active Cooking Guidance`}
                  </h3>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setAudioMuted((prev) => !prev)}
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-white/10 text-white text-xs font-semibold inline-flex items-center gap-2 hover:bg-white/20 transition-colors cursor-pointer"
                  >
                    {audioMuted ? (
                      <VolumeX className="w-4 h-4 text-[#FFD166]" aria-hidden="true" />
                    ) : (
                      <Volume2 className="w-4 h-4 text-[#7CE0A8]" aria-hidden="true" />
                    )}
                    <span>
                      {audioMuted
                        ? isId
                          ? 'Suara Dibisukan (Teks Tetap Aktif)'
                          : 'Audio Muted (Text Works)'
                        : isId
                        ? 'Suara Aktif'
                        : 'Audio Unmuted'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => speakCookingWarning(isWarningStep ? cookingAlertItem : null)}
                    disabled={audioMuted}
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-[#FF8A3D] text-[#1F2933] text-xs font-bold hover:bg-[#ff9c5c] disabled:opacity-40 transition-colors cursor-pointer disabled:cursor-not-allowed"
                  >
                    {isId ? 'Bacakan Langkah Ini' : 'Speak Current Step'}
                  </button>
                </div>
              </div>

              {/* Active Cooking Ingredients Strip (Shows scanned & added ingredients used in cooking) */}
              {plateItems.some((i) => i.resolution !== 'rejected') && (
                <div className="rounded-2xl bg-white/10 border border-white/15 p-4 space-y-2.5">
                  <p className="text-xs font-semibold text-[#7CE0A8]">
                    {isId
                      ? 'Bahan Aktif yang Dipakai dalam Proses Memasak:'
                      : 'Active Ingredients Used in This Cooking Process:'}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {plateItems
                      .filter((i) => i.resolution !== 'rejected')
                      .map((item) => (
                        <div
                          key={item.uid}
                          className={`inline-flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-xs font-semibold border ${
                            item.status === 'contains'
                              ? 'bg-[#C83E3B]/25 border-[#FF9E9D]/50 text-white'
                              : item.status === 'needs_review'
                              ? 'bg-[#FF8A3D]/25 border-[#FFD166]/50 text-white'
                              : 'bg-white/10 border-white/20 text-white'
                          }`}
                        >
                          {item.photo && (
                            <img
                              src={item.photo.url}
                              alt={item.name}
                              className="w-5 h-5 rounded-md object-cover shrink-0"
                            />
                          )}
                          <span>{item.name}</span>
                        </div>
                      ))}
                  </div>
                </div>
              )}

              {/* Active Step Card */}
              <div className="rounded-2xl bg-white text-[#1F2933] p-5 sm:p-6 space-y-5">
                {isWarningStep && cookingAlertItem ? (
                  <div className="rounded-xl bg-[#FFF5F5] border border-[#C83E3B]/40 p-4 space-y-2.5">
                    <p className="text-xs font-bold text-[#C83E3B]">
                      {isId
                        ? 'Jaring Pengaman Alergen Terpicu Sebelum Mencampur'
                        : 'Allergen Safety Net Triggered Before Mixing'}
                    </p>
                    <p className="text-lg sm:text-xl font-bold text-[#C83E3B]">
                      {cookingAlertItem.matchedAllergens.length > 0
                        ? isId
                          ? `Peringatan suara: "Berhenti. ${cookingAlertItem.name} mungkin mengandung ${cookingAlertItem.matchedAllergens
                              .map((a) => formatAllergenName(a, lang))
                              .join(' atau ')}. Ada anggota keluarga yang alergi."`
                          : `Spoken alert: "Stop. ${cookingAlertItem.name} may contain ${cookingAlertItem.matchedAllergens
                              .map((a) => formatAllergenName(a, lang))
                              .join(' or ')}. A family member is allergic."`
                        : isId
                        ? `Peringatan suara: "Periksa ${cookingAlertItem.name} sebelum mencampur. Tanggal bersifat ${
                            cookingAlertItem.dateType === 'printed' ? 'tercetak' : 'perkiraan'
                          }."`
                        : `Spoken alert: "Review ${cookingAlertItem.name} before adding. Date is ${cookingAlertItem.dateType}."`}
                    </p>
                    {cookingAlertItem.matchedAllergens.length > 0 && (
                      <div className="flex flex-wrap items-center gap-2 pt-1 text-xs text-[#1F2933]">
                        <span className="font-semibold text-[#52606D]">
                          {isId ? 'Alasan ditandai:' : 'Why flagged:'}
                        </span>
                        {cookingAlertItem.matchedAllergens.map((allergen) => (
                          <AllergenTooltip
                            key={allergen}
                            allergen={allergen}
                            align="left"
                            triggerClassName="inline-flex items-center gap-1 font-bold text-[#C83E3B] underline decoration-dotted underline-offset-4 cursor-pointer"
                          >
                            <span>
                              {isId
                                ? `Pelajari ${formatAllergenName(allergen, lang)}`
                                : `Learn about ${formatAllergenName(allergen, lang)}`}
                            </span>
                            <Info className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          </AllergenTooltip>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-lg sm:text-xl font-bold text-[#14281D] leading-snug">
                    {activeRecipe.steps[cookingStepIndex]}
                  </p>
                )}

                {cookingOutcome && (
                  <p className="text-sm font-medium text-[#2F8F5B]">{cookingOutcome}</p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#1F2933]/10">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => setCookingStepIndex((i) => Math.max(0, i - 1))}
                      disabled={cookingStepIndex === 0}
                      className="min-h-[44px] px-4 py-2 rounded-xl border border-[#1F2933]/15 text-sm font-semibold text-[#1F2933] inline-flex items-center gap-1.5 disabled:opacity-40 hover:bg-[#FFF8F0] transition-colors cursor-pointer disabled:cursor-not-allowed"
                    >
                      <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                      <span>{isId ? 'Sebelumnya' : 'Previous'}</span>
                    </button>

                    {isWarningStep && cookingAlertItem && (
                      <button
                        type="button"
                        onClick={() => {
                          handleSwapItem(cookingAlertItem.uid);
                          setCookingOutcome(
                            isId
                              ? `Mengganti ${cookingAlertItem.name} dengan alternatif aman. Lanjut ke Langkah ${cookingStepIndex + 2}!`
                              : `Swapped ${cookingAlertItem.name} for a safe alternative. Continuing to Step ${cookingStepIndex + 2}!`
                          );
                          setCookingStepIndex((i) =>
                            Math.min(activeRecipe.steps.length - 1, i + 1)
                          );
                        }}
                        className="min-h-[44px] px-5 py-2 rounded-xl bg-[#C83E3B] text-white text-sm font-bold inline-flex items-center gap-1.5 hover:bg-[#ad3230] transition-colors cursor-pointer"
                      >
                        <ArrowLeftRight className="w-4 h-4" aria-hidden="true" />
                        <span>{isId ? 'Berhenti & Ganti Aman' : 'Stop & Swap Safely'}</span>
                      </button>
                    )}

                    {cookingStepIndex < activeRecipe.steps.length - 1 ? (
                      <button
                        type="button"
                        onClick={() => {
                          const nextIdx = cookingStepIndex + 1;
                          setCookingStepIndex(nextIdx);
                          setCookingOutcome(null);
                          if (nextIdx === 2 && cookingAlertItem) {
                            speakCookingWarning(cookingAlertItem);
                          }
                        }}
                        className="min-h-[44px] px-5 py-2 rounded-xl bg-[#2F8F5B] text-white text-sm font-bold inline-flex items-center gap-1.5 hover:bg-[#257449] transition-colors cursor-pointer"
                      >
                        <span>
                          {isId
                            ? `Lanjut ke Langkah ${cookingStepIndex + 2}`
                            : `Continue to Step ${cookingStepIndex + 2}`}
                        </span>
                        <ChevronRight className="w-4 h-4" aria-hidden="true" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          const currentIdx = combinedContinuedRecipes.findIndex(
                            (r) => r.id === activeRecipe.id
                          );
                          const nextRecipe =
                            combinedContinuedRecipes[
                              (currentIdx + 1) % combinedContinuedRecipes.length
                            ];
                          handleStartNextRecipe(nextRecipe);
                        }}
                        className="min-h-[44px] px-5 py-2 rounded-xl bg-[#FF8A3D] text-[#1F2933] text-sm font-bold inline-flex items-center gap-1.5 hover:bg-[#ff9c5c] transition-colors cursor-pointer"
                      >
                        <span>
                          {isId ? 'Lanjut ke Resep Berikutnya' : 'Continue to Next Recipe'}
                        </span>
                        <ArrowRight className="w-4 h-4" aria-hidden="true" />
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
                        window.speechSynthesis.cancel();
                      }
                      setCookingModeActive(false);
                    }}
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-[#1F2933]/10 text-[#1F2933] text-xs font-bold hover:bg-[#1F2933]/20 transition-colors cursor-pointer"
                  >
                    {isId ? 'Tutup Mode Masak' : 'Close Cook Mode'}
                  </button>
                </div>
              </div>

              {/* Continued Next Recipes Strip inside Cook Mode */}
              <div className="space-y-3">
                <p className="text-xs font-semibold text-[#FFD166]">
                  {isId
                    ? 'Resep Lanjutan Berikutnya (Cocok dengan piring Anda & bebas alergi aktif)'
                    : 'Continued Next Recipes (Matched to your plate & safe from active allergies)'}
                </p>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {combinedContinuedRecipes.slice(0, 3).map((recipe) => {
                    const isCurrent = recipe.id === activeRecipe.id;
                    return (
                      <div
                        key={recipe.id}
                        className={`rounded-2xl p-4 border flex flex-col justify-between gap-3 ${
                          isCurrent
                            ? 'bg-white/15 border-[#FFD166]'
                            : 'bg-white/5 border-white/15'
                        }`}
                      >
                        <div>
                          <p className="text-xs text-[#7CE0A8] font-mono">
                            ~{recipe.prepMinutes} {isId ? 'mnt' : 'min'} · {recipe.steps.length}{' '}
                            {isId ? 'langkah' : 'steps'}
                          </p>
                          <p className="text-sm font-bold text-white mt-1">{recipe.title}</p>
                          <p className="text-xs text-white/75 mt-1">{recipe.whyItFits}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleStartNextRecipe(recipe)}
                          className="min-h-[40px] px-3 py-1.5 rounded-xl bg-white text-[#14281D] text-xs font-bold hover:bg-[#FFD166] transition-colors cursor-pointer"
                        >
                          {isCurrent
                            ? isId
                              ? 'Ulangi Resep'
                              : 'Restart Recipe'
                            : isId
                            ? 'Masak Berikutnya'
                            : 'Cook This Next'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* GEMINI AI OPEN-SOURCE COLLABORATION & NEXT RECIPES */}
          <div className="rounded-[24px] bg-[#FFF8F0] border border-[#1F2933]/15 p-5 sm:p-7 space-y-6">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="text-xs font-semibold text-[#2F8F5B] flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>
                    {isId
                      ? 'Kolaborator Sumber Terbuka Gemini AI · Berlandaskan Google Search'
                      : 'Gemini AI Open-Source Collaborator · Grounded via Google Search'}
                  </span>
                </p>
                <h3 className="font-display text-xl font-bold text-[#14281D]">
                  {isId
                    ? 'Jelajahi referensi alergen terbuka & buat resep sehat lanjutan'
                    : 'Explore open-source allergen references & generate continued next recipes'}
                </h3>
                <p className="text-xs sm:text-sm text-[#52606D]">
                  {isId
                    ? 'Aturan deterministik tetap menjaga piring Anda—Gemini berkolaborasi menelusuri referensi pangan web terbuka, catatan alergi kustom, serta ide menu berikutnya untuk verifikasi Human-in-the-Loop Anda.'
                    : 'Deterministic rules still guard your plate—Gemini collaborates to surface open web food references, custom allergy notes, and follow-up meal ideas for your Human-in-the-Loop review.'}
                </p>
              </div>
            </div>

            <form onSubmit={handleGeminiAssist} className="flex flex-col sm:flex-row gap-3">
              <label htmlFor="gemini-question-input" className="sr-only">
                {isId
                  ? 'Tanya Gemini tentang bahan, alergi, atau resep lanjutan'
                  : 'Ask Gemini about ingredients, allergies, or next recipes'}
              </label>
              <input
                id="gemini-question-input"
                type="text"
                value={geminiQuestion}
                onChange={(e) => setGeminiQuestion(e.target.value)}
                placeholder={
                  isId
                    ? 'Opsional: Tanya tentang suatu bahan, reaksi silang alergi kustom, atau ide menu berikutnya...'
                    : 'Optional: Ask about an ingredient, custom allergy cross-reactivity, or next meal ideas...'
                }
                className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl border border-[#1F2933]/20 bg-white text-sm text-[#1F2933] placeholder:text-[#52606D]"
              />
              <button
                type="submit"
                disabled={geminiLoading}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#14281D] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#1e3a2a] disabled:opacity-60 transition-colors cursor-pointer shrink-0"
              >
                {geminiLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    <span>{isId ? 'Mencari Sumber Terbuka...' : 'Searching Open Sources...'}</span>
                  </>
                ) : (
                  <>
                    <BookOpen className="w-4 h-4 text-[#FFD166]" aria-hidden="true" />
                    <span>
                      {isId ? 'Analisis Piring & Sumber Terbuka' : 'Analyze Plate & Open Sources'}
                    </span>
                  </>
                )}
              </button>
            </form>

            {geminiError && (
              <div
                role="alert"
                className="rounded-xl bg-[#FFF5F5] border border-[#C83E3B]/35 p-4 text-sm text-[#C83E3B] font-medium"
              >
                {geminiError}
              </div>
            )}

            {geminiData && (
              <div className="space-y-6 pt-2">
                <div className="bg-white rounded-2xl p-5 border border-[#1F2933]/10 space-y-3">
                  <p className="text-xs font-semibold text-[#FF8A3D]">
                    {isId
                      ? 'Ringkasan Sumber Terbuka Berbantuan AI (Tetap Cek Label Kemasan Fisik)'
                      : 'AI-Assisted Open-Source Summary (Verify Physical Label Before Cooking)'}
                  </p>
                  <p className="text-sm sm:text-base text-[#1F2933] leading-relaxed">
                    {geminiData.summary}
                  </p>

                  {geminiData.ingredientNotes.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                      {geminiData.ingredientNotes.map((note, idx) => (
                        <div
                          key={`${note.ingredient}-${idx}`}
                          className="rounded-xl bg-[#FFF8F0] border border-[#1F2933]/10 p-3.5"
                        >
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <span className="text-sm font-bold text-[#14281D]">
                              {note.ingredient}
                            </span>
                            <span className="text-xs font-mono font-semibold text-[#2F8F5B]">
                              {note.riskLevel.replace('_', ' ')}
                            </span>
                          </div>
                          <p className="text-xs text-[#52606D] leading-relaxed">{note.note}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Grounding Open Sources */}
                {geminiData.sources.length > 0 && (
                  <div className="space-y-2.5">
                    <p className="text-xs font-semibold text-[#14281D]">
                      {isId
                        ? 'Sumber Web Terbuka (Grounding Google Search)'
                        : 'Open Web Sources (Google Search Grounding)'}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {geminiData.sources.map((src) => (
                        <a
                          key={src.url}
                          href={src.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-[38px] px-3.5 py-2 rounded-xl bg-white border border-[#1F2933]/15 text-xs font-medium text-[#1F2933] hover:border-[#2F8F5B] hover:text-[#2F8F5B] inline-flex items-center gap-1.5 transition-colors"
                        >
                          <span className="truncate max-w-[240px]">{src.title}</span>
                          <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        </a>
                      ))}
                    </div>
                  </div>
                )}

                {/* Continued Next Recipes from Gemini */}
                {geminiData.nextRecipes.length > 0 && (
                  <div className="space-y-3">
                    <p className="text-xs font-semibold text-[#14281D]">
                      {isId
                        ? 'Resep Lanjutan yang Cocok dengan Piring Anda'
                        : 'Continued Next Recipes Matched to Your Plate'}
                    </p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {geminiData.nextRecipes.map((rec, idx) => (
                        <article
                          key={`${rec.title}-${idx}`}
                          className="bg-white rounded-2xl p-5 border border-[#1F2933]/10 flex flex-col justify-between gap-4"
                        >
                          <div className="space-y-2">
                            <p className="text-xs font-mono text-[#2F8F5B] font-semibold">
                              ~{rec.prepMinutes} {isId ? 'mnt' : 'min'} ·{' '}
                              {isId ? 'Saran ramah alergi' : 'Allergy-aware suggestion'}
                            </p>
                            <h4 className="font-display text-lg font-bold text-[#14281D]">
                              {rec.title}
                            </h4>
                            <p className="text-xs sm:text-sm text-[#52606D]">{rec.whyItFits}</p>
                            {rec.safeSwaps && (
                              <p className="text-xs font-medium text-[#B84A00]">
                                {isId ? 'Pengganti aman:' : 'Safe swap:'} {rec.safeSwaps}
                              </p>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              handleStartNextRecipe({
                                id: `gemini-recipe-${idx}`,
                                title: rec.title,
                                prepMinutes: rec.prepMinutes || 20,
                                whyItFits: rec.whyItFits,
                                safeSwaps: rec.safeSwaps,
                                steps: rec.steps,
                              })
                            }
                            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#2F8F5B] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#257449] transition-colors cursor-pointer"
                          >
                            <Flame className="w-4 h-4" aria-hidden="true" />
                            <span>
                              {isId ? 'Mulai Mode Masak 6-Langkah' : 'Start 6-Step Cook Mode'}
                            </span>
                          </button>
                        </article>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* MATCHING YOUTUBE RECIPE VIDEOS (PLAYABLE ON WEBSITE) */}
          <div
            ref={youtubeSectionRef}
            className="rounded-[24px] bg-[#FFF8F0] border border-[#1F2933]/15 p-5 sm:p-7 space-y-5"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-xs font-semibold text-[#FF8A3D] flex items-center gap-1.5">
                  <Video className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>
                    {isId
                      ? 'Kolaborasi Resep YouTube · Dicocokkan dengan Bahan Piring'
                      : 'YouTube Recipe Collaboration · Matched to Listed Ingredients'}
                  </span>
                </p>
                <h3 className="font-display text-xl font-bold text-[#14281D] mt-0.5">
                  {isId
                    ? 'Tonton video resep yang cocok langsung di dalam MBG'
                    : 'Watch matching cooking videos right inside MBG'}
                </h3>
                {youtubeQuery && (
                  <p className="text-xs text-[#52606D] mt-1">
                    {isId ? 'Kueri pencarian:' : 'Matched search:'}{' '}
                    <span className="font-mono text-[#1F2933]">{youtubeQuery}</span>
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={() => void fetchYouTubeMatches()}
                disabled={youtubeLoading}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-white border border-[#1F2933]/15 text-xs sm:text-sm font-semibold text-[#1F2933] inline-flex items-center gap-2 hover:bg-[#F5EDE1] disabled:opacity-50 transition-colors cursor-pointer shrink-0"
              >
                <RefreshCw
                  className={`w-4 h-4 ${youtubeLoading ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span>
                  {isId ? 'Cocokkan Bahan Sekarang' : 'Match Current Ingredients'}
                </span>
              </button>
            </div>

            {youtubeError && (
              <div
                role="alert"
                className="rounded-xl bg-[#FFF5F5] border border-[#C83E3B]/35 p-4 text-sm text-[#C83E3B] flex flex-wrap items-center justify-between gap-3"
              >
                <span>{youtubeError}</span>
                <a
                  href={`https://www.youtube.com/results?search_query=${encodeURIComponent(
                    activePlateIngredientNames.slice(0, 3).join(' ') ||
                      (isId ? 'resep masakan sehat rumahan' : 'healthy Indonesian recipe')
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-bold underline inline-flex items-center gap-1"
                >
                  <span>{isId ? 'Cari di YouTube' : 'Search on YouTube'}</span>
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              </div>
            )}

            {youtubeVideos.length > 0 && selectedVideo ? (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Embedded YouTube Player */}
                <div className="lg:col-span-7 space-y-3">
                  <div className="aspect-video w-full rounded-2xl overflow-hidden bg-[#14281D] border border-[#1F2933]/15">
                    <iframe
                      key={selectedVideo.videoId}
                      src={`https://www.youtube.com/embed/${selectedVideo.videoId}?rel=0`}
                      title={selectedVideo.title}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      className="w-full h-full border-0"
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm sm:text-base font-bold text-[#14281D] truncate">
                        {selectedVideo.title}
                      </p>
                      <p className="text-xs text-[#52606D]">{selectedVideo.channel}</p>
                    </div>
                    <a
                      href={selectedVideo.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-white border border-[#1F2933]/15 text-xs font-semibold text-[#1F2933] inline-flex items-center gap-1.5 hover:border-[#2F8F5B] transition-colors shrink-0"
                    >
                      <span>{isId ? 'Buka di YouTube' : 'Open on YouTube'}</span>
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                  </div>
                </div>

                {/* Playlist of Matching Recipes */}
                <div className="lg:col-span-5 space-y-2.5">
                  <p className="text-xs font-semibold text-[#52606D]">
                    {isId
                      ? 'Pilih video yang cocok untuk diputar di situs:'
                      : 'Select a matching video to play on-site:'}
                  </p>
                  {youtubeVideos.map((video) => {
                    const isSelected = video.videoId === selectedVideo.videoId;
                    return (
                      <button
                        key={video.videoId}
                        type="button"
                        onClick={() => setSelectedVideoId(video.videoId)}
                        className={`w-full text-left p-2.5 rounded-2xl border flex items-center gap-3 transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-[#14281D] text-white border-[#14281D]'
                            : 'bg-white text-[#1F2933] border-[#1F2933]/10 hover:bg-[#F5EDE1]'
                        }`}
                      >
                        <div className="relative w-24 aspect-video rounded-xl overflow-hidden bg-[#1F2933] shrink-0">
                          <img
                            src={video.thumbnail}
                            alt={video.title}
                            loading="lazy"
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                          <span
                            aria-hidden="true"
                            className="absolute inset-0 bg-black/25 flex items-center justify-center"
                          >
                            <Play className="w-5 h-5 text-white fill-white" />
                          </span>
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs sm:text-sm font-bold line-clamp-2 leading-snug">
                            {video.title}
                          </p>
                          <p
                            className={`text-xs mt-1 truncate ${
                              isSelected ? 'text-[#FFD166]' : 'text-[#52606D]'
                            }`}
                          >
                            {video.channel}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              !youtubeLoading &&
              !youtubeError && (
                <p className="text-sm text-[#52606D]">
                  {isId
                    ? 'Klik "Cocokkan Bahan Sekarang" untuk memuat video resep YouTube sesuai isi piring Anda.'
                    : 'Click “Match Current Ingredients” to load YouTube recipe videos matching your current plate.'}
                </p>
              )
            )}
          </div>

          {/* MULTI-TURN GEMINI CHATBOT & REAL-TIME LIVE VOICE CONVERSATION */}
          <GeminiCollaborator
            ingredients={activePlateIngredientNames}
            allergies={activeAllergyNames}
            warnings={activeWarnings}
          />
        </div>
      </div>
    </section>
  );
}
