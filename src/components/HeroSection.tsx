import { useRef } from 'react';
import { ArrowRight, CheckCircle2, Globe, ShieldAlert, AlertTriangle } from 'lucide-react';
import { motion, useScroll, useTransform } from 'motion/react';
import { useLanguage } from '../context/LanguageContext';
import { FOOD_PHOTOS } from '../data/mbgData';
import { FoodPhoto } from './FoodPhoto';

interface HeroSectionProps {
  onNavigate: (id: string) => void;
}

const MARQUEE_DISHES = [
  {
    photo: FOOD_PHOTOS.steamedWhiteRice,
    title: 'Nasi Putih Hangat',
    tagEn: 'Clear · Staple Grain',
    tagId: 'Aman · Makanan Pokok',
  },
  {
    photo: FOOD_PHOTOS.pecelPeanutSauce,
    title: 'Gado-Gado / Pecel Peanut',
    tagEn: 'Review Peanut Label',
    tagId: 'Cek Label Kacang Tanah',
  },
  {
    photo: FOOD_PHOTOS.nasiGoreng,
    title: 'Nasi Goreng Rumahan',
    tagEn: 'Review Kecap & Terasi',
    tagId: 'Cek Kecap & Terasi',
  },
  {
    photo: FOOD_PHOTOS.grilledFish,
    title: 'Ikan Kakap Panggang',
    tagEn: 'Clear · Est. 2 Days',
    tagId: 'Aman · Perkiraan 2 Hari',
  },
  {
    photo: FOOD_PHOTOS.spinachGreens,
    title: 'Brokoli Kukus',
    tagEn: 'Clear · Fresh Greens',
    tagId: 'Aman · Sayur Segar',
  },
  {
    photo: FOOD_PHOTOS.boiledEgg,
    title: 'Telor Ayam (Telur)',
    tagEn: 'Spelling Variant Match',
    tagId: 'Cocok Varian Ejaan',
  },
  {
    photo: FOOD_PHOTOS.sweetSoySauce,
    title: 'Kecap Manis (Kedelai/Gandum)',
    tagEn: 'Hidden Compound Check',
    tagId: 'Cek Bahan Tersembunyi',
  },
  {
    photo: FOOD_PHOTOS.shrimpChiliPaste,
    title: 'Sambal Terasi (Udang)',
    tagEn: 'Contains Shellfish',
    tagId: 'Mengandung Udang/Kerang',
  },
  {
    photo: FOOD_PHOTOS.tropicalFruit,
    title: 'Buah Tropis Potong Segar',
    tagEn: 'Fresh Fruit · Est. Date',
    tagId: 'Buah Segar · Perkiraan Tanggal',
  },
  {
    photo: FOOD_PHOTOS.mungBeans,
    title: 'Kacang Hijau Control',
    tagEn: 'Safe · Non-Peanut',
    tagId: 'Aman · Bukan Kacang Tanah',
  },
  {
    photo: FOOD_PHOTOS.infusedWater,
    title: 'Air Putih / Infused Lemon',
    tagEn: 'Clear · Hydration',
    tagId: 'Aman · Hidrasi',
  },
];

export function HeroSection({ onNavigate }: HeroSectionProps) {
  const { lang, setLang } = useLanguage();
  const isId = lang === 'id';
  const heroRef = useRef<HTMLElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });

  const floatParallaxUp = useTransform(scrollYProgress, [0, 1], [0, -70]);
  const floatParallaxDown = useTransform(scrollYProgress, [0, 1], [0, 55]);
  const plateScale = useTransform(scrollYProgress, [0, 1], [1, 0.95]);

  return (
    <section
      ref={heroRef}
      id="home"
      className="hero-shell relative flex flex-col justify-between pt-24 pb-8 sm:pt-28 sm:pb-10 overflow-hidden"
    >
      {/* Ambient Animated Culinary Aura */}
      <motion.div
        aria-hidden="true"
        animate={{ scale: [1, 1.08, 1], opacity: [0.45, 0.7, 0.45] }}
        transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute -top-24 right-[-8%] w-[460px] h-[460px] rounded-full bg-gradient-to-br from-[#FFD166]/35 via-[#FF8A3D]/20 to-[#2F8F5B]/15 blur-3xl"
      />
      <motion.div
        aria-hidden="true"
        animate={{ scale: [1, 1.12, 1], opacity: [0.35, 0.55, 0.35] }}
        transition={{ duration: 11, repeat: Infinity, ease: 'easeInOut', delay: 1.2 }}
        className="pointer-events-none absolute bottom-12 -left-24 w-[360px] h-[360px] rounded-full bg-gradient-to-tr from-[#2F8F5B]/20 via-[#FFD166]/20 to-transparent blur-3xl"
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full relative z-10 my-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Column: Launch Headline, Editorial Typography & CTAs */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6 space-y-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <motion.p
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.5, delay: 0.08 }}
                className="text-sm font-medium text-[#2F8F5B] tracking-tight"
              >
                {isId ? (
                  <>
                    Kelompok 8 IMK <span aria-hidden="true" className="mx-1.5 text-[#52606D]">·</span>{' '}
                    Universitas Indonesia{' '}
                    <span aria-hidden="true" className="mx-1.5 text-[#52606D]">·</span> Pratinjau Peluncuran Produk
                  </>
                ) : (
                  <>
                    HCI Group 8 <span aria-hidden="true" className="mx-1.5 text-[#52606D]">·</span>{' '}
                    Universitas Indonesia{' '}
                    <span aria-hidden="true" className="mx-1.5 text-[#52606D]">·</span> Product Launch Preview
                  </>
                )}
              </motion.p>

              <div
                role="group"
                aria-label={isId ? 'Mode Bahasa' : 'Language Mode'}
                className="inline-flex items-center p-0.5 rounded-xl bg-white border border-[#1F2933]/15 shadow-xs"
              >
                <Globe className="w-3.5 h-3.5 text-[#2F8F5B] ml-2 mr-1.5 shrink-0" aria-hidden="true" />
                <button
                  type="button"
                  onClick={() => setLang('en')}
                  aria-pressed={lang === 'en'}
                  className={`min-h-[32px] px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    lang === 'en'
                      ? 'bg-[#14281D] text-white'
                      : 'text-[#52606D] hover:text-[#14281D]'
                  }`}
                >
                  English
                </button>
                <button
                  type="button"
                  onClick={() => setLang('id')}
                  aria-pressed={lang === 'id'}
                  className={`min-h-[32px] px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    lang === 'id'
                      ? 'bg-[#14281D] text-white'
                      : 'text-[#52606D] hover:text-[#14281D]'
                  }`}
                >
                  Indonesia
                </button>
              </div>
            </div>

            <motion.h1
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.14, ease: [0.16, 1, 0.3, 1] }}
              className="font-display font-extrabold tracking-tight text-[#14281D] text-[clamp(2.35rem,5.4vw,4.5rem)] leading-[1.03]"
            >
              {isId ? 'Susun menu lebih sehat.' : 'Build better meals.'}{' '}
              <span className="font-editorial text-[#2F8F5B] block sm:inline">
                {isId ? 'Terjaga oleh desain.' : 'Guarded by design.'}
              </span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.22 }}
              className="text-base sm:text-lg text-[#52606D] max-w-xl leading-relaxed"
            >
              {isId
                ? 'Meal Builder & Guardian (MBG) membantu keluarga Indonesia menyusun bahan dapur sehari-hari menjadi menu mingguan bergizi seimbang—mendeteksi alergen tersembunyi dan risiko kedaluwarsa sebelum mulai memasak.'
                : 'Meal Builder & Guardian (MBG) helps Indonesian households turn everyday pantry ingredients into balanced weekly menus—catching hidden allergens and expiry risks before cooking begins.'}
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.28 }}
              className="flex flex-col sm:flex-row gap-3.5 pt-1"
            >
              <motion.button
                whileHover={{ y: -3, scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
                transition={{ type: 'spring', stiffness: 360, damping: 22 }}
                type="button"
                onClick={() => onNavigate('demo')}
                className="min-h-[48px] px-6 py-3 rounded-2xl bg-[#2F8F5B] text-white font-semibold text-base inline-flex items-center justify-center gap-2 hover:bg-[#257449] transition-colors duration-150 cursor-pointer shadow-md"
              >
                <span>{isId ? 'Coba demo langsung' : 'Try live demo'}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </motion.button>

              <motion.button
                whileHover={{ y: -3, scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
                transition={{ type: 'spring', stiffness: 360, damping: 22 }}
                type="button"
                onClick={() => onNavigate('prototype')}
                className="min-h-[48px] px-6 py-3 rounded-2xl bg-white text-[#1F2933] border border-[#1F2933]/15 font-semibold text-base inline-flex items-center justify-center hover:bg-[#F7EFE4] transition-colors duration-150 cursor-pointer"
              >
                {isId ? 'Lihat layar S1–S4' : 'Explore S1–S4 screens'}
              </motion.button>
            </motion.div>

            <motion.dl
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6, delay: 0.36 }}
              className="grid grid-cols-3 gap-4 pt-6 border-t border-[#1F2933]/10 max-w-lg"
            >
              <div>
                <dt className="text-xs text-[#52606D] font-medium">
                  {isId ? 'Audit pencocokan' : 'Matcher audit'}
                </dt>
                <dd className="font-mono tabular-nums text-lg sm:text-xl font-semibold text-[#14281D] mt-0.5">
                  {isId ? '16 / 30 terlewat' : '16 / 30 caught'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#52606D] font-medium">
                  {isId ? 'Status keamanan' : 'Safety states'}
                </dt>
                <dd className="font-mono tabular-nums text-lg sm:text-xl font-semibold text-[#14281D] mt-0.5">
                  {isId ? '3 status jelas' : '3 explicit'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#52606D] font-medium">
                  {isId ? 'Model privasi' : 'Privacy model'}
                </dt>
                <dd className="font-mono tabular-nums text-lg sm:text-xl font-semibold text-[#14281D] mt-0.5">
                  {isId ? 'Lokal UU PDP' : 'UU PDP local'}
                </dd>
              </div>
            </motion.dl>
          </motion.div>

          {/* Right Column: Kinetic Orbital Food Showcase */}
          <motion.div
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1], delay: 0.12 }}
            style={{ scale: plateScale }}
            className="lg:col-span-6"
          >
            <div className="relative max-w-xl mx-auto lg:max-w-none py-6 sm:px-6">
              {/* Rotating Dashed Orbital Ring Behind Dish */}
              <motion.div
                aria-hidden="true"
                animate={{ rotate: 360 }}
                transition={{ duration: 42, repeat: Infinity, ease: 'linear' }}
                className="hidden sm:block absolute inset-2 rounded-[36px] border-2 border-dashed border-[#2F8F5B]/25 pointer-events-none"
              />

              {/* Primary Hero Food Photography */}
              <motion.div
                whileHover={{ scale: 1.015, rotate: 0.5 }}
                transition={{ type: 'spring', stiffness: 240, damping: 20 }}
                className="relative rounded-[28px] overflow-hidden border border-[#1F2933]/10 bg-white p-3 shadow-lg"
              >
                <FoodPhoto
                  src={FOOD_PHOTOS.heroBowl.url}
                  alt={FOOD_PHOTOS.heroBowl.alt}
                  eager
                  aspectClass="aspect-[4/3] rounded-[20px]"
                />
              </motion.div>

              {/* Floating Fruit Card (Top Left, Scroll Parallax + Hover Spring) */}
              <motion.div
                style={{ y: floatParallaxUp }}
                className="hidden sm:block absolute -top-3 -left-3 z-20"
              >
                <motion.div
                  animate={{ y: [0, -14, 0], rotate: [-1.5, 1.5, -1.5] }}
                  transition={{ duration: 4.8, repeat: Infinity, ease: 'easeInOut' }}
                  whileHover={{ scale: 1.06 }}
                  className="flex items-center gap-3 bg-white border border-[#1F2933]/10 rounded-2xl p-2.5 pr-4 shadow-xl max-w-[260px]"
                >
                  <FoodPhoto
                    src={FOOD_PHOTOS.tropicalFruit.url}
                    alt={FOOD_PHOTOS.tropicalFruit.alt}
                    eager
                    aspectClass="w-14 h-14 rounded-xl shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#1F2933] truncate">
                      {isId ? 'Buah Tropis Segar' : 'Fresh Cut Tropical Fruit'}
                    </p>
                    <p className="text-xs text-[#2F8F5B] font-medium flex items-center gap-1 mt-0.5">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>{isId ? 'Aman · Perkiraan 2 hari lagi' : 'Clear · Est. 2 days left'}</span>
                    </p>
                  </div>
                </motion.div>
              </motion.div>

              {/* Floating Grilled Fish Medallion (Top Right, Visible on sm+) */}
              <motion.div
                style={{ y: floatParallaxDown }}
                className="hidden sm:block absolute top-8 -right-4 z-20"
              >
                <motion.div
                  animate={{ y: [0, 14, 0], rotate: [2, -3, 2], scale: [1, 1.04, 1] }}
                  transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut', delay: 0.4 }}
                  whileHover={{ scale: 1.12, rotate: 6 }}
                  className="w-24 h-24 md:w-28 md:h-28 rounded-full overflow-hidden border-4 border-white shadow-xl"
                >
                  <FoodPhoto
                    src={FOOD_PHOTOS.salmonRiceGreens.url}
                    alt={FOOD_PHOTOS.salmonRiceGreens.alt}
                    eager
                    aspectClass="w-full h-full"
                  />
                </motion.div>
              </motion.div>

              {/* Floating Balanced Bowls Photo (Bottom Left, Visible on sm+) */}
              <motion.div
                style={{ y: floatParallaxUp }}
                className="hidden sm:block absolute -bottom-3 -left-3 z-20"
              >
                <motion.div
                  animate={{ y: [0, -12, 0], rotate: [-3, 2, -3] }}
                  transition={{ duration: 6.2, repeat: Infinity, ease: 'easeInOut', delay: 0.8 }}
                  whileHover={{ scale: 1.12 }}
                  className="w-20 h-20 md:w-24 md:h-24 rounded-2xl overflow-hidden border-4 border-white shadow-xl"
                >
                  <FoodPhoto
                    src={FOOD_PHOTOS.broccoliProteinBowl.url}
                    alt={FOOD_PHOTOS.broccoliProteinBowl.alt}
                    eager
                    aspectClass="w-full h-full"
                  />
                </motion.div>
              </motion.div>

              {/* Floating Nasi Goreng Medallion (Mid Right Bottom) */}
              <motion.div
                style={{ y: floatParallaxDown }}
                className="hidden lg:block absolute bottom-20 -right-7 z-20"
              >
                <motion.div
                  animate={{ y: [0, -11, 0], rotate: [0, 5, 0] }}
                  transition={{ duration: 5.2, repeat: Infinity, ease: 'easeInOut', delay: 1.1 }}
                  whileHover={{ scale: 1.12 }}
                  className="w-20 h-20 rounded-full overflow-hidden border-4 border-white shadow-xl"
                >
                  <FoodPhoto
                    src={FOOD_PHOTOS.nasiGoreng.url}
                    alt={FOOD_PHOTOS.nasiGoreng.alt}
                    eager
                    aspectClass="w-full h-full"
                  />
                </motion.div>
              </motion.div>

              {/* Floating Guardian Live Alert Card (Bottom Right) */}
              <motion.div
                animate={{ y: [0, 10, 0] }}
                transition={{ duration: 5.4, repeat: Infinity, ease: 'easeInOut', delay: 0.2 }}
                whileHover={{ scale: 1.03 }}
                className="mt-4 sm:mt-0 sm:absolute sm:-bottom-5 sm:right-2 z-20 bg-[#14281D] text-white rounded-2xl p-4 shadow-xl border border-white/15 sm:max-w-[310px]"
              >
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[#FF8A3D]/20 text-[#FFD166] flex items-center justify-center shrink-0">
                    <AlertTriangle className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-[#FFD166] flex items-center gap-1.5">
                      <ShieldAlert className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>{isId ? 'Guardian Perlu Dicek' : 'Guardian Needs Review'}</span>
                    </p>
                    <p className="text-sm font-semibold text-white mt-0.5 leading-snug">
                      Bumbu pecel instan
                    </p>
                    <p className="text-xs text-white/80 mt-1 leading-snug">
                      {isId
                        ? 'Produk olahan · Cek label kemasan fisik untuk kacang tanah sebelum memasak.'
                        : 'Processed sauce · Check physical label for peanut before adding.'}
                    </p>
                  </div>
                </div>
              </motion.div>
            </div>
          </motion.div>
        </div>
      </div>

      {/* Kinetic Scrolling Food Marquee Strip */}
      <div className="relative z-10 mt-10 pt-5 border-t border-[#1F2933]/10 marquee-wrapper overflow-hidden">
        <div className="animate-food-marquee gap-4 px-4">
          {[...MARQUEE_DISHES, ...MARQUEE_DISHES].map((item, idx) => (
            <div
              key={`${item.title}-${idx}`}
              className="flex items-center gap-3 bg-white/95 border border-[#1F2933]/10 rounded-2xl p-2 pr-4 shadow-sm shrink-0 hover:border-[#2F8F5B]/50 transition-colors"
            >
              <FoodPhoto
                src={item.photo.url}
                alt={item.photo.alt}
                aspectClass="w-12 h-12 rounded-xl shrink-0"
              />
              <div>
                <p className="font-display text-xs sm:text-sm font-bold text-[#14281D] whitespace-nowrap">
                  {item.title}
                </p>
                <p className="text-xs text-[#2F8F5B] font-medium whitespace-nowrap">
                  {isId ? item.tagId : item.tagEn}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
