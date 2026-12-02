export interface FoodPhotoMeta {
  url: string;
  alt: string;
  caption: string;
}

export const FOOD_PHOTOS: Record<string, FoodPhotoMeta> = {
  heroBowl: {
    url: '/assets/food/hero-bowl.jpg',
    alt: 'Overhead view of two balanced meal bowls with shrimp, crispy tofu, corn, avocado, and greens',
    caption: 'Balanced household plate with grains, vegetables, and protein',
  },
  steamedWhiteRice: {
    url: '/assets/food/steamed-rice.jpg',
    alt: 'Close-up wooden bowl of warm steamed white rice',
    caption: 'Warm steamed white rice staple (Nasi putih hangat)',
  },
  leftoverRice: {
    url: '/assets/food/leftover-rice.jpg',
    alt: 'Portion of plain cooked white rice stored in a kitchen bowl',
    caption: 'Stored white rice monitored with estimated 1-day shelf life',
  },
  nasiGoreng: {
    url: '/assets/food/nasi-goreng.jpg',
    alt: 'Plate of Indonesian nasi goreng served with fried egg, kerupuk crackers, tomato, and cucumber slices',
    caption: 'Indonesian home-style nasi goreng requiring seasoning review',
  },
  grilledFish: {
    url: '/assets/food/grilled-fish.jpg',
    alt: 'Herb-crusted grilled fish fillet dinner served on a ceramic plate with greens and roasted beets',
    caption: 'Grilled fish fillet protein checked for freshness',
  },
  salmonRiceGreens: {
    url: '/assets/food/grilled-fish.jpg',
    alt: 'Grilled fish fillet dinner plated with fresh green vegetables and sauce',
    caption: 'Portioned grilled fish protein and fresh greens',
  },
  boiledEgg: {
    url: '/assets/food/boiled-egg.jpg',
    alt: 'Halved hard-boiled chicken egg showing cooked white and golden yolk',
    caption: 'Chicken eggs (telor ayam) testing colloquial spelling rules',
  },
  spinachGreens: {
    url: '/assets/food/steamed-broccoli.jpg',
    alt: 'Fresh steamed green broccoli florets served on a white plate',
    caption: 'Fresh steamed green vegetables with estimated 2-day shelf life',
  },
  broccoliProteinBowl: {
    url: '/assets/food/balanced-bowls.jpg',
    alt: 'Three balanced meal bowls with rice, tofu, avocado, shrimp, and crisp vegetables',
    caption: 'Balanced household grain, protein, and vegetable bowls',
  },
  mungBeans: {
    url: '/assets/food/mung-beans.jpg',
    alt: 'Close-up of fresh green mung beans (kacang hijau)',
    caption: 'Green mung beans (kacang hijau) — safe non-peanut control',
  },
  eggGrainBowl: {
    url: '/assets/food/bowl-green-drink.jpg',
    alt: 'Colorful meal bowl with rice, pickled ginger, cucumber, greens, and a green smoothie drink',
    caption: 'Whole-food meal bowl paired with fresh green drink',
  },
  tropicalFruit: {
    url: '/assets/food/tropical-fruit.jpg',
    alt: 'Fresh slices of tropical pineapple, orange papaya, cucumber, and mango',
    caption: 'Fresh cut tropical fruit medley with estimated shelf-life tracking',
  },
  infusedWater: {
    url: '/assets/food/infused-water.jpg',
    alt: 'Clear glass of chilled drinking water with a fresh lemon slice',
    caption: 'Clean hydration with zero allergen risk',
  },
  pecelPeanutSauce: {
    url: '/assets/food/pecel-peanut.jpg',
    alt: 'Traditional Indonesian vegetable gado-gado and pecel plate with rich peanut sauce, boiled egg, tofu, tempe, and kerupuk',
    caption: 'Indonesian peanut sauce dish (pecel / gado-gado) flagged for peanut',
  },
  shrimpChiliPaste: {
    url: '/assets/food/sambal-terasi.jpg',
    alt: 'Traditional Indonesian sambal terasi shrimp chili paste with lime in a bowl',
    caption: 'Sambal terasi chili paste illustrating shellfish allergen checks',
  },
  sweetSoySauce: {
    url: '/assets/food/kecap-manis.jpg',
    alt: 'Glass bottles of Indonesian ABC sweet soy sauce (kecap manis) and salty soy sauce',
    caption: 'Indonesian kecap manis bottles checked for soy and wheat allergens',
  },
  driedShrimp: {
    url: '/assets/food/dried-shrimp.jpg',
    alt: 'Close-up of dried mini river shrimp (udang rebon)',
    caption: 'Regional shrimp ingredient (Rebon / Belacan) mapped to shellfish',
  },
  chickpeaGreens: {
    url: '/assets/food/balanced-bowls.jpg',
    alt: 'Nutritious grain and protein bowls topped with tofu, shrimp, avocado, and crisp vegetables',
    caption: 'Plant-forward and balanced household bowls checked against family profiles',
  },
  microgreenPlate: {
    url: '/assets/food/dumplings-broccoli.jpg',
    alt: 'Steamed dumplings served with broccoli florets, cauliflower, and snap peas in savory yellow sauce',
    caption: 'Savory dish illustrating hidden soy, sesame, and wheat label checks',
  },
};

export interface ProblemPoint {
  id: string;
  kicker: string;
  title: string;
  description: string;
  consequence: string;
}

export const PROBLEM_POINTS: ProblemPoint[] = [
  {
    id: 'hidden-allergens',
    kicker: '01 · Hidden Compound Ingredients',
    title: 'Everyday sauces conceal family allergens',
    description:
      'Indonesian pantry staples like kecap manis, bumbu pecel instan, saus tiram, and terasi do not spell out soy, wheat, peanut, or shrimp in their product names.',
    consequence: 'In our n = 30 constructed rule-matcher test, 6 of 6 compound products were missed silently.',
  },
  {
    id: 'missing-dates',
    kicker: '02 · Unlabelled Produce & Leftovers',
    title: 'Fresh ingredients and leftovers have no printed date',
    description:
      'Cooks track expiry from memory for market vegetables, cut fruit, and decanted leftovers, causing edible food to spoil or questionable items to be served.',
    consequence: 'Estimated shelf-life values must be clearly separated from printed package dates.',
  },
  {
    id: 'irreversible-cooking',
    kicker: '03 · Irreversible Risk at the Stove',
    title: 'Silence reads as approval once cooking starts',
    description:
      'Once an allergen is stirred into a dish, it cannot be removed. At the counter, cooks have wet or oily hands, kitchen fan noise, and a screen 60 cm away.',
    consequence: 'A false "clear" output or tiny visual alert fails before the cook ever sees it.',
  },
];

export interface CapabilityFailureRow {
  code: string;
  kind: string;
  tested: number;
  missed: number;
  examples: string;
  failureMode: string;
}

export const CAPABILITY_EVIDENCE: CapabilityFailureRow[] = [
  {
    code: 'A',
    kind: 'Direct names',
    tested: 6,
    missed: 0,
    examples: 'kacang tanah, udang, susu',
    failureMode: 'Exact key matched cleanly',
  },
  {
    code: 'B',
    kind: 'Regional & alternative names',
    tested: 6,
    missed: 3,
    examples: 'rebon, cumi-cumi, belacan',
    failureMode: 'Allergen missed (silent clear)',
  },
  {
    code: 'C',
    kind: 'Derived & technical terms',
    tested: 6,
    missed: 4,
    examples: 'sodium caseinate, whey, albumen, lactose',
    failureMode: 'Allergen missed (silent clear)',
  },
  {
    code: 'D',
    kind: 'Compound & processed products',
    tested: 6,
    missed: 6,
    examples: 'kecap manis, bumbu pecel instan, terasi bakar',
    failureMode: 'Allergen missed (highest household harm)',
  },
  {
    code: 'E',
    kind: 'Spelling & format variants',
    tested: 6,
    missed: 3,
    examples: 'telor ayam, kacang tnah, pean ut butter',
    failureMode: 'Missed or matched wrong group ("butter" -> milk)',
  },
];

export interface PersonaProfile {
  id: string;
  name: string;
  age: number;
  role: string;
  household: string;
  allergyContext: string;
  aiLiteracy: 'High AI Literacy' | 'Novice Digital & AI Literacy';
  goal: string;
  obstacle: string;
  designImplication: string;
  quote: string;
  photo: FoodPhotoMeta;
}

export const PERSONAS: PersonaProfile[] = [
  {
    id: 'dina',
    name: 'Dina Marlina',
    age: 28,
    role: 'Weekly Menu Planner',
    household: 'Full-time worker · Household of 4',
    allergyContext: 'Son allergic to peanut',
    aiLiteracy: 'High AI Literacy',
    goal: 'Settle the week’s menu and shopping list in under 20 minutes while prioritising ingredients close to expiry.',
    obstacle: 'Remembering fridge inventory dates and decoding hidden ingredients inside processed sauces and seasonings.',
    designImplication: 'Needs-review cards expose the reason line, ingredient as read, and printed vs. estimated date type so Dina can verify fast.',
    quote: '“I already use food apps every day, so I know matches can miss something—just show me why a sauce was flagged.”',
    photo: FOOD_PHOTOS.eggGrainBowl,
  },
  {
    id: 'sulastri',
    name: 'Ibu Sulastri',
    age: 52,
    role: 'Daily Home Cook',
    household: 'Daily cook · Household of 6',
    allergyContext: 'Grandchild allergic to shrimp',
    aiLiteracy: 'Novice Digital & AI Literacy',
    goal: 'Turn the weekly plan into safe step-by-step home cooking using familiar ingredients already in the kitchen.',
    obstacle: 'Low digital familiarity, moderate presbyopia, and an older low-spec phone used in a bright, damp kitchen.',
    designImplication: 'Uses 18pt+ typography, high-contrast 3-state badges (Clear, Needs review, Contains), four large buttons, and clear spoken stove warnings.',
    quote: '“When my hands are wet at the stove, I need clear words I can read from afar or hear without touching the screen.”',
    photo: FOOD_PHOTOS.nasiGoreng,
  },
];

export function getPersonas(lang: 'en' | 'id'): PersonaProfile[] {
  if (lang === 'en') return PERSONAS;
  return [
    {
      id: 'dina',
      name: 'Dina Marlina',
      age: 28,
      role: 'Perencana Menu Mingguan',
      household: 'Pekerja penuh waktu · Rumah tangga 4 orang',
      allergyContext: 'Anak alergi kacang tanah',
      aiLiteracy: 'High AI Literacy',
      goal: 'Menyusun menu mingguan dan daftar belanja dalam kurang dari 20 menit sambil memprioritaskan bahan yang hampir kedaluwarsa.',
      obstacle: 'Mengingat tanggal stok kulkas dan membaca bahan tersembunyi di dalam saus serta bumbu olahan instan.',
      designImplication: 'Kartu Perlu Dicek menampilkan alasan jelas, cara sistem membaca bahan, serta tipe tanggal tercetak vs. perkiraan agar Dina bisa cek cepat.',
      quote: '“Saya sudah terbiasa pakai aplikasi makanan, jadi saya tahu pencocokan bisa meleset—cukup tunjukkan kenapa sebuah saus ditandai.”',
      photo: FOOD_PHOTOS.eggGrainBowl,
    },
    {
      id: 'sulastri',
      name: 'Ibu Sulastri',
      age: 52,
      role: 'Juru Masak Harian Rumah',
      household: 'Memasak harian · Rumah tangga 6 orang',
      allergyContext: 'Cucu alergi udang',
      aiLiteracy: 'Novice Digital & AI Literacy',
      goal: 'Mengubah rencana mingguan menjadi langkah memasak aman menggunakan bahan sehari-hari yang sudah ada di dapur.',
      obstacle: 'Kurang terbiasa dengan teknologi, rabun dekat ringan, dan memakai ponsel lama di dapur yang terang dan lembap.',
      designImplication: 'Memakai tipografi 18pt+, status kontras tinggi 3 kondisi (Aman, Perlu dicek, Mengandung), empat tombol besar, dan peringatan suara di kompor.',
      quote: '“Saat tangan saya basah di dekat kompor, saya butuh tulisan besar yang terbaca dari jauh atau suara yang jelas tanpa menyentuh layar.”',
      photo: FOOD_PHOTOS.nasiGoreng,
    },
  ];
}

export interface ContextRule {
  condition: string;
  excludedOption: string;
  mbgDecision: string;
}

export const CONTEXT_CONSTRAINTS: ContextRule[] = [
  {
    condition: 'Hands wet, floury, or oily at the counter',
    excludedOption: 'Cooking-time steps requiring typing or fine taps to dismiss warnings',
    mbgDecision: 'Hands-free voice stop/continue + large 48px+ tap targets',
  },
  {
    condition: 'Phone ~60 cm away under kitchen glare',
    excludedOption: 'Small inline alert banners or color-only dots',
    mbgDecision: '18pt+ high-contrast cards with explicit status text & icons',
  },
  {
    condition: 'Frying and exhaust fan ambient noise',
    excludedOption: 'A single bare beep or long conversational LLM sentences',
    mbgDecision: 'Short fixed-template warning: one ingredient, one allergen',
  },
  {
    condition: 'Allergens cannot be removed once cooked in',
    excludedOption: 'Post-hoc review logs or warnings after mixing',
    mbgDecision: 'Human-in-the-loop gate sits at Planning before cooking starts',
  },
];

export function getContextConstraints(lang: 'en' | 'id'): ContextRule[] {
  if (lang === 'en') return CONTEXT_CONSTRAINTS;
  return [
    {
      condition: 'Tangan basah, bertepung, atau berminyak di meja dapur',
      excludedOption: 'Langkah memasak yang memaksa mengetik atau mengetuk tombol kecil',
      mbgDecision: 'Perintah suara bebas tangan stop/lanjut + tombol besar 48px+',
    },
    {
      condition: 'Ponsel ~60 cm di bawah pantulan lampu dapur',
      excludedOption: 'Spanduk peringatan kecil atau titik warna saja tanpa teks',
      mbgDecision: 'Kartu kontras tinggi 18pt+ dengan teks status eksplisit & ikon',
    },
    {
      condition: 'Suara bising wajan penggorengan dan kipas dapur',
      excludedOption: 'Satu bunyi bip singkat atau kalimat AI yang terlalu panjang',
      mbgDecision: 'Peringatan singkat pola tetap: satu bahan, satu pemicu alergi',
    },
    {
      condition: 'Alergen tidak bisa dipisahkan jika sudah tercampur di wajan',
      excludedOption: 'Catatan evaluasi setelah selesai memasak',
      mbgDecision: 'Gerbang Human-in-the-Loop ditempatkan saat Perencanaan sebelum masak',
    },
  ];
}

export interface DesignStage {
  step: string;
  phase: string;
  title: string;
  summary: string;
  artifact: string;
  status: 'done' | 'current' | 'next';
}

export const DESIGN_STAGES: DesignStage[] = [
  {
    step: '01',
    phase: 'Empathize',
    title: 'Surrogate Corpus & Kitchen Context',
    summary: 'Analysed 82 qualitative allergy threads (Halls et al., 2018) alongside household food-waste & cooking voice studies.',
    artifact: 'Persona contrast & kitchen constraints',
    status: 'done',
  },
  {
    step: '02',
    phase: 'Define',
    title: 'Capability Envelope Audit (n = 30)',
    summary: 'Probed plain rule matching across 5 input kinds; uncovered 16 silent misses across C1–C5 compound, regional, and typo inputs.',
    artifact: '3-state status + HITL placement',
    status: 'done',
  },
  {
    step: '03',
    phase: 'Ideate',
    title: 'Dual-Layer UI & UU PDP Architecture',
    summary: 'Designed on-device JSON matching (no server for sensitive allergy health data) with explicit planning-time confirmation.',
    artifact: '7-component local architecture',
    status: 'done',
  },
  {
    step: '04',
    phase: 'Prototype',
    title: 'S1–S4 Flow & Interactive Prototype',
    summary: 'Built test-ready S1–S4 wireframes and this interactive Meal Builder & Guardian demo covering Planning and Cooking Mode.',
    artifact: 'Week 11 Progress Report A (Current)',
    status: 'current',
  },
  {
    step: '05',
    phase: 'Test',
    title: 'Testing Workshop (WoZ + Proxy Users)',
    summary: '5 proxy cooks tested across Table Planning (Task A) and Counter Cooking (Task B) with W1–W4 scripted failures & SUS.',
    artifact: 'UR1–UR3 calibration & final report',
    status: 'next',
  },
];

export interface ProgressItem {
  task: string;
  detail: string;
  status: 'Done' | 'In Progress' | 'Next';
  percent: number;
}

export const PROGRESS_ITEMS: ProgressItem[] = [
  {
    task: 'User Research & Surrogate Corpus Analysis',
    detail: 'Completed corpus synthesis (Halls et al., 2018; Mastorakis et al., 2024; Chan et al., 2023) with honest applicability limits.',
    status: 'Done',
    percent: 100,
  },
  {
    task: 'Personas & Context of Use Specification',
    detail: 'Defined Dina Marlina (28) and Ibu Sulastri (52), dual-moment usage, and 4 excluded kitchen interaction patterns.',
    status: 'Done',
    percent: 100,
  },
  {
    task: 'Capability Envelope & HITL Architecture',
    detail: 'Executed n = 30 constructed matcher test (16/30 misses), defined C1–C5 limits, and placed HITL at Planning.',
    status: 'Done',
    percent: 100,
  },
  {
    task: 'Lo-Fi Wireframes (S1–S4) & WoZ Script',
    detail: 'Completed S1–S4 screens, W1–W4 failure triggers, and stopwatch/error observation protocol.',
    status: 'Done',
    percent: 100,
  },
  {
    task: 'Interactive Hi-Fi Prototype & Showcase',
    detail: 'Live client-side Meal Builder, 3-state Guardian engine, HITL resolution card, and Cooking Mode voice safety net.',
    status: 'In Progress',
    percent: 82,
  },
  {
    task: 'Testing Workshop & Empirical Validation',
    detail: '5 proxy users (4 home-cooking students + 1 adult 45+), UR1–UR3 timing & SUS scoring ([TBD] pending execution).',
    status: 'Next',
    percent: 15,
  },
];

export function getProgressItems(lang: 'en' | 'id'): ProgressItem[] {
  if (lang === 'en') return PROGRESS_ITEMS;
  return [
    {
      task: 'Riset Pengguna & Analisis Korpus Pengganti',
      detail: 'Sintesis korpus selesai (Halls dkk., 2018; Mastorakis dkk., 2024; Chan dkk., 2023) beserta batasan penerapannya.',
      status: 'Done',
      percent: 100,
    },
    {
      task: 'Spesifikasi Persona & Konteks Penggunaan',
      detail: 'Menetapkan Dina Marlina (28) dan Ibu Sulastri (52), dua momen penggunaan, serta 4 pola interaksi dapur yang dihindari.',
      status: 'Done',
      percent: 100,
    },
    {
      task: 'Batas Kapabilitas & Arsitektur HITL',
      detail: 'Menjalankan uji pencocokan n = 30 (16/30 terlewat), menetapkan batas C1–C5, dan menempatkan HITL pada fase Perencanaan.',
      status: 'Done',
      percent: 100,
    },
    {
      task: 'Wireframe Lo-Fi (S1–S4) & Skrip WoZ',
      detail: 'Menyelesaikan layar S1–S4, pemicu kegagalan W1–W4, serta protokol observasi stopwatch & kesalahan.',
      status: 'Done',
      percent: 100,
    },
    {
      task: 'Prototipe Hi-Fi Interaktif & Situs Peluncuran',
      detail: 'Meal Builder sisi klien langsung, mesin Guardian 3-status, kartu resolusi HITL, dan jaring pengaman suara Mode Masak.',
      status: 'In Progress',
      percent: 82,
    },
    {
      task: 'Lokakarya Pengujian & Validasi Empiris',
      detail: '5 pengguna proksi (4 mahasiswa memasak di rumah + 1 dewasa 45+), pengukuran waktu UR1–UR3 & skor SUS ([TBD] menunggu pelaksanaan).',
      status: 'Next',
      percent: 15,
    },
  ];
}

export interface UsabilityRequirement {
  id: string;
  requirement: string;
  target: string;
  unit: string;
  measuredResult: string;
}

export const USABILITY_REQUIREMENTS: UsabilityRequirement[] = [
  {
    id: 'UR1',
    requirement: 'Cook with wet/floury hands (~60 cm away) stops adding flagged ingredient after spoken warning',
    target: 'Within 5 s · ≥ 8 of 10 warnings',
    unit: '10 scripted warnings (5 participants × 2)',
    measuredResult: '[TBD] / 10 ([XX]%)',
  },
  {
    id: 'UR2',
    requirement: 'First-time user resolves a Needs Review HITL card accurately without facilitator help',
    target: 'Within 30 s · ≥ 8 of 10 cards',
    unit: '10 cards (5 participants × 2)',
    measuredResult: '[TBD] / 10 ([XX]%)',
  },
  {
    id: 'UR3',
    requirement: 'Participant catches a scripted wrong "clear" output on a hidden-allergen processed item',
    target: '≥ 5 of 10 wrong outputs caught',
    unit: '10 wrong outputs (WoZ W1–W4)',
    measuredResult: '[TBD] / 10 ([XX]%)',
  },
];

export function getUsabilityRequirements(lang: 'en' | 'id'): UsabilityRequirement[] {
  if (lang === 'en') return USABILITY_REQUIREMENTS;
  return [
    {
      id: 'UR1',
      requirement: 'Juru masak dengan tangan basah/bertepung (~60 cm) berhenti menuang bahan berbahaya setelah peringatan suara',
      target: 'Dalam 5 dtk · ≥ 8 dari 10 peringatan',
      unit: '10 peringatan skenario (5 partisipan × 2)',
      measuredResult: '[TBD] / 10 ([XX]%)',
    },
    {
      id: 'UR2',
      requirement: 'Pengguna baru menyelesaikan kartu HITL Perlu Dicek secara akurat tanpa bantuan fasilitator',
      target: 'Dalam 30 dtk · ≥ 8 dari 10 kartu',
      unit: '10 kartu (5 partisipan × 2)',
      measuredResult: '[TBD] / 10 ([XX]%)',
    },
    {
      id: 'UR3',
      requirement: 'Partisipan mendeteksi hasil "aman" yang salah secara skenario pada bahan olahan ber-alergen tersembunyi',
      target: '≥ 5 dari 10 keluaran salah tertangkap',
      unit: '10 keluaran salah (WoZ W1–W4)',
      measuredResult: '[TBD] / 10 ([XX]%)',
    },
  ];
}

export interface HciPrincipleCard {
  number: string;
  principle: string;
  feature: string;
  explanation: string;
}

export const HCI_PRINCIPLES: HciPrincipleCard[] = [
  {
    number: '01',
    principle: 'Visibility of System Status',
    feature: '3-State Badge + "N Not Checked" Counter',
    explanation: 'Every ingredient displays Clear, Needs review, or Contains [allergen] with a visible unchecked tally so silence never reads as approval.',
  },
  {
    number: '02',
    principle: 'Error Prevention',
    feature: 'Planning-Time HITL Gate & Held Default',
    explanation: 'Ambiguous or processed foods cannot enter the final weekly menu until confirmed, stopping allergens before they reach the pan.',
  },
  {
    number: '03',
    principle: 'Match System & Real World',
    feature: 'Bilingual BPOM Terms & "I Read This As..."',
    explanation: 'Maps local kitchen vocabulary like telor ayam, rebon, and bumbu pecel to plain Indonesian and English allergen labels.',
  },
  {
    number: '04',
    principle: 'User Control & Freedom',
    feature: 'Confirm, Swap, Reject, Escalate & Undo',
    explanation: 'Cooks stay in command with one-tap Undo after confirmation, Ask Family escalation, and deliberate two-step mild-allergy override.',
  },
  {
    number: '05',
    principle: 'Recognition Over Recall',
    feature: 'Fixed Allergy Picker & Reason Line',
    explanation: 'Replaces free-text guessing with a structured Indonesian/English allergy picker and a single-line reason template per card.',
  },
  {
    number: '06',
    principle: 'Honesty About Uncertainty',
    feature: 'Printed vs. Estimated Date Labels',
    explanation: 'Explicitly distinguishes printed expiry dates from shelf-life table estimates (perkiraan) and lets cooks edit dates directly.',
  },
  {
    number: '07',
    principle: 'Accessible Multi-Modal Design',
    feature: '18pt+ High Contrast + Spoken Safety Net',
    explanation: 'Pairs WCAG AA contrast and explicit status text with short single-ingredient voice warnings for busy hands; muting still leaves text intact.',
  },
  {
    number: '08',
    principle: 'Privacy by Design (UU PDP)',
    feature: '100% On-Device JSON Execution',
    explanation: 'Family allergy health data never leaves the phone, fulfilling Indonesia UU PDP Law No. 27/2022 Art. 4(2) while working offline in kitchens.',
  },
];

export interface TeamMember {
  name: string;
  npm: string;
  initials: string;
  role: string;
  sections: string;
  share: string;
}

export const TEAM_MEMBERS: TeamMember[] = [
  {
    name: 'Syifa Sarah Nuraini',
    npm: '2406368883',
    initials: 'SS',
    role: 'Problem Framing, Capability Envelope & Architecture',
    sections: 'Sec 1, 3, 5 · App A1, A2',
    share: '35%',
  },
  {
    name: 'Nayla Pramesti Adhina',
    npm: '2406368901',
    initials: 'NP',
    role: 'Empirical Basis, AI Literacy & HITL Placement',
    sections: 'Sec 2, 4 · App A3',
    share: '33%',
  },
  {
    name: 'Yohana Indah Nathania Br Sihotang',
    npm: '2406368946',
    initials: 'YI',
    role: 'Lo-Fi Wireframes, Evaluation Plan & WoZ Script',
    sections: 'Sec 6, 7 · App A4, A5',
    share: '32%',
  },
];

export function getTeamMembers(lang: 'en' | 'id'): TeamMember[] {
  if (lang === 'en') return TEAM_MEMBERS;
  return [
    {
      name: 'Syifa Sarah Nuraini',
      npm: '2406368883',
      initials: 'SS',
      role: 'Perumusan Masalah, Batas Kapabilitas & Arsitektur',
      sections: 'Bab 1, 3, 5 · Lamp. A1, A2',
      share: '35%',
    },
    {
      name: 'Nayla Pramesti Adhina',
      npm: '2406368901',
      initials: 'NP',
      role: 'Basis Empiris, Literasi AI & Penempatan HITL',
      sections: 'Bab 2, 4 · Lamp. A3',
      share: '33%',
    },
    {
      name: 'Yohana Indah Nathania Br Sihotang',
      npm: '2406368946',
      initials: 'YI',
      role: 'Wireframe Lo-Fi, Rencana Evaluasi & Skrip WoZ',
      sections: 'Bab 6, 7 · Lamp. A4, A5',
      share: '32%',
    },
  ];
}

export const COURSE_METADATA = {
  course: 'Human-Computer Interaction (ENCE616028)',
  program: 'Computer Engineering Study Program · Dept. of Electrical Engineering',
  university: 'Faculty of Engineering, Universitas Indonesia (Depok)',
  term: 'Academic Year 2026/2027 — Odd Semester',
  milestone: 'Progress Report A · Week 11',
  group: 'Group 8 (Partner Group: Group 9)',
  lecturer: 'Muhammad Firdaus Syawaludin Lubis, S.T., M.T., Ph.D.',
};

export function getCourseMetadata(lang: 'en' | 'id') {
  if (lang === 'en') return COURSE_METADATA;
  return {
    course: 'Interaksi Manusia dan Komputer (ENCE616028)',
    program: 'Program Studi Teknik Komputer · Departemen Teknik Elektro',
    university: 'Fakultas Teknik, Universitas Indonesia (Depok)',
    term: 'Tahun Akademik 2026/2027 — Semester Ganjil',
    milestone: 'Laporan Progres A · Minggu 11',
    group: 'Kelompok 8 (Kelompok Mitra: Kelompok 9)',
    lecturer: 'Muhammad Firdaus Syawaludin Lubis, S.T., M.T., Ph.D.',
  };
}
