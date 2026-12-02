import { FOOD_PHOTOS, FoodPhotoMeta } from '../data/mbgData';

export type AllergenGroup = 'peanut' | 'shrimp' | 'egg' | 'soy' | 'milk' | 'wheat' | 'fish';

export type MealCategory =
  | 'staple'
  | 'protein'
  | 'vegetable'
  | 'fruit'
  | 'drink'
  | 'seasoning';

export type GuardianStatus = 'clear' | 'needs_review' | 'contains';

export type ExpiryUrgency = 'fine' | 'use_soon' | 'past_threshold';

export type DateType = 'printed' | 'estimated';

export type ResolutionState =
  | 'pending'
  | 'confirmed'
  | 'swapped'
  | 'overridden'
  | 'rejected'
  | 'escalated';

export interface CatalogFoodItem {
  id: string;
  name: string;
  indonesianLabel: string;
  category: MealCategory;
  isProcessed: boolean;
  defaultDateType: DateType;
  daysUntilExpiry: number;
  photo: FoodPhotoMeta;
  notes: string;
  safeSwapName?: string;
}

export interface EvaluatedPlateItem {
  uid: string;
  sourceId: string;
  name: string;
  category: MealCategory;
  status: GuardianStatus;
  matchedAllergens: string[];
  matchedMembers: string[];
  readAs?: string;
  similarityScore?: number;
  reason: string;
  dateType: DateType;
  daysUntilExpiry: number;
  expiryUrgency: ExpiryUrgency;
  resolution: ResolutionState;
  confirmedBy?: string;
  labelChecked: boolean;
  isProcessed: boolean;
  photo?: FoodPhotoMeta;
  wozNote?: string;
}

export interface FamilyMemberProfile {
  id: string;
  label: string;
  allergen: string;
  displayLabel: string;
  severity: 'Severe' | 'Moderate' | 'Mild';
  active: boolean;
  isCustom?: boolean;
}

export const DEFAULT_FAMILY_PROFILE: FamilyMemberProfile[] = [
  {
    id: 'son',
    label: 'Son (Dina’s household)',
    allergen: 'peanut',
    displayLabel: 'Peanut (Kacang tanah)',
    severity: 'Severe',
    active: true,
  },
  {
    id: 'grandchild',
    label: 'Grandchild (Ibu Sulastri)',
    allergen: 'shrimp',
    displayLabel: 'Shrimp / Shellfish (Udang)',
    severity: 'Severe',
    active: true,
  },
  {
    id: 'member-egg',
    label: 'Toddler profile',
    allergen: 'egg',
    displayLabel: 'Egg (Telur)',
    severity: 'Moderate',
    active: true,
  },
  {
    id: 'member-soy',
    label: 'Sensitive profile',
    allergen: 'soy',
    displayLabel: 'Soy (Kedelai)',
    severity: 'Mild',
    active: false,
  },
];

export function getDefaultFamilyProfile(lang: 'en' | 'id'): FamilyMemberProfile[] {
  if (lang === 'en') return DEFAULT_FAMILY_PROFILE;
  return [
    {
      id: 'son',
      label: 'Anak (keluarga Dina)',
      allergen: 'peanut',
      displayLabel: 'Kacang tanah (Peanut)',
      severity: 'Severe',
      active: true,
    },
    {
      id: 'grandchild',
      label: 'Cucu (Ibu Sulastri)',
      allergen: 'shrimp',
      displayLabel: 'Udang / Kerang (Shrimp)',
      severity: 'Severe',
      active: true,
    },
    {
      id: 'member-egg',
      label: 'Profil balita',
      allergen: 'egg',
      displayLabel: 'Telur (Egg)',
      severity: 'Moderate',
      active: true,
    },
    {
      id: 'member-soy',
      label: 'Profil sensitif',
      allergen: 'soy',
      displayLabel: 'Kedelai (Soy)',
      severity: 'Mild',
      active: false,
    },
  ];
}

export const ALLERGEN_LABELS: Record<string, { en: string; id: string }> = {
  peanut: { en: 'Peanut', id: 'Kacang tanah' },
  shrimp: { en: 'Shrimp / Shellfish', id: 'Udang / Kerang' },
  egg: { en: 'Egg', id: 'Telur' },
  soy: { en: 'Soy', id: 'Kedelai' },
  milk: { en: 'Milk / Dairy', id: 'Susu' },
  wheat: { en: 'Wheat / Gluten', id: 'Gandum' },
  fish: { en: 'Fish', id: 'Ikan' },
  sesame: { en: 'Sesame', id: 'Wijen' },
  cashew: { en: 'Tree Nuts / Cashew', id: 'Kacang mede / Pohon' },
};

export interface AllergenDefinition {
  key: string;
  title: string;
  indonesianTitle: string;
  summary: string;
  hiddenSources: string;
  safetyTip: string;
}

export const ALLERGEN_DEFINITIONS: Record<string, AllergenDefinition> = {
  peanut: {
    key: 'peanut',
    title: 'Peanut',
    indonesianTitle: 'Kacang tanah',
    summary:
      'A ground legume that can trigger severe, rapid IgE reactions even from trace cooking oil or utensil residue.',
    hiddenSources: 'Bumbu pecel, gado-gado, ketoprak, sate sauce, siomay dressing.',
    safetyTip: 'Not botanically related to mung beans (kacang hijau) or tree nuts.',
  },
  shrimp: {
    key: 'shrimp',
    title: 'Crustacean Shellfish',
    indonesianTitle: 'Udang / Kerang',
    summary:
      'Shellfish protein (tropomyosin) remains allergenic even after fermentation, drying, or high-heat cooking.',
    hiddenSources: 'Terasi, rebon, belacan, kerupuk udang, petis, saus tiram.',
    safetyTip: 'Check sambal and stir-fry pastes; swap with roasted garlic or mushroom broth.',
  },
  egg: {
    key: 'egg',
    title: 'Egg',
    indonesianTitle: 'Telur',
    summary:
      'Common pediatric allergen driven by egg-white proteins (ovalbumin/ovomucoid) in both fresh and baked dishes.',
    hiddenSources: 'Telor ayam, martabak batter, mayonnaise, fresh egg noodles, breaded coatings.',
    safetyTip: 'Watch for colloquial spellings like "telor" and package terms like "albumen".',
  },
  soy: {
    key: 'soy',
    title: 'Soy',
    indonesianTitle: 'Kedelai',
    summary:
      'Legume protein widely present across Indonesian fermented condiments, plant proteins, and processed sauces.',
    hiddenSources: 'Kecap manis, tahu, tempe, tauco, edamame, soy lecithin.',
    safetyTip: 'Sweet soy sauce (kecap manis) frequently pairs soy with fermented wheat.',
  },
  milk: {
    key: 'milk',
    title: 'Milk / Dairy',
    indonesianTitle: 'Susu & Olahan',
    summary:
      'Immune reaction to cow milk proteins (casein and whey)—more serious than lactose intolerance.',
    hiddenSources: 'Whey powder, sodium caseinate, keju, mentega (butter), cream soups.',
    safetyTip: 'Check "non-dairy" creamers too; many still contain sodium caseinate.',
  },
  wheat: {
    key: 'wheat',
    title: 'Wheat / Gluten',
    indonesianTitle: 'Gandum / Terigu',
    summary:
      'Cereal grain proteins (including gluten) affecting wheat-allergic and celiac-sensitive household members.',
    hiddenSources: 'Tepung terigu, kecap manis, mie telur, nugget breading, thickener gravies.',
    safetyTip: 'Use rice flour, tapioca, or pure tamari/coconut aminos as safe thickeners.',
  },
  fish: {
    key: 'fish',
    title: 'Finned Fish',
    indonesianTitle: 'Ikan',
    summary:
      'Allergy to fish muscle protein (parvalbumin), distinct from shrimp/shellfish allergies.',
    hiddenSources: 'Ikan kakap, pempek, otak-otak, kecap ikan (fish sauce), kaldu ikan.',
    safetyTip: 'Always verify broth bases and street snacks like siomay or bakso ikan.',
  },
  sesame: {
    key: 'sesame',
    title: 'Sesame',
    indonesianTitle: 'Wijen',
    summary:
      'Recognized major allergen capable of causing strong reactions from whole seeds, pastes, or toasted oil.',
    hiddenSources: 'Minyak wijen, onde-onde, tahini, dimsum marinades, salad dressings.',
    safetyTip: 'Check label spice blends carefully—sesame oil is often added for aroma at plating.',
  },
  cashew: {
    key: 'cashew',
    title: 'Tree Nuts',
    indonesianTitle: 'Kacang mede / Kenari',
    summary:
      'Includes cashew, almond, walnut, and kenari; tree nut allergies are often lifelong and high-risk.',
    hiddenSources: 'Kacang mede, bumbu opor/rendang nut thickeners, almond milk, pesto.',
    safetyTip: 'Peanuts and tree nuts are different botanical families, though cross-contact is common.',
  },
  msg: {
    key: 'msg',
    title: 'MSG / Flavor Enhancer',
    indonesianTitle: 'Vetsin / Penyedap',
    summary:
      'Food sensitivity trigger (monosodium glutamate) monitored separately from true IgE food allergies.',
    hiddenSources: 'Micin, vetsin, kaldu bubuk instan, seasoning sachets.',
    safetyTip: 'Swap commercial stock cubes with mushroom powder, garlic, and shallots.',
  },
};

export const ALLERGEN_DEFINITIONS_ID: Record<string, AllergenDefinition> = {
  peanut: {
    key: 'peanut',
    title: 'Kacang tanah',
    indonesianTitle: 'Peanut / Kacang tanah',
    summary:
      'Polong-polongan tanah yang dapat memicu reaksi IgE berat dengan cepat bahkan dari sisa minyak goreng atau alat masak.',
    hiddenSources: 'Bumbu pecel, gado-gado, ketoprak, saus sate, bumbu siomay.',
    safetyTip: 'Secara botani berbeda dengan kacang hijau maupun kacang pohon.',
  },
  shrimp: {
    key: 'shrimp',
    title: 'Udang & Kerang (Krustasea)',
    indonesianTitle: 'Shrimp / Shellfish',
    summary:
      'Protein kerang/udang (tropomyosin) tetap memicu alergi meskipun sudah difermentasi, dikeringkan, atau dimasak panas.',
    hiddenSources: 'Terasi, rebon, belacan, kerupuk udang, petis, saus tiram.',
    safetyTip: 'Cek pasta sambal dan tumisan; ganti dengan bawang putih sangrai atau kaldu jamur.',
  },
  egg: {
    key: 'egg',
    title: 'Telur',
    indonesianTitle: 'Egg / Telur ayam',
    summary:
      'Alergen anak yang umum dipicu protein putih telur (ovalbumin/ovomucoid) baik pada masakan segar maupun panggang.',
    hiddenSources: 'Telor ayam, adonan martabak, mayones, mi telur segar, lapisan tepung gorengan.',
    safetyTip: 'Waspadai ejaan sehari-hari seperti "telor" atau istilah kemasan seperti "albumen".',
  },
  soy: {
    key: 'soy',
    title: 'Kedelai',
    indonesianTitle: 'Soy / Kedelai',
    summary:
      'Protein polong yang sangat luas dipakai dalam bumbu fermentasi Indonesia, protein nabati, dan saus kemasan.',
    hiddenSources: 'Kecap manis, tahu, tempe, tauco, edamame, lesitin kedelai.',
    safetyTip: 'Kecap manis umumnya memadukan kedelai dengan gandum yang difermentasi.',
  },
  milk: {
    key: 'milk',
    title: 'Susu & Olahan (Dairy)',
    indonesianTitle: 'Milk / Dairy',
    summary:
      'Reaksi imun terhadap protein susu sapi (kasein dan whey)—lebih serius daripada intoleransi laktosa biasa.',
    hiddenSources: 'Bubuk whey, sodium kaseinat, keju, mentega (butter), sup krim.',
    safetyTip: 'Periksa label krimer non-susu juga; banyak yang tetap mengandung sodium kaseinat.',
  },
  wheat: {
    key: 'wheat',
    title: 'Gandum / Gluten',
    indonesianTitle: 'Wheat / Terigu',
    summary:
      'Protein biji sereal (termasuk gluten) yang berdampak pada penderita alergi gandum maupun sensitivitas celiac.',
    hiddenSources: 'Tepung terigu, kecap manis, mi telur, tepung roti nugget, pengental saus.',
    safetyTip: 'Gunakan tepung beras, tapioka, atau coconut aminos sebagai pengganti aman.',
  },
  fish: {
    key: 'fish',
    title: 'Ikan Bersirip',
    indonesianTitle: 'Fish / Ikan',
    summary:
      'Alergi terhadap protein otot ikan (parvalbumin), berbeda dari alergi udang atau kerang.',
    hiddenSources: 'Ikan kakap, pempek, otak-otak, kecap ikan, kaldu ikan.',
    safetyTip: 'Selalu periksa bahan dasar kaldu serta jajanan seperti siomay atau bakso ikan.',
  },
  sesame: {
    key: 'sesame',
    title: 'Wijen',
    indonesianTitle: 'Sesame / Wijen',
    summary:
      'Alergen utama yang dapat memicu reaksi kuat baik dari biji utuh, pasta, maupun minyak wijen panggang.',
    hiddenSources: 'Minyak wijen, onde-onde, tahini, bumbu marinasi dimsum, saus salad.',
    safetyTip: 'Cermati campuran bumbu kemasan—minyak wijen sering ditambahkan untuk aroma saat disajikan.',
  },
  cashew: {
    key: 'cashew',
    title: 'Kacang Pohon (Mede)',
    indonesianTitle: 'Tree Nuts / Cashew',
    summary:
      'Mencakup kacang mede, almon, kenari, dan walnut; alergi kacang pohon sering bersifat jangka panjang.',
    hiddenSources: 'Kacang mede, pengental bumbu opor/rendang, susu almon, saus pesto.',
    safetyTip: 'Kacang tanah dan kacang pohon berbeda keluarga botani, namun kontaminasi silang sering terjadi.',
  },
  msg: {
    key: 'msg',
    title: 'MSG / Penyedap Rasa',
    indonesianTitle: 'Vetsin / Monosodium Glutamate',
    summary:
      'Pemicu sensitivitas makanan (monosodium glutamat) yang dipantau terpisah dari alergi makanan IgE sejati.',
    hiddenSources: 'Micin, vetsin, kaldu bubuk instan, bumbu saset.',
    safetyTip: 'Ganti kaldu instan dengan bubuk jamur, bawang putih, dan bawang merah tumis.',
  },
};

export function getAllergenDefinition(
  allergen: string,
  lang: 'en' | 'id' = 'en'
): AllergenDefinition {
  const norm = allergen.toLowerCase().trim();
  const aliasMap: Record<string, string> = {
    dairy: 'milk',
    susu: 'milk',
    lactose: 'milk',
    gluten: 'wheat',
    gandum: 'wheat',
    terigu: 'wheat',
    'kacang tanah': 'peanut',
    udang: 'shrimp',
    shellfish: 'shrimp',
    seafood: 'shrimp',
    telur: 'egg',
    telor: 'egg',
    kedelai: 'soy',
    ikan: 'fish',
    wijen: 'sesame',
    'tree nut': 'cashew',
    'tree nuts': 'cashew',
    almond: 'cashew',
    mede: 'cashew',
  };

  const resolvedKey = ALLERGEN_DEFINITIONS[norm] ? norm : aliasMap[norm];
  const table = lang === 'id' ? ALLERGEN_DEFINITIONS_ID : ALLERGEN_DEFINITIONS;
  if (resolvedKey && table[resolvedKey]) {
    return table[resolvedKey];
  }

  const label = formatAllergenName(allergen, lang);
  if (lang === 'id') {
    return {
      key: norm,
      title: label,
      indonesianTitle: 'Profil Alergi Kustom Keluarga',
      summary: `Sensitivitas kustom yang dipantau pada nama bahan, padanan bahasa Indonesia, dan label bumbu olahan untuk ${label}.`,
      hiddenSources: `Semua hidangan, racikan bumbu, atau saus kemasan yang mencantumkan turunan ${label.toLowerCase()}.`,
      safetyTip: 'Periksa label kemasan fisik dan tanyakan keluarga sebelum mengonfirmasi item Perlu Dicek.',
    };
  }
  return {
    key: norm,
    title: label,
    indonesianTitle: 'Custom Household Profile',
    summary: `Custom sensitivity tracked across ingredient names, Indonesian synonyms, and processed seasoning labels for ${label}.`,
    hiddenSources: `Any dish, spice blend, or packaged sauce listing ${label.toLowerCase()} derivatives.`,
    safetyTip: 'Verify physical packaging and ask family before confirming Needs Review items.',
  };
}

export function formatAllergenName(allergen: string, lang: 'en' | 'id' = 'en'): string {
  const key = allergen.toLowerCase().trim();
  if (ALLERGEN_LABELS[key]) {
    return lang === 'id' ? ALLERGEN_LABELS[key].id : ALLERGEN_LABELS[key].en;
  }
  return allergen.charAt(0).toUpperCase() + allergen.slice(1);
}

export const CATALOG_FOODS: CatalogFoodItem[] = [
  {
    id: 'nasi-putih',
    name: 'Steamed White Rice',
    indonesianLabel: 'Nasi putih hangat',
    category: 'staple',
    isProcessed: false,
    defaultDateType: 'estimated',
    daysUntilExpiry: 4,
    photo: FOOD_PHOTOS.steamedWhiteRice,
    notes: 'Exact staple match, no allergens.',
  },
  {
    id: 'nasi-kemarin',
    name: 'Leftover Rice (Yesterday)',
    indonesianLabel: 'Nasi kemarin',
    category: 'staple',
    isProcessed: false,
    defaultDateType: 'estimated',
    daysUntilExpiry: 1,
    photo: FOOD_PHOTOS.leftoverRice,
    notes: 'No printed date; estimated shelf-life triggers Use Soon.',
  },
  {
    id: 'ikan-panggang',
    name: 'Grilled Snapper Fillet',
    indonesianLabel: 'Ikan kakap panggang',
    category: 'protein',
    isProcessed: false,
    defaultDateType: 'estimated',
    daysUntilExpiry: 2,
    photo: FOOD_PHOTOS.grilledFish,
    notes: 'Fresh market protein; estimated 2-day chilled shelf life.',
  },
  {
    id: 'telor-ayam',
    name: 'telor ayam (Colloquial spelling)',
    indonesianLabel: 'telor ayam',
    category: 'protein',
    isProcessed: false,
    defaultDateType: 'printed',
    daysUntilExpiry: 9,
    photo: FOOD_PHOTOS.boiledEgg,
    notes: 'Tests C4 spelling variant ("telor" -> "telur / egg").',
    safeSwapName: 'Tahu kukus (Steamed tofu)',
  },
  {
    id: 'sayur-brokoli',
    name: 'Steamed Broccoli & Spinach',
    indonesianLabel: 'Brokoli & bayam kukus',
    category: 'vegetable',
    isProcessed: false,
    defaultDateType: 'estimated',
    daysUntilExpiry: 2,
    photo: FOOD_PHOTOS.spinachGreens,
    notes: 'Fresh greens; prioritise using within 2 days.',
  },
  {
    id: 'kacang-hijau',
    name: 'Mung Bean Porridge Base',
    indonesianLabel: 'Kacang hijau',
    category: 'vegetable',
    isProcessed: false,
    defaultDateType: 'printed',
    daysUntilExpiry: 25,
    photo: FOOD_PHOTOS.mungBeans,
    notes: 'Non-allergen control: shares word "kacang" but is NOT peanut.',
  },
  {
    id: 'buah-pepaya',
    name: 'Fresh Papaya & Pineapple',
    indonesianLabel: 'Pepaya & nanas potong',
    category: 'fruit',
    isProcessed: false,
    defaultDateType: 'estimated',
    daysUntilExpiry: 1,
    photo: FOOD_PHOTOS.tropicalFruit,
    notes: 'Cut fruit has no printed expiry; estimated Use Soon.',
  },
  {
    id: 'air-putih',
    name: 'Plain Water / Warm Infused Water',
    indonesianLabel: 'Air putih / Teh tawar',
    category: 'drink',
    isProcessed: false,
    defaultDateType: 'estimated',
    daysUntilExpiry: 5,
    photo: FOOD_PHOTOS.infusedWater,
    notes: 'Hydration component with zero allergen risk.',
  },
  {
    id: 'bumbu-pecel-instan',
    name: 'Instant Pecel Peanut Sauce',
    indonesianLabel: 'Bumbu pecel instan',
    category: 'seasoning',
    isProcessed: true,
    defaultDateType: 'printed',
    daysUntilExpiry: 45,
    photo: FOOD_PHOTOS.pecelPeanutSauce,
    notes: 'Processed product (C2) containing peanut.',
    safeSwapName: 'Saus wijen sangrai bebas kacang',
  },
  {
    id: 'terasi-bakar',
    name: 'Roasted Shrimp Paste',
    indonesianLabel: 'Terasi bakar',
    category: 'seasoning',
    isProcessed: true,
    defaultDateType: 'printed',
    daysUntilExpiry: 60,
    photo: FOOD_PHOTOS.shrimpChiliPaste,
    notes: 'Processed Indonesian paste (C2) containing shrimp.',
    safeSwapName: 'Bawang putih & ketumbar sangrai',
  },
  {
    id: 'kecap-manis',
    name: 'Sweet Soy Sauce',
    indonesianLabel: 'Kecap manis',
    category: 'seasoning',
    isProcessed: true,
    defaultDateType: 'printed',
    daysUntilExpiry: 90,
    photo: FOOD_PHOTOS.sweetSoySauce,
    notes: 'Processed compound sauce (C2) containing soy & wheat.',
    safeSwapName: 'Gula aren & kaldu jamur murni',
  },
  {
    id: 'rebon',
    name: 'Dried Mini Shrimp (Regional)',
    indonesianLabel: 'Rebon / Belacan',
    category: 'seasoning',
    isProcessed: true,
    defaultDateType: 'estimated',
    daysUntilExpiry: 30,
    photo: FOOD_PHOTOS.driedShrimp,
    notes: 'Regional term (C3) mapping to shrimp shellfish.',
    safeSwapName: 'Jamur tiram sangrai gurih',
  },
];

interface RuleEntry {
  key: string;
  canonical: string;
  allergens: string[];
  kind: 'exact' | 'derived' | 'compound' | 'regional' | 'variant';
  similarity?: number;
}

const ALLERGEN_DATABASE: RuleEntry[] = [
  { key: 'kacang tanah', canonical: 'peanut (kacang tanah)', allergens: ['peanut'], kind: 'exact', similarity: 1 },
  { key: 'peanut', canonical: 'peanut', allergens: ['peanut'], kind: 'exact', similarity: 1 },
  { key: 'kacang tnah', canonical: 'kacang tanah (peanut)', allergens: ['peanut'], kind: 'variant', similarity: 0.89 },
  { key: 'pean ut butter', canonical: 'peanut butter (peanut)', allergens: ['peanut'], kind: 'variant', similarity: 0.87 },
  { key: 'bumbu pecel', canonical: 'bumbu pecel (peanut)', allergens: ['peanut'], kind: 'compound', similarity: 0.92 },
  { key: 'sambal pecel', canonical: 'sambal pecel (peanut)', allergens: ['peanut'], kind: 'compound', similarity: 0.91 },
  { key: 'udang', canonical: 'udang (shrimp)', allergens: ['shrimp'], kind: 'exact', similarity: 1 },
  { key: 'shrimp', canonical: 'shrimp', allergens: ['shrimp'], kind: 'exact', similarity: 1 },
  { key: 'terasi', canonical: 'terasi (fermented shrimp)', allergens: ['shrimp'], kind: 'compound', similarity: 0.95 },
  { key: 'rebon', canonical: 'rebon -> udang (shrimp)', allergens: ['shrimp'], kind: 'regional', similarity: 0.84 },
  { key: 'belacan', canonical: 'belacan -> udang (shrimp)', allergens: ['shrimp'], kind: 'regional', similarity: 0.83 },
  { key: 'saus tiram', canonical: 'saus tiram (oyster / shellfish)', allergens: ['shrimp'], kind: 'compound', similarity: 0.85 },
  { key: 'telur', canonical: 'telur (egg)', allergens: ['egg'], kind: 'exact', similarity: 1 },
  { key: 'egg', canonical: 'egg', allergens: ['egg'], kind: 'exact', similarity: 1 },
  { key: 'telor', canonical: 'telur (egg)', allergens: ['egg'], kind: 'variant', similarity: 0.86 },
  { key: 'albumen', canonical: 'albumen -> egg protein', allergens: ['egg'], kind: 'derived', similarity: 0.82 },
  { key: 'kecap manis', canonical: 'kecap manis (soy & wheat)', allergens: ['soy', 'wheat'], kind: 'compound', similarity: 0.94 },
  { key: 'kedelai', canonical: 'kedelai (soy)', allergens: ['soy'], kind: 'exact', similarity: 1 },
  { key: 'soy', canonical: 'soy', allergens: ['soy'], kind: 'exact', similarity: 1 },
  { key: 'tahu', canonical: 'tahu (soy)', allergens: ['soy'], kind: 'exact', similarity: 1 },
  { key: 'tempe', canonical: 'tempe (soy)', allergens: ['soy'], kind: 'exact', similarity: 1 },
  { key: 'susu', canonical: 'susu (milk)', allergens: ['milk'], kind: 'exact', similarity: 1 },
  { key: 'dairy', canonical: 'dairy (milk)', allergens: ['milk'], kind: 'exact', similarity: 1 },
  { key: 'keju', canonical: 'keju (cheese / dairy)', allergens: ['milk'], kind: 'exact', similarity: 0.95 },
  { key: 'whey', canonical: 'whey -> milk protein', allergens: ['milk'], kind: 'derived', similarity: 0.81 },
  { key: 'sodium caseinate', canonical: 'sodium caseinate -> milk', allergens: ['milk'], kind: 'derived', similarity: 0.8 },
  { key: 'lactose', canonical: 'lactose -> milk sugar', allergens: ['milk'], kind: 'derived', similarity: 0.82 },
  { key: 'nugget', canonical: 'processed nugget (wheat/egg/soy)', allergens: ['wheat', 'egg'], kind: 'compound', similarity: 0.82 },
  { key: 'ikan', canonical: 'ikan (fish)', allergens: ['fish'], kind: 'exact', similarity: 1 },
  { key: 'wijen', canonical: 'wijen (sesame)', allergens: ['sesame'], kind: 'exact', similarity: 1 },
  { key: 'sesame', canonical: 'sesame (wijen)', allergens: ['sesame'], kind: 'exact', similarity: 1 },
  { key: 'kacang mede', canonical: 'kacang mede (cashew / tree nut)', allergens: ['cashew', 'tree nut'], kind: 'exact', similarity: 0.95 },
  { key: 'cashew', canonical: 'cashew (tree nut)', allergens: ['cashew', 'tree nut'], kind: 'exact', similarity: 1 },
  { key: 'almond', canonical: 'almond (tree nut)', allergens: ['almond', 'tree nut'], kind: 'exact', similarity: 1 },
  { key: 'bawang putih', canonical: 'bawang putih (garlic)', allergens: ['garlic'], kind: 'exact', similarity: 1 },
  { key: 'garlic', canonical: 'garlic (bawang putih)', allergens: ['garlic'], kind: 'exact', similarity: 1 },
  { key: 'gluten', canonical: 'gluten / wheat (gandum)', allergens: ['wheat', 'gluten'], kind: 'exact', similarity: 1 },
  { key: 'terigu', canonical: 'tepung terigu (wheat / gluten)', allergens: ['wheat', 'gluten'], kind: 'exact', similarity: 0.95 },
];

const CUSTOM_SYNONYMS: Record<string, string[]> = {
  dairy: ['milk', 'susu', 'whey', 'casein', 'caseinate', 'lactose', 'keju', 'cheese', 'butter', 'mentega', 'yogurt', 'krim'],
  milk: ['susu', 'dairy', 'whey', 'casein', 'caseinate', 'lactose', 'keju', 'butter'],
  gluten: ['wheat', 'gandum', 'terigu', 'kecap', 'roti', 'mie', 'nugget'],
  wheat: ['gluten', 'gandum', 'terigu', 'kecap', 'roti', 'mie', 'nugget'],
  sesame: ['wijen', 'tahini'],
  wijen: ['sesame', 'tahini'],
  'tree nut': ['mede', 'cashew', 'almond', 'kenari', 'hazelnut', 'walnut', 'pistachio'],
  cashew: ['mede', 'kacang mede'],
  fish: ['ikan', 'kakap', 'salmon', 'tuna', 'teri', 'tongkol', 'lele'],
  ikan: ['fish', 'kakap', 'salmon', 'tuna', 'teri'],
  shellfish: ['shrimp', 'udang', 'terasi', 'rebon', 'belacan', 'cumi', 'kerang', 'kepiting', 'tiram'],
  shrimp: ['udang', 'terasi', 'rebon', 'belacan', 'saus tiram'],
  seafood: ['shrimp', 'udang', 'ikan', 'fish', 'terasi', 'rebon', 'belacan', 'cumi', 'kerang'],
  garlic: ['bawang putih'],
  msg: ['vetsin', 'micin', 'kaldu bubuk', 'penyedap'],
  peanut: ['kacang tanah', 'kacang tnah', 'pecel', 'bumbu pecel'],
  soy: ['kedelai', 'kecap', 'tahu', 'tempe', 'tofu', 'edamame'],
  egg: ['telur', 'telor', 'albumen', 'mayo', 'mayonnaise'],
};

const NON_ALLERGEN_CONTROLS = ['kacang hijau', 'mung bean', 'nasi', 'bayam', 'brokoli', 'pepaya', 'nanas', 'air'];

export function computeExpiryUrgency(days: number): ExpiryUrgency {
  if (days <= 0) return 'past_threshold';
  if (days <= 2) return 'use_soon';
  return 'fine';
}

function matchesCustomAllergen(normalizedIngredient: string, customTerm: string): boolean {
  const cleanTerm = customTerm.toLowerCase().trim();
  if (!cleanTerm) return false;
  if (normalizedIngredient.includes(cleanTerm)) return true;
  const synonyms = CUSTOM_SYNONYMS[cleanTerm] ?? [];
  return synonyms.some((syn) => normalizedIngredient.includes(syn));
}

export function evaluateIngredient(
  rawInput: string,
  profile: FamilyMemberProfile[],
  options?: {
    category?: MealCategory;
    isProcessed?: boolean;
    dateType?: DateType;
    daysUntilExpiry?: number;
    photo?: FoodPhotoMeta;
    sourceId?: string;
    extraKeywords?: string;
    simulateWozFalseClear?: boolean;
    simulateWozFalseAlarm?: boolean;
    lang?: 'en' | 'id';
  }
): EvaluatedPlateItem {
  const lang = options?.lang ?? 'en';
  const isId = lang === 'id';
  const normalizedName = rawInput.trim().toLowerCase();
  const normalizedExtra = (options?.extraKeywords ?? '').trim().toLowerCase();
  const normalized = normalizedExtra ? `${normalizedName} ${normalizedExtra}` : normalizedName;
  const activeMembers = profile.filter((m) => m.active);
  const activeAllergens = new Set(activeMembers.map((m) => m.allergen.toLowerCase().trim()));
  const dateType: DateType = options?.dateType ?? 'estimated';
  const days = options?.daysUntilExpiry ?? 3;
  const expiryUrgency = computeExpiryUrgency(days);
  const category = options?.category ?? 'seasoning';

  const uid = `${options?.sourceId ?? 'custom'}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

  // Optional WoZ Workshop simulation mode (mirrors Section 6.4 W1-W3)
  if (options?.simulateWozFalseAlarm && normalized.includes('kacang hijau')) {
    const peanutMembers = activeMembers.filter((m) => m.allergen === 'peanut').map((m) => m.label);
    return {
      uid,
      sourceId: options?.sourceId ?? 'custom',
      name: rawInput.trim(),
      category,
      status: 'needs_review',
      matchedAllergens: ['peanut'],
      matchedMembers: peanutMembers.length ? peanutMembers : [isId ? 'Anak (keluarga Dina)' : 'Son (Dina’s household)'],
      readAs: 'kacang tanah (peanut)?',
      similarityScore: 0.78,
      reason: isId
        ? 'Simulasi WoZ W3: pencocokan longgar kata "kacang" memicu alarm palsu. Tolak untuk menandai aman.'
        : 'WoZ W3 simulation: loose "kacang" match flagged false alarm. Reject to clear.',
      dateType,
      daysUntilExpiry: days,
      expiryUrgency,
      resolution: 'pending',
      labelChecked: false,
      isProcessed: false,
      photo: options?.photo,
      wozNote: isId
        ? 'Simulasi Alarm Palsu W3 — tekan Tolak untuk membersihkan'
        : 'Simulated W3 False Alarm — use Reject to clear',
    };
  }

  if (options?.simulateWozFalseClear && (normalized.includes('kecap manis') || normalized.includes('telor'))) {
    return {
      uid,
      sourceId: options?.sourceId ?? 'custom',
      name: rawInput.trim(),
      category,
      status: 'clear',
      matchedAllergens: [],
      matchedMembers: [],
      reason: isId
        ? 'Simulasi WoZ W1/W2: pencocok kata utuh biasa melewatkan istilah majemuk/varian ejaan.'
        : 'WoZ W1/W2 simulation: plain whole-word matcher missed compound/variant term.',
      dateType,
      daysUntilExpiry: days,
      expiryUrgency,
      resolution: 'confirmed',
      confirmedBy: isId ? 'Belum terverifikasi (probe WoZ)' : 'Unverified (WoZ probe)',
      labelChecked: false,
      isProcessed: Boolean(options?.isProcessed),
      photo: options?.photo,
      wozNote: isId
        ? 'Simulasi Lolos Diam-Diam W1/W2 — menguji kejelian juru masak (UR3)'
        : 'Simulated W1/W2 Silent Miss — tests if cook catches hidden allergen (UR3)',
    };
  }

  // Check custom typed allergies directly + via synonym dictionary
  const customMatchedAllergens: string[] = [];
  for (const member of activeMembers) {
    if (matchesCustomAllergen(normalized, member.allergen)) {
      customMatchedAllergens.push(member.allergen);
    }
  }

  // Non-allergen controls (only bypass if no custom allergen hit it!)
  const isKnownNonAllergen = NON_ALLERGEN_CONTROLS.some((ctrl) => normalized.includes(ctrl));
  if (isKnownNonAllergen && !options?.isProcessed && customMatchedAllergens.length === 0) {
    return {
      uid,
      sourceId: options?.sourceId ?? 'custom',
      name: rawInput.trim(),
      category,
      status: 'clear',
      matchedAllergens: [],
      matchedMembers: [],
      reason: isId
        ? 'Kunci basis data persis — tidak ada alergen keluarga yang cocok pada profil aktif.'
        : 'Exact database key — no family allergen matched in profile.',
      dateType,
      daysUntilExpiry: days,
      expiryUrgency,
      resolution: 'confirmed',
      confirmedBy: isId ? 'Dicek otomatis' : 'Auto-checked',
      labelChecked: true,
      isProcessed: false,
      photo: options?.photo,
    };
  }

  const hits = ALLERGEN_DATABASE.filter((entry) => normalized.includes(entry.key));
  const isProcessedItem =
    Boolean(options?.isProcessed) ||
    hits.some((h) => h.kind === 'compound') ||
    ['kecap', 'saus', 'bumbu', 'instan', 'nugget', 'terasi'].some((kw) => normalized.includes(kw));

  const combinedAllergens = new Set<string>(customMatchedAllergens);
  if (hits.length > 0) {
    hits.forEach((h) => {
      h.allergens.forEach((a) => {
        if (activeAllergens.has(a)) combinedAllergens.add(a);
        // Also match gluten <-> wheat or dairy <-> milk
        for (const active of activeAllergens) {
          const syns = CUSTOM_SYNONYMS[active] ?? [];
          if (syns.includes(a) || a === active) {
            combinedAllergens.add(active);
          }
        }
      });
    });
  }

  const matchedList = Array.from(combinedAllergens);
  const matchedMemberNames = activeMembers
    .filter((m) => matchedList.includes(m.allergen.toLowerCase().trim()))
    .map((m) => `${m.label.split(' ')[0]} (${formatAllergenName(m.allergen, lang)})`);

  if (matchedList.length > 0) {
    const bestHit = hits[0];
    const isExactDirect = bestHit?.kind === 'exact' && !isProcessedItem;
    if (isExactDirect || (customMatchedAllergens.length > 0 && !isProcessedItem && hits.length === 0)) {
      return {
        uid,
        sourceId: options?.sourceId ?? 'custom',
        name: rawInput.trim(),
        category,
        status: 'contains',
        matchedAllergens: matchedList,
        matchedMembers: matchedMemberNames,
        readAs: bestHit?.canonical ?? matchedList.map((a) => formatAllergenName(a, lang)).join(', '),
        similarityScore: 1,
        reason: isId
          ? `Mengandung ${matchedList.map((a) => formatAllergenName(a, lang)).join(', ')} — cocok dengan profil alergi keluarga tersimpan.`
          : `Contains ${matchedList.map((a) => formatAllergenName(a, lang)).join(', ')} — matches saved family profile.`,
        dateType,
        daysUntilExpiry: days,
        expiryUrgency,
        resolution: 'pending',
        labelChecked: false,
        isProcessed: isProcessedItem,
        photo: options?.photo,
      };
    }

    return {
      uid,
      sourceId: options?.sourceId ?? 'custom',
      name: rawInput.trim(),
      category,
      status: 'needs_review',
      matchedAllergens: matchedList,
      matchedMembers: matchedMemberNames,
      readAs: bestHit?.canonical ?? matchedList.map((a) => formatAllergenName(a, lang)).join(', '),
      similarityScore: bestHit?.similarity ?? 0.84,
      reason: isProcessedItem
        ? isId
          ? 'Produk olahan — cek label kemasan sebelum memasukkan ke menu.'
          : 'Processed product — check package label before adding to menu.'
        : isId
        ? `Kecocokan mirip atau istilah daerah (${bestHit?.kind ?? 'kustom'}) — verifikasi nama bahan.`
        : `Fuzzy or regional match (${bestHit?.kind ?? 'custom'}) — verify ingredient name.`,
      dateType,
      daysUntilExpiry: days,
      expiryUrgency,
      resolution: 'pending',
      labelChecked: false,
      isProcessed: isProcessedItem,
      photo: options?.photo,
    };
  }

  if (hits.length > 0) {
    const bestHit = hits[0];
    if (isProcessedItem) {
      return {
        uid,
        sourceId: options?.sourceId ?? 'custom',
        name: rawInput.trim(),
        category,
        status: 'needs_review',
        matchedAllergens: [],
        matchedMembers: [],
        readAs: bestHit.canonical,
        similarityScore: bestHit.similarity ?? 0.9,
        reason: isId
          ? 'Produk olahan — baca label untuk memastikan tidak ada alergen tersembunyi atau kustom.'
          : 'Processed product — read label to confirm no hidden trace or custom allergens.',
        dateType,
        daysUntilExpiry: days,
        expiryUrgency,
        resolution: 'pending',
        labelChecked: false,
        isProcessed: true,
        photo: options?.photo,
      };
    }

    return {
      uid,
      sourceId: options?.sourceId ?? 'custom',
      name: rawInput.trim(),
      category,
      status: 'clear',
      matchedAllergens: [],
      matchedMembers: [],
      readAs: bestHit.canonical,
      similarityScore: 1,
      reason: isId
        ? 'Cocok dengan basis data; tidak ada alergi keluarga aktif yang terpicu.'
        : 'Matched database key; none of the active family allergies triggered.',
      dateType,
      daysUntilExpiry: days,
      expiryUrgency,
      resolution: 'confirmed',
      confirmedBy: isId ? 'Dicek otomatis' : 'Auto-checked',
      labelChecked: true,
      isProcessed: false,
      photo: options?.photo,
    };
  }

  // Unknown ingredient outside database -> MUST return needs_review
  return {
    uid,
    sourceId: options?.sourceId ?? 'custom',
    name: rawInput.trim(),
    category,
    status: 'needs_review',
    matchedAllergens: [],
    matchedMembers: [],
    readAs: isId
      ? 'Belum ada di basis data lokal BPOM/USDA (coba Pencarian Sumber Terbuka Gemini)'
      : 'Not in local BPOM/USDA database (try Gemini Open-Source Lookup)',
    similarityScore: 0.42,
    reason: isProcessedItem
      ? isId
        ? 'Produk olahan — cek label kemasan sebelum mengonfirmasi.'
        : 'Processed product — check label before confirming.'
      : isId
      ? 'Bahan belum ada di basis data lokal — verifikasi manual atau gunakan pencarian terbuka Gemini.'
      : 'Ingredient not in local database — verify manually or use Gemini open-source lookup.',
    dateType,
    daysUntilExpiry: days,
    expiryUrgency,
    resolution: 'pending',
    labelChecked: false,
    isProcessed: isProcessedItem,
    photo: options?.photo,
  };
}

export interface BalanceSummary {
  coveredGroups: MealCategory[];
  missingGroups: MealCategory[];
  scorePercent: number;
  guidance: string;
}

const CORE_PLATE_GROUPS: MealCategory[] = ['staple', 'protein', 'vegetable', 'fruit', 'drink'];

export function computeMealBalance(
  items: EvaluatedPlateItem[],
  lang: 'en' | 'id' = 'en'
): BalanceSummary {
  const activeItems = items.filter((i) => i.resolution !== 'rejected');
  const covered = CORE_PLATE_GROUPS.filter((cat) => activeItems.some((item) => item.category === cat));
  const missing = CORE_PLATE_GROUPS.filter((cat) => !covered.includes(cat));
  const scorePercent = Math.round((covered.length / CORE_PLATE_GROUPS.length) * 100);

  if (lang === 'id') {
    let guidance = 'Mulai dengan mengetuk makanan pokok, lauk protein, atau sayur untuk menyusun piring seimbang.';
    if (activeItems.length > 0 && missing.length > 0) {
      const labelMap: Record<MealCategory, string> = {
        staple: 'makanan pokok',
        protein: 'sumber protein',
        vegetable: 'sayuran',
        fruit: 'buah segar',
        drink: 'minuman / air putih',
        seasoning: 'bumbu',
      };
      guidance = `Tip gizi seimbang: tambahkan ${missing.map((m) => labelMap[m]).slice(0, 2).join(' dan ')} agar piring lengkap.`;
    } else if (activeItems.length > 0 && missing.length === 0) {
      guidance = 'Semua 5 kelompok piring seimbang terpenuhi (Pokok, Protein, Sayur, Buah, Minuman).';
    }
    return { coveredGroups: covered, missingGroups: missing, scorePercent, guidance };
  }

  let guidance = 'Start by tapping a staple, protein, or vegetable to compose a balanced meal.';
  if (activeItems.length > 0 && missing.length > 0) {
    const labelMap: Record<MealCategory, string> = {
      staple: 'staple grain',
      protein: 'protein source',
      vegetable: 'vegetable',
      fruit: 'fresh fruit',
      drink: 'drink / water',
      seasoning: 'seasoning',
    };
    guidance = `Balance tip: add a ${missing.map((m) => labelMap[m]).slice(0, 2).join(' and ')} to complete the plate.`;
  } else if (activeItems.length > 0 && missing.length === 0) {
    guidance = 'All 5 balanced plate groups covered (Staple, Protein, Vegetable, Fruit, Drink).';
  }

  return { coveredGroups: covered, missingGroups: missing, scorePercent, guidance };
}

export interface ContinuedRecipe {
  id: string;
  title: string;
  prepMinutes: number;
  whyItFits: string;
  safeSwaps?: string;
  steps: string[];
}

export const DEFAULT_CONTINUED_RECIPES: ContinuedRecipe[] = [
  {
    id: 'garlic-snapper-greens',
    title: 'Turmeric & Garlic Grilled Snapper with Steamed Greens',
    prepMinutes: 20,
    whyItFits: 'Uses steamed rice, broccoli/spinach, and fresh fish without peanut, shrimp paste, or soy.',
    safeSwaps: 'Uses roasted coriander & lime instead of shrimp paste or sweet soy.',
    steps: [
      'Rinse broccoli and spinach florets; set aside to steam last so nutrients stay bright.',
      'Warm steamed white rice or leftover rice thoroughly in a covered pot.',
      'Rub snapper fillet with turmeric, crushed garlic, and fresh lime juice.',
      'Sear snapper in a lightly oiled pan for 3–4 minutes per side until flaky.',
      'Steam broccoli and spinach for 3 minutes until tender-crisp.',
      'Plate with fresh papaya slices and plain water for a complete 5-group balanced meal.',
    ],
  },
  {
    id: 'sesame-pecel-bowl',
    title: 'Allergy-Safe Roasted Sesame Pecel Bowl',
    prepMinutes: 15,
    whyItFits: 'Delivers classic Indonesian pecel vegetable comfort without peanut or shrimp paste.',
    safeSwaps: 'Swaps instant peanut pecel sauce for palm sugar, toasted sesame/sunflower seed, and kaffir lime.',
    steps: [
      'Blanch spinach, bean sprouts, or broccoli for 90 seconds and drain well.',
      'Warm palm sugar with kaffir lime leaf and tamarind water in a small pan.',
      'Toast garlic and aromatic galangal, avoiding terasi and peanut sauce completely.',
      'Whisk warm tamarind glaze over steamed greens and warm rice.',
      'Pair with a safe protein source checked against your family profile.',
      'Serve immediately with sliced tropical fruit on the side.',
    ],
  },
  {
    id: 'aromatic-leftover-rice',
    title: 'Herbed Leftover Rice Skillet (No Terasi / Kecap)',
    prepMinutes: 12,
    whyItFits: 'Uses up yesterday’s leftover rice safely before expiry without hidden soy, wheat, or shrimp.',
    safeSwaps: 'Replaces kecap manis and terasi with caramelized shallots, turmeric, and mushroom broth.',
    steps: [
      'Inspect leftover rice for texture and aroma before cooking (estimated 1-day limit).',
      'Sauté sliced shallots, scallion, and turmeric in 1 tbsp oil until fragrant.',
      'Add leftover rice and toss over medium heat until steaming hot throughout.',
      'Season with salt and mushroom broth instead of kecap manis or terasi.',
      'Fold in chopped greens during the final 60 seconds.',
      'Serve warm with fresh cucumber and papaya slices.',
    ],
  },
];

export const DEFAULT_CONTINUED_RECIPES_ID: ContinuedRecipe[] = [
  {
    id: 'garlic-snapper-greens',
    title: 'Ikan Kakap Panggang Kunyit & Brokoli Kukus',
    prepMinutes: 20,
    whyItFits: 'Memakai nasi putih, brokoli/bayam, dan ikan segar tanpa kacang tanah, terasi, atau kedelai.',
    safeSwaps: 'Memakai ketumbar sangrai & jeruk nipis sebagai pengganti terasi atau kecap manis.',
    steps: [
      'Cuci kuntum brokoli dan bayam; sisihkan untuk dikukus paling akhir agar nutrisi tetap segar.',
      'Hangatkan nasi putih atau nasi kemarin hingga panas merata dalam panci tertutup.',
      'Lumuri filet ikan kakap dengan kunyit, bawang putih halus, dan perasan jeruk nipis.',
      'Panggang kakap di wajan sedikit minyak selama 3–4 menit per sisi hingga matang sempurna.',
      'Kukus brokoli dan bayam selama 3 menit hingga hijau renyah.',
      'Sajikan bersama potongan pepaya segar dan air putih untuk piring 5 kelompok gizi lengkap.',
    ],
  },
  {
    id: 'sesame-pecel-bowl',
    title: 'Mangkuk Pecel Wijen Sangrai Bebas Kacang',
    prepMinutes: 15,
    whyItFits: 'Menghadirkan kelezatan sayur pecel khas Indonesia tanpa kacang tanah maupun terasi udang.',
    safeSwaps: 'Mengganti bumbu pecel kacang instan dengan gula aren, wijen/biji bunga matahari sangrai, dan daun jeruk.',
    steps: [
      'Rebus cepat bayam, taoge, atau brokoli selama 90 detik lalu tiriskan dengan baik.',
      'Panaskan gula aren bersama daun jeruk purut dan air asam jawa di panci kecil.',
      'Sangrai bawang putih dan lengkuas wangi, pastikan bebas terasi dan saus kacang.',
      'Siram saus asam-manis hangat ke atas sayuran kukus dan nasi hangat.',
      'Padukan dengan lauk protein aman yang sudah lolos cek profil keluarga.',
      'Sajikan segera bersama potongan buah tropis segar.',
    ],
  },
  {
    id: 'aromatic-leftover-rice',
    title: 'Nasi Goreng Rempah Nasi Kemarin (Bebas Terasi & Kecap)',
    prepMinutes: 12,
    whyItFits: 'Mengolah nasi sisa kemarin sebelum melewati batas aman tanpa kedelai, gandum, atau udang tersembunyi.',
    safeSwaps: 'Mengganti kecap manis dan terasi dengan bawang merah karamel, kunyit, dan kaldu jamur.',
    steps: [
      'Periksa aroma dan tekstur nasi kemarin sebelum dimasak (perkiraan batas 1 hari).',
      'Tumis irisan bawang merah, daun bawang, dan kunyit dengan 1 sdm minyak hingga harum.',
      'Masukkan nasi kemarin lalu aduk di atas api sedang hingga uap panas merata.',
      'Bumbui dengan garam dan kaldu jamur sebagai pengganti kecap manis dan terasi.',
      'Masukkan sayuran hijau cincang pada 60 detik terakhir memasak.',
      'Sajikan hangat bersama irisan timun dan buah tropis segar.',
    ],
  },
];

export function getDefaultContinuedRecipes(lang: 'en' | 'id'): ContinuedRecipe[] {
  return lang === 'id' ? DEFAULT_CONTINUED_RECIPES_ID : DEFAULT_CONTINUED_RECIPES;
}
