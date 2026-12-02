import { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Cpu,
  Lock,
  ShieldCheck,
  Smartphone,
  UtensilsCrossed,
  Volume2,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useLanguage } from '../context/LanguageContext';
import {
  FOOD_PHOTOS,
  getContextConstraints,
  getPersonas,
} from '../data/mbgData';
import { FoodPhoto } from './FoodPhoto';

const S1_TO_S4_SCREENS = {
  en: [
    {
      id: 'S1',
      title: 'S1 · Weekly Suggested Menu',
      moment: 'Planning · Table',
      caption:
        'Lists the week’s suggested recipes with an explicit 3-state status per ingredient and an "N not checked" counter at the top so silence never reads as approval.',
    },
    {
      id: 'S2',
      title: 'S2 · Needs-Review HITL Card',
      moment: 'Planning · Human-in-the-Loop',
      caption:
        'Triggered when similarity >= 0.8 or an item is processed. Shows ingredient as read, matched family allergy, 1-line reason, printed/estimated date, and 4 large controls.',
    },
    {
      id: 'S3',
      title: 'S3 · Confirmed Plan & Shopping List',
      moment: 'Planning · Verified Output',
      caption:
        'Only cook-confirmed items enter the final menu, stamped "confirmed by [name]" (never "safe") with persistent Undo to restore the prior state.',
    },
    {
      id: 'S4',
      title: 'S4 · Cooking Step Safety Net',
      moment: 'Cooking · Counter (~60 cm)',
      caption:
        '18pt+ high-contrast Stop card paired with short single-ingredient spoken voice warning, safe swap continuation, and 6-step recipe progression.',
    },
  ],
  id: [
    {
      id: 'S1',
      title: 'S1 · Rekomendasi Menu Mingguan',
      moment: 'Perencanaan · Meja',
      caption:
        'Menampilkan saran resep mingguan dengan status 3-kondisi eksplisit per bahan serta penghitung "N belum dicek" di atas agar diam tidak dianggap aman.',
    },
    {
      id: 'S2',
      title: 'S2 · Kartu HITL Perlu Dicek',
      moment: 'Perencanaan · Human-in-the-Loop',
      caption:
        'Muncul saat kemiripan >= 0,8 atau bahan berupa produk olahan. Menampilkan pembacaan sistem, kecocokan alergi keluarga, alasan 1 baris, tipe tanggal, dan 4 tombol besar.',
    },
    {
      id: 'S3',
      title: 'S3 · Rencana Terkonfirmasi & Belanja',
      moment: 'Perencanaan · Hasil Terverifikasi',
      caption:
        'Hanya bahan yang dikonfirmasi juru masak yang masuk ke menu akhir, berlabel "dikonfirmasi oleh [nama]" (bukan "aman") dengan tombol Urungkan.',
    },
    {
      id: 'S4',
      title: 'S4 · Jaring Pengaman Saat Memasak',
      moment: 'Memasak · Meja Kompor (~60 cm)',
      caption:
        'Kartu BERHENTI kontras tinggi 18pt+ dipadukan peringatan suara satu bahan, kelanjutan pengganti aman, dan panduan resep 6 langkah.',
    },
  ],
} as const;

interface StorySectionsProps {
  onNavigate: (id: string) => void;
}

export function StorySections({ onNavigate }: StorySectionsProps) {
  const [activeScreen, setActiveScreen] = useState<'S1' | 'S2' | 'S3' | 'S4'>('S2');
  const { lang } = useLanguage();
  const isId = lang === 'id';
  const personas = getPersonas(lang);
  const constraints = getContextConstraints(lang);
  const screens = isId ? S1_TO_S4_SCREENS.id : S1_TO_S4_SCREENS.en;

  return (
    <>
      {/* 2. USERS SECTION */}
      <section
        id="users"
        className="relative py-16 sm:py-20 border-t border-[#1F2933]/10 overflow-hidden"
      >
        {/* Floating Culinary Accent (Visible lg+) */}
        <motion.div
          aria-hidden="true"
          animate={{ y: [0, -14, 0], rotate: [0, 5, 0], scale: [1, 1.04, 1] }}
          transition={{ duration: 6.5, repeat: Infinity, ease: 'easeInOut' }}
          className="hidden lg:block absolute top-10 right-8 w-24 h-24 rounded-full overflow-hidden border-4 border-white shadow-xl pointer-events-none"
        >
          <FoodPhoto src={FOOD_PHOTOS.chickpeaGreens.url} alt="" aspectClass="w-full h-full" />
        </motion.div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-3xl mb-10"
          >
            <p className="text-sm font-semibold text-[#2F8F5B] mb-2">
              {isId ? '01 · Target Pengguna & Konteks Dapur' : '01 · Target Users & Kitchen Context'}
            </p>
            <h2 className="font-display font-bold text-[#14281D] text-[clamp(1.85rem,3.6vw,2.8rem)] leading-tight">
              {isId ? 'Dirancang untuk perencana menu dan ' : 'Built for Indonesian planners and '}
              <span className="font-editorial text-[#2F8F5B]">
                {isId ? 'juru masak harian yang sibuk.' : 'hands-busy daily cooks.'}
              </span>
            </h2>
            <p className="text-base text-[#52606D] mt-2.5">
              {isId
                ? 'Berdasarkan analisis 82 diskusi alergi orang tua (Halls dkk., 2018), dua persona yang kontras membentuk satu antarmuka dua lapis.'
                : 'Informed by 82 parent allergy discussions (Halls et al., 2018), two contrasting personas shape one dual-layer interface.'}
            </p>
          </motion.div>

          {/* Persona Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-7 mb-10">
            {personas.map((persona, idx) => (
              <motion.article
                key={persona.id}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.45, delay: idx * 0.08, ease: [0.16, 1, 0.3, 1] }}
                whileHover={{ y: -3 }}
                className="bg-white rounded-[28px] border border-[#1F2933]/10 overflow-hidden flex flex-col sm:flex-row items-stretch shadow-sm"
              >
                <div className="sm:w-2/5 shrink-0">
                  <FoodPhoto
                    src={persona.photo.url}
                    alt={persona.photo.alt}
                    aspectClass="aspect-[4/3] sm:aspect-auto sm:h-full"
                  />
                </div>
                <div className="p-6 flex flex-col justify-between gap-4 sm:w-3/5">
                  <div>
                    <p className="text-xs font-medium text-[#52606D] mb-1">
                      {persona.role} <span aria-hidden="true">·</span>{' '}
                      {isId
                        ? persona.aiLiteracy === 'High AI Literacy'
                          ? 'Literasi AI Tinggi'
                          : 'Literasi Digital & AI Pemula'
                        : persona.aiLiteracy}
                    </p>
                    <h3 className="font-display text-2xl font-bold text-[#14281D]">
                      {persona.name}, {persona.age}
                    </h3>
                    <p className="text-xs font-medium text-[#2F8F5B] mt-1">
                      {persona.household} <span aria-hidden="true">·</span> {persona.allergyContext}
                    </p>

                    <div className="mt-3.5 space-y-2 text-sm text-[#52606D]">
                      <p>
                        <strong className="text-[#1F2933] font-semibold">
                          {isId ? 'Tujuan:' : 'Goal:'}
                        </strong>{' '}
                        {persona.goal}
                      </p>
                      <p>
                        <strong className="text-[#1F2933] font-semibold">
                          {isId ? 'Hambatan:' : 'Pain point:'}
                        </strong>{' '}
                        {persona.obstacle}
                      </p>
                      <p>
                        <strong className="text-[#1F2933] font-semibold">
                          {isId ? 'Lapisan UI:' : 'UI layer:'}
                        </strong>{' '}
                        {persona.designImplication}
                      </p>
                    </div>
                  </div>

                  <blockquote className="text-sm italic text-[#14281D] pt-3 border-t border-[#1F2933]/10">
                    {persona.quote}
                  </blockquote>
                </div>
              </motion.article>
            ))}
          </div>

          {/* Compact Kitchen Constraints Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {constraints.map((item, idx) => (
              <motion.div
                key={item.condition}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.4, delay: idx * 0.05, ease: [0.16, 1, 0.3, 1] }}
                className="bg-white rounded-2xl p-5 border border-[#1F2933]/10"
              >
                <p className="text-xs font-semibold text-[#FF8A3D] mb-1">
                  {isId ? 'Realitas Dapur' : 'Kitchen Reality'}
                </p>
                <p className="text-sm font-bold text-[#1F2933] mb-2">{item.condition}</p>
                <p className="text-xs font-medium text-[#2F8F5B]">{item.mbgDecision}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. SOLUTIONS SECTION */}
      <section
        id="solutions"
        className="relative py-16 sm:py-20 border-t border-[#1F2933]/10 overflow-hidden"
      >
        {/* Floating Food Medallion (Visible lg+) */}
        <motion.div
          aria-hidden="true"
          animate={{ y: [0, 14, 0], rotate: [0, -5, 0] }}
          transition={{ duration: 6.2, repeat: Infinity, ease: 'easeInOut' }}
          className="hidden lg:block absolute top-12 right-10 w-24 h-24 rounded-2xl overflow-hidden border-4 border-white shadow-xl pointer-events-none"
        >
          <FoodPhoto src={FOOD_PHOTOS.nasiGoreng.url} alt="" aspectClass="w-full h-full" />
        </motion.div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10 relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-3xl"
          >
            <p className="text-sm font-semibold text-[#FF8A3D] mb-2">
              {isId ? '02 · Solusi MBG' : '02 · The MBG Solution'}
            </p>
            <h2 className="font-display font-bold text-[#14281D] text-[clamp(1.85rem,3.6vw,2.8rem)] leading-tight">
              {isId ? 'Meal Builder menyusun gizi seimbang. ' : 'Meal Builder composes balance. '}
              <span className="font-editorial text-[#FF8A3D]">
                {isId ? 'Guardian menangkap risiko tersembunyi.' : 'Guardian catches hidden risk.'}
              </span>
            </h2>
            <p className="text-base text-[#52606D] mt-2.5">
              {isId ? (
                <>
                  Bumbu Indonesia seperti{' '}
                  <span className="font-mono text-sm text-[#1F2933]">kecap manis</span>,{' '}
                  <span className="font-mono text-sm text-[#1F2933]">terasi</span>, dan{' '}
                  <span className="font-mono text-sm text-[#1F2933]">bumbu pecel</span> menyebabkan{' '}
                  <span className="font-semibold text-[#C83E3B]">16 / 30</span> kegagalan senyap pada pencocokan kata biasa—sehingga MBG memadukan aturan deterministik dengan tinjauan Human-in-the-Loop.
                </>
              ) : (
                <>
                  Indonesian sauces like{' '}
                  <span className="font-mono text-sm text-[#1F2933]">kecap manis</span>,{' '}
                  <span className="font-mono text-sm text-[#1F2933]">terasi</span>, and{' '}
                  <span className="font-mono text-sm text-[#1F2933]">bumbu pecel</span> caused{' '}
                  <span className="font-semibold text-[#C83E3B]">16 / 30</span> silent misses in plain matching—so MBG pairs deterministic matching with Human-in-the-Loop review.
                </>
              )}
            </p>
          </motion.div>

          {/* Two Core Product Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-7">
            <motion.article
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              whileHover={{ y: -3 }}
              className="bg-white rounded-[28px] p-6 sm:p-7 border border-[#1F2933]/10 flex flex-col justify-between gap-5 shadow-sm"
            >
              <div>
                <div className="flex items-center justify-between gap-4 mb-4">
                  <div className="w-11 h-11 rounded-2xl bg-[#2F8F5B]/10 text-[#2F8F5B] flex items-center justify-center">
                    <UtensilsCrossed className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <span className="text-xs font-medium text-[#52606D]">
                    {isId ? 'Keseimbangan 5 Kelompok & Kedaluwarsa' : '5-Group Balance & Expiry'}
                  </span>
                </div>
                <h3 className="font-display text-2xl font-bold text-[#14281D] mb-2">
                  Meal Builder
                </h3>
                <p className="text-sm sm:text-base text-[#52606D] leading-relaxed mb-4">
                  {isId
                    ? 'Menyusun hidangan seimbang mencakup makanan pokok, protein, sayur, buah, dan minuman sambil memprioritaskan bahan dengan tanggal kedaluwarsa tercetak atau perkiraan yang paling dekat.'
                    : 'Assembles balanced meals across staples, protein, vegetables, fruit, and drink while prioritising ingredients with approaching printed or estimated expiry dates.'}
                </p>
                <ul className="space-y-2 text-sm text-[#1F2933]">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#2F8F5B] shrink-0" aria-hidden="true" />
                    <span>
                      {isId
                        ? 'Meter cakupan piring visual + rekomendasi resep sehat yang aman'
                        : 'Visual plate coverage meter + safe healthy recipe suggestions'}
                    </span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#2F8F5B] shrink-0" aria-hidden="true" />
                    <span>
                      {isId
                        ? 'Label eksplisit antara tanggal tercetak vs. perkiraan masa simpan'
                        : 'Explicit printed vs. estimated (perkiraan) shelf-life labels'}
                    </span>
                  </li>
                </ul>
              </div>

              <FoodPhoto
                src={FOOD_PHOTOS.broccoliProteinBowl.url}
                alt={FOOD_PHOTOS.broccoliProteinBowl.alt}
                aspectClass="aspect-[16/9] rounded-2xl"
              />
            </motion.article>

            <motion.article
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.45, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
              whileHover={{ y: -3 }}
              className="bg-white rounded-[28px] p-6 sm:p-7 border border-[#1F2933]/10 flex flex-col justify-between gap-5 shadow-sm"
            >
              <div>
                <div className="flex items-center justify-between gap-4 mb-4">
                  <div className="w-11 h-11 rounded-2xl bg-[#FF8A3D]/15 text-[#FF8A3D] flex items-center justify-center">
                    <ShieldCheck className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <span className="text-xs font-medium text-[#52606D]">
                    {isId ? 'Penjaga Prediktif & Suara' : 'Predictive Guard & Voice Net'}
                  </span>
                </div>
                <h3 className="font-display text-2xl font-bold text-[#14281D] mb-2">
                  Guardian
                </h3>
                <p className="text-sm sm:text-base text-[#52606D] leading-relaxed mb-4">
                  {isId
                    ? 'Menampilkan setiap saus olahan, ejaan tidak baku, atau istilah daerah ke dalam antrean tinjauan 3-status—serta membacakan peringatan berhenti satu bahan di dekat kompor.'
                    : 'Surfaces every processed sauce, fuzzy spelling, or regional term in a 3-state review queue—and delivers spoken single-ingredient stop alerts at the stove.'}
                </p>
                <ul className="space-y-2 text-sm text-[#1F2933]">
                  <li className="flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-[#FF8A3D] shrink-0" aria-hidden="true" />
                    <span>
                      {isId
                        ? 'Aman · Perlu dicek · Mengandung [alergen] dengan 4 aksi HITL'
                        : 'Clear · Needs review · Contains [allergen] with 4 HITL actions'}
                    </span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Volume2 className="w-4 h-4 text-[#2F8F5B] shrink-0" aria-hidden="true" />
                    <span>
                      {isId
                        ? 'Mode Masak bebas tangan + pencarian sumber terbuka Gemini opsional'
                        : 'Hands-free Cooking Mode + optional Gemini open-source lookup'}
                    </span>
                  </li>
                </ul>
              </div>

              <FoodPhoto
                src={FOOD_PHOTOS.microgreenPlate.url}
                alt={FOOD_PHOTOS.microgreenPlate.alt}
                aspectClass="aspect-[16/9] rounded-2xl"
              />
            </motion.article>
          </div>

          {/* Dark Forest Architecture & UU PDP Highlight */}
          <div className="bg-[#14281D] text-white rounded-[28px] p-6 sm:p-8 lg:p-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              <div className="lg:col-span-7 space-y-3">
                <p className="text-xs font-semibold text-[#FFD166]">
                  {isId
                    ? 'Arsitektur Utamakan Privasi · UU PDP Indonesia No. 27 Tahun 2022'
                    : 'Privacy-First Architecture · Indonesia UU PDP Law No. 27/2022'}
                </p>
                <h3 className="font-display text-2xl font-bold text-white leading-tight">
                  {isId
                    ? 'Aturan keamanan deterministik di perangkat, dibantu kolaborasi Gemini & YouTube.'
                    : 'Deterministic on-device safety rules, assisted by Gemini & YouTube collaboration.'}
                </h3>
                <p className="text-sm text-white/80 leading-relaxed">
                  {isId
                    ? 'Pencocokan alergi inti menjaga data kesehatan keluarga tetap lokal di perangkat dan bekerja luring di dapur—sementara pencarian sumber terbuka Gemini dan video tutorial memasak membantu pengguna memeriksa bahan baru serta menemukan hidangan aman berikutnya.'
                    : 'Core allergy matching keeps sensitive family health data local on the device and works offline in the kitchen—while optional Gemini Search grounding and cooking video tutorials help cooks verify unfamiliar items and discover safe next meals.'}
                </p>
              </div>
              <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="rounded-2xl bg-white/10 border border-white/15 p-4">
                  <Lock className="w-4 h-4 text-[#FFD166] mb-2" aria-hidden="true" />
                  <p className="text-sm font-bold text-white">
                    {isId ? 'Penyimpanan Kesehatan Lokal' : 'Local Health Store'}
                  </p>
                  <p className="text-xs text-white/75 mt-1">
                    {isId
                      ? 'JSON alergi keluarga tetap di perangkat sesuai UU PDP Pasal 4(2).'
                      : 'Family allergy JSON stays on-device per UU PDP Art. 4(2).'}
                  </p>
                </div>
                <div className="rounded-2xl bg-white/10 border border-white/15 p-4">
                  <Cpu className="w-4 h-4 text-[#7CE0A8] mb-2" aria-hidden="true" />
                  <p className="text-sm font-bold text-white">
                    {isId ? 'Ditahan Secara Default' : 'Held by Default'}
                  </p>
                  <p className="text-xs text-white/75 mt-1">
                    {isId
                      ? 'Bahan belum diverifikasi tetap di Perlu Dicek—diam tidak berarti aman.'
                      : 'Unverified items stay in Needs Review—silence never means safe.'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. PROTOTYPE SHOWCASE (S1–S4 MOBILE FLOW) */}
      <section
        id="prototype"
        className="relative py-16 sm:py-20 border-t border-[#1F2933]/10 overflow-hidden"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-white rounded-[28px] border border-[#1F2933]/10 p-6 sm:p-8 lg:p-10 shadow-sm">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-6 space-y-5">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#2F8F5B]">
                  <Smartphone className="w-4 h-4" aria-hidden="true" />
                  <span>{isId ? '03 · Prototipe Seluler (S1–S4)' : '03 · Mobile Prototype (S1–S4)'}</span>
                </div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#14281D] leading-tight">
                  {isId ? 'Dari perencanaan mingguan ke ' : 'From weekly planning to '}
                  <span className="font-editorial text-[#2F8F5B]">
                    {isId ? 'penjaga suara di dekat kompor' : 'stove-side voice guard'}
                  </span>{' '}
                  {isId ? 'dalam empat layar.' : 'in four screens.'}
                </h2>
                <p className="text-sm sm:text-base text-[#52606D] leading-relaxed">
                  {isId
                    ? 'Pratinjau alur seluler S1–S4 kami di bawah, lalu gulir ke demo interaktif langsung untuk menguji alergi kustom, resep sehat, dan tutorial YouTube.'
                    : 'Preview our S1–S4 mobile flow below, then scroll right into the live interactive demo to test custom allergies, healthy recipes, and YouTube tutorials yourself.'}
                </p>

                <div className="space-y-2.5">
                  {screens.map((screen) => {
                    const selected = activeScreen === screen.id;
                    return (
                      <motion.button
                        whileHover={{ x: 4 }}
                        whileTap={{ scale: 0.99 }}
                        key={screen.id}
                        type="button"
                        onClick={() => setActiveScreen(screen.id)}
                        className={`w-full text-left p-4 rounded-2xl border transition-colors cursor-pointer ${
                          selected
                            ? 'bg-[#14281D] text-white border-[#14281D] shadow-md'
                            : 'bg-[#FFF8F0] text-[#1F2933] border-[#1F2933]/10 hover:bg-[#F5EDE1]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-display font-bold text-sm sm:text-base">
                            {screen.title}
                          </span>
                          <span
                            className={`text-xs font-medium ${
                              selected ? 'text-[#FFD166]' : 'text-[#52606D]'
                            }`}
                          >
                            {screen.moment}
                          </span>
                        </div>
                        <p
                          className={`text-xs sm:text-sm mt-1.5 leading-relaxed ${
                            selected ? 'text-white/80' : 'text-[#52606D]'
                          }`}
                        >
                          {screen.caption}
                        </p>
                      </motion.button>
                    );
                  })}
                </div>

                <div className="pt-1">
                  <motion.button
                    whileHover={{ y: -2, scale: 1.02 }}
                    whileTap={{ scale: 0.97 }}
                    type="button"
                    onClick={() => onNavigate('demo')}
                    className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#FF8A3D] text-[#1F2933] font-bold text-sm inline-flex items-center gap-2 hover:bg-[#ff9c5c] transition-colors cursor-pointer shadow-sm"
                  >
                    <span>
                      {isId ? 'Lompat ke Demo Interaktif' : 'Jump to Interactive Live Demo'}
                    </span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </motion.button>
                </div>
              </div>

              {/* Animated Interactive Phone Mockup Frame */}
              <div className="lg:col-span-6 flex justify-center relative py-4">
                {/* Floating Food Medallions Orbiting Phone */}
                <motion.div
                  aria-hidden="true"
                  animate={{ y: [0, -14, 0], rotate: [-3, 3, -3] }}
                  transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut' }}
                  className="hidden sm:block absolute -top-2 right-6 w-20 h-20 rounded-full overflow-hidden border-4 border-white shadow-lg pointer-events-none z-20"
                >
                  <FoodPhoto src={FOOD_PHOTOS.salmonRiceGreens.url} alt="" aspectClass="w-full h-full" />
                </motion.div>

                <motion.div
                  aria-hidden="true"
                  animate={{ y: [0, 12, 0], rotate: [2, -4, 2] }}
                  transition={{ duration: 6.4, repeat: Infinity, ease: 'easeInOut', delay: 0.5 }}
                  className="hidden sm:block absolute bottom-4 left-4 w-20 h-20 rounded-2xl overflow-hidden border-4 border-white shadow-lg pointer-events-none z-20"
                >
                  <FoodPhoto src={FOOD_PHOTOS.tropicalFruit.url} alt="" aspectClass="w-full h-full" />
                </motion.div>

                <motion.div
                  animate={{ y: [0, -5, 0] }}
                  transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
                  className="w-full max-w-[340px] rounded-[36px] border-[6px] border-[#1F2933] bg-[#FFF8F0] p-4 shadow-xl relative z-10"
                >
                  <div className="w-20 h-1.5 bg-[#1F2933]/20 rounded-full mx-auto mb-4" />

                  <AnimatePresence mode="wait">
                    <motion.div
                      key={`${activeScreen}-${lang}`}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      transition={{ duration: 0.22 }}
                    >
                      {activeScreen === 'S1' && (
                        <div className="space-y-3">
                          <div className="flex items-center justify-between text-xs font-bold text-[#14281D]">
                            <span>{isId ? 'Saran Menu Mingguan' : 'Weekly Suggested Menu'}</span>
                            <span className="text-[#B84A00]">
                              {isId ? '2 belum dicek' : '2 not checked'}
                            </span>
                          </div>
                          <div className="bg-white rounded-2xl p-3.5 border border-[#1F2933]/10 space-y-1.5">
                            <p className="text-sm font-bold text-[#14281D]">
                              {isId ? 'Hari 1 · Ikan Bakar & Bayam' : 'Day 1 · Ikan Bakar & Bayam'}
                            </p>
                            <p className="text-xs text-[#2F8F5B] font-semibold">
                              {isId
                                ? 'Aman · Habiskan sayur dalam 2 hari (perkiraan)'
                                : 'Clear · Use greens in 2 days (est.)'}
                            </p>
                          </div>
                          <div className="bg-white rounded-2xl p-3.5 border border-[#FF8A3D]/60 space-y-1.5">
                            <p className="text-sm font-bold text-[#14281D]">
                              {isId ? 'Hari 3 · Pecel Sayur' : 'Day 3 · Pecel Sayur'}
                            </p>
                            <p className="text-xs text-[#B84A00] font-semibold">
                              {isId
                                ? 'Perlu dicek · Bumbu pecel instan'
                                : 'Needs review · Instant pecel sauce'}
                            </p>
                          </div>
                          <div className="bg-[#FFF5F5] rounded-2xl p-3.5 border border-[#C83E3B]/40 space-y-1.5">
                            <p className="text-sm font-bold text-[#14281D]">
                              {isId ? 'Hari 4 · Sambal Terasi' : 'Day 4 · Sambal Terasi'}
                            </p>
                            <p className="text-xs text-[#C83E3B] font-semibold">
                              {isId
                                ? 'Mengandung Udang · Profil cucu'
                                : 'Contains Shrimp · Grandchild profile'}
                            </p>
                          </div>
                        </div>
                      )}

                      {activeScreen === 'S2' && (
                        <div className="space-y-3">
                          <div className="rounded-xl bg-[#FF8A3D] text-[#1F2933] px-3 py-2 text-sm font-bold">
                            {isId ? 'Perlu dicek' : 'Needs review'}
                          </div>
                          <div className="bg-white rounded-2xl p-4 border border-[#1F2933]/10 space-y-1.5 text-xs text-[#1F2933]">
                            <p className="font-bold text-sm">
                              {isId ? 'Pecel sayur · Hari 3' : 'Vegetable pecel · Day 3'}
                            </p>
                            <p>{isId ? 'Bahan: bumbu pecel instan' : 'Ingredient: instant pecel sauce'}</p>
                            <p>{isId ? 'Dibaca sebagai: saus pecel?' : 'Read as: pecel sauce?'}</p>
                            <p className="text-[#C83E3B] font-semibold">
                              {isId ? 'Alergi: kacang tanah (anak)' : 'Allergy: peanut (child)'}
                            </p>
                            <p>
                              {isId
                                ? 'Alasan: produk olahan, cek label kemasan'
                                : 'Reason: processed, check label'}
                            </p>
                            <p className="text-[#52606D]">
                              {isId ? 'Tanggal: perkiraan (tidak tercetak)' : 'Date: estimated (not printed)'}
                            </p>
                          </div>
                          <div className="grid grid-cols-1 gap-2">
                            <div className="py-2.5 rounded-xl bg-[#2F8F5B] text-white text-center text-xs font-bold">
                              {isId ? 'Konfirmasi' : 'Confirm'}
                            </div>
                            <div className="py-2.5 rounded-xl bg-[#E6EFE9] text-[#14281D] text-center text-xs font-bold">
                              {isId ? 'Ganti bahan' : 'Swap ingredient'}
                            </div>
                            <div className="py-2.5 rounded-xl bg-[#FDECEA] text-[#C83E3B] text-center text-xs font-bold">
                              {isId ? 'Tolak resep' : 'Reject recipe'}
                            </div>
                            <div className="py-2.5 rounded-xl bg-[#EAECEF] text-[#1F2933] text-center text-xs font-bold">
                              {isId ? 'Tanya keluarga' : 'Ask family'}
                            </div>
                          </div>
                        </div>
                      )}

                      {activeScreen === 'S3' && (
                        <div className="space-y-3">
                          <div className="flex items-center justify-between">
                            <span className="text-sm font-bold text-[#14281D]">
                              {isId ? 'Menu Akhir & Belanja' : 'Final Menu & List'}
                            </span>
                            <span className="text-xs font-bold text-[#2F8F5B] underline">
                              {isId ? 'Urungkan' : 'Undo'}
                            </span>
                          </div>
                          <div className="bg-white rounded-2xl p-3.5 border border-[#2F8F5B]/30 space-y-1.5">
                            <p className="text-sm font-bold text-[#14281D]">
                              {isId ? 'Hari 1 · Ikan Bakar & Bayam' : 'Day 1 · Ikan Bakar & Bayam'}
                            </p>
                            <p className="text-xs text-[#2F8F5B] font-semibold">
                              {isId
                                ? 'Dikonfirmasi Dina · Dicek otomatis'
                                : 'Confirmed by Dina · Auto-checked'}
                            </p>
                          </div>
                          <div className="bg-white rounded-2xl p-3.5 border border-[#2F8F5B]/30 space-y-1.5">
                            <p className="text-sm font-bold text-[#14281D]">
                              {isId ? 'Hari 3 · Pecel (Ganti Wijen)' : 'Day 3 · Pecel (Sesame Swap)'}
                            </p>
                            <p className="text-xs text-[#2F8F5B] font-semibold">
                              {isId
                                ? 'Dikonfirmasi Dina · Label sudah dicek'
                                : 'Confirmed by Dina · Label checked'}
                            </p>
                          </div>
                          <div className="bg-white rounded-2xl p-3.5 border border-[#1F2933]/10 text-xs text-[#52606D]">
                            {isId
                              ? 'Daftar belanja diperbarui otomatis (3 bahan siap).'
                              : 'Shopping list updated automatically (3 items ready).'}
                          </div>
                        </div>
                      )}

                      {activeScreen === 'S4' && (
                        <div className="space-y-3">
                          <p className="text-xs font-semibold text-[#52606D] text-center">
                            {isId ? 'Memasak: langkah 3 dari 6' : 'Cooking: step 3 of 6'}
                          </p>
                          <div className="rounded-2xl bg-[#C83E3B] text-white py-3 text-center font-display text-2xl font-extrabold tracking-wide">
                            {isId ? 'BERHENTI' : 'STOP'}
                          </div>
                          <div className="bg-white rounded-2xl p-4 border border-[#1F2933]/10 space-y-2">
                            <p className="text-base font-bold text-[#14281D] leading-snug">
                              {isId
                                ? 'Terasi mengandung udang. Ada anggota keluarga yang alergi.'
                                : 'Shrimp paste contains shrimp. A family member is allergic.'}
                            </p>
                            <div className="rounded-xl bg-[#FFF5F5] p-3 text-xs font-semibold text-[#C83E3B]">
                              {isId
                                ? 'Dibacakan: “Berhenti. Terasi mengandung udang.”'
                                : 'Read aloud: “Stop. Shrimp paste contains shrimp.”'}
                            </div>
                          </div>
                          <div className="grid grid-cols-1 gap-2">
                            <div className="py-3 rounded-xl bg-[#C83E3B] text-white text-center text-sm font-bold">
                              {isId ? 'Berhenti & Ganti Bahan' : 'Stop & Swap'}
                            </div>
                            <div className="py-3 rounded-xl bg-[#2F8F5B] text-white text-center text-sm font-bold">
                              {isId ? 'Lanjut Langkah Berikutnya' : 'Continue Next Step'}
                            </div>
                          </div>
                          <p className="text-center text-xs text-[#52606D]">
                            {isId ? 'atau ucapkan: berhenti / lanjut.' : 'or say: stop / continue.'}
                          </p>
                        </div>
                      )}
                    </motion.div>
                  </AnimatePresence>
                </motion.div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
