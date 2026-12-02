import { CheckCircle2, Clock3 } from 'lucide-react';
import { motion } from 'motion/react';
import { useLanguage } from '../context/LanguageContext';
import {
  FOOD_PHOTOS,
  getCourseMetadata,
  getProgressItems,
  getTeamMembers,
  getUsabilityRequirements,
} from '../data/mbgData';
import { FoodPhoto } from './FoodPhoto';

interface ReportSectionsProps {
  onNavigate: (id: string) => void;
}

export function ReportSections({ onNavigate }: ReportSectionsProps) {
  const { lang } = useLanguage();
  const isId = lang === 'id';
  const progressItems = getProgressItems(lang);
  const usabilityRequirements = getUsabilityRequirements(lang);
  const teamMembers = getTeamMembers(lang);
  const courseMetadata = getCourseMetadata(lang);

  const statusLabel = (status: 'Done' | 'In Progress' | 'Next') => {
    if (!isId) return status;
    if (status === 'Done') return 'Selesai';
    if (status === 'In Progress') return 'Sedang Berjalan';
    return 'Berikutnya';
  };

  return (
    <>
      {/* 6. PROGRESS REPORT A (WEEK 11) */}
      <section
        id="progress"
        className="relative py-16 sm:py-20 border-t border-[#1F2933]/10 overflow-hidden"
      >
        <motion.div
          aria-hidden="true"
          animate={{ y: [0, -14, 0], rotate: [0, 5, 0] }}
          transition={{ duration: 6.4, repeat: Infinity, ease: 'easeInOut' }}
          className="hidden lg:block absolute top-12 right-10 w-24 h-24 rounded-full overflow-hidden border-4 border-white shadow-xl pointer-events-none"
        >
          <FoodPhoto src={FOOD_PHOTOS.tropicalFruit.url} alt="" aspectClass="w-full h-full" />
        </motion.div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10 relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-3xl"
          >
            <p className="text-sm font-semibold text-[#2F8F5B] mb-2">
              {isId ? '05 · Laporan Progres A (Minggu 11)' : '05 · Progress Report A (Week 11)'}
            </p>
            <h2 className="font-display font-bold text-[#14281D] text-[clamp(1.85rem,3.6vw,2.8rem)] leading-tight">
              <span className="font-editorial text-[#2F8F5B]">
                {isId ? 'Pelacak kesiapan peluncuran' : 'Launch readiness'}
              </span>{' '}
              {isId
                ? 'dan target Lokakarya Pengujian berikutnya.'
                : 'tracker and next Testing Workshop targets.'}
            </h2>
            <p className="text-base text-[#52606D] mt-2.5">
              {isId
                ? 'Riset, pengujian batas kapabilitas, dan alur prototipe interaktif sudah selesai dibangun. Hasil Lokakarya Pengujian yang belum diukur tetap ditandai sebagai target.'
                : 'Research, capability envelope testing, and interactive prototype flows are built. Unmeasured Testing Workshop outcomes stay clearly marked as pending targets.'}
            </p>
          </motion.div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7">
            {/* Milestone Checklist & Progress Bars */}
            <div className="lg:col-span-7 bg-white rounded-[28px] border border-[#1F2933]/10 p-6 sm:p-7 space-y-4 shadow-sm">
              <h3 className="font-display text-xl font-bold text-[#14281D]">
                {isId ? 'Status Luaran Proyek' : 'Deliverable Status'}
              </h3>
              <ul className="space-y-4">
                {progressItems.map((item) => (
                  <li
                    key={item.task}
                    className="space-y-1.5 pb-3.5 border-b border-[#1F2933]/10 last:border-b-0 last:pb-0"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-sm text-[#14281D] flex items-center gap-2">
                        {item.status === 'Done' ? (
                          <CheckCircle2 className="w-4 h-4 text-[#2F8F5B] shrink-0" aria-hidden="true" />
                        ) : (
                          <Clock3 className="w-4 h-4 text-[#FF8A3D] shrink-0" aria-hidden="true" />
                        )}
                        {item.task}
                      </span>
                      <span
                        className={`font-mono tabular-nums text-xs font-semibold ${
                          item.status === 'Done'
                            ? 'text-[#2F8F5B]'
                            : item.status === 'In Progress'
                            ? 'text-[#B84A00]'
                            : 'text-[#52606D]'
                        }`}
                      >
                        {statusLabel(item.status)} · {item.percent}%
                      </span>
                    </div>
                    <p className="text-xs text-[#52606D]">{item.detail}</p>
                    <div className="h-2.5 w-full rounded-full bg-[#1F2933]/10 overflow-hidden">
                      <motion.div
                        initial={{ scaleX: 0 }}
                        whileInView={{ scaleX: 1 }}
                        viewport={{ once: true, amount: 0.2 }}
                        transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
                        className={`h-full rounded-full origin-left ${
                          item.status === 'Done'
                            ? 'bg-[#2F8F5B]'
                            : item.status === 'In Progress'
                            ? 'bg-[#FF8A3D]'
                            : 'bg-[#52606D]/40'
                        }`}
                        style={{ width: `${item.percent}%` }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            {/* Next Steps & Workshop Plan */}
            <div className="lg:col-span-5 space-y-5">
              <div className="bg-[#14281D] text-white rounded-[28px] p-6 sm:p-7 space-y-3.5">
                <p className="text-xs font-semibold text-[#FFD166]">
                  {isId
                    ? 'Berikutnya · Lokakarya Pengujian (5 Pengguna Proksi)'
                    : 'Next · Testing Workshop (5 Proxy Users)'}
                </p>
                <h3 className="font-display text-xl font-bold text-white">
                  {isId ? 'Evaluasi Wizard-of-Oz Terdistribusi' : 'Distributed Wizard-of-Oz Evaluation'}
                </h3>
                <ul className="space-y-2 text-xs sm:text-sm text-white/85 leading-relaxed">
                  {isId ? (
                    <>
                      <li>1. 4 mahasiswa memasak di rumah + 1 dewasa 45+ pada Tugas A (perencanaan) &amp; Tugas B (tangan basah di kompor).</li>
                      <li>2. Uji acak W1–W4 (kecap manis, telor ayam, alarm palsu kacang hijau, sisa makanan).</li>
                      <li>
                        3. Catat waktu stopwatch &amp; skor SUS (
                        <span className="font-mono text-[#FFD166]">[XX] / 100</span>).
                      </li>
                    </>
                  ) : (
                    <>
                      <li>1. 4 home-cooking students + 1 adult aged 45+ across Task A (planning) &amp; Task B (wet hands at counter).</li>
                      <li>2. Shuffled W1–W4 probes (kecap manis, telor ayam, kacang hijau false alarm, estimated leftover).</li>
                      <li>
                        3. Record stopwatch timings &amp; SUS score (
                        <span className="font-mono text-[#FFD166]">[XX] / 100</span>).
                      </li>
                    </>
                  )}
                </ul>
              </div>

              <div className="bg-white rounded-[24px] border border-[#1F2933]/10 p-6 space-y-3">
                <h4 className="font-display text-base font-bold text-[#14281D]">
                  {isId
                    ? 'Target Terukur vs. Data Menunggu Uji'
                    : 'Measurable Targets vs. Pending Data'}
                </h4>
                <div className="space-y-3">
                  {usabilityRequirements.map((ur) => (
                    <div
                      key={ur.id}
                      className="pb-2.5 border-b border-[#1F2933]/10 last:border-b-0 last:pb-0"
                    >
                      <div className="flex items-center justify-between text-xs font-semibold">
                        <span className="font-mono text-[#2F8F5B]">{ur.id}</span>
                        <span className="font-mono tabular-nums text-[#B84A00]">
                          {isId ? 'Hasil:' : 'Result:'} {ur.measuredResult}
                        </span>
                      </div>
                      <p className="text-xs text-[#1F2933] font-medium mt-1">{ur.requirement}</p>
                      <p className="text-xs text-[#52606D] mt-0.5">Target: {ur.target}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 7. TEAM & COURSE INFORMATION */}
      <section id="team" className="relative py-16 sm:py-20 border-t border-[#1F2933]/10 overflow-hidden">
        <motion.div
          aria-hidden="true"
          animate={{ y: [0, 12, 0], rotate: [0, -5, 0] }}
          transition={{ duration: 6.8, repeat: Infinity, ease: 'easeInOut' }}
          className="hidden lg:block absolute top-12 right-12 w-20 h-20 rounded-2xl overflow-hidden border-4 border-white shadow-xl pointer-events-none"
        >
          <FoodPhoto src={FOOD_PHOTOS.broccoliProteinBowl.url} alt="" aspectClass="w-full h-full" />
        </motion.div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8 relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          >
            <p className="text-sm font-semibold text-[#2F8F5B] mb-2">
              {isId ? '06 · Tim & Kepenulisan' : '06 · Team & Authorship'}
            </p>
            <h2 className="font-display font-bold text-[#14281D] text-[clamp(1.85rem,3.6vw,2.8rem)] leading-tight">
              {courseMetadata.group}{' '}
              <span className="font-editorial text-[#FF8A3D]">
                {isId ? 'Penyusun' : 'Builders'}
              </span>
            </h2>
            <p className="text-sm sm:text-base text-[#52606D] mt-2">
              {courseMetadata.course} · {isId ? 'Dosen Pengampu:' : 'Lecturer:'} {courseMetadata.lecturer}
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {teamMembers.map((member, idx) => (
              <motion.article
                key={member.npm}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.4, delay: idx * 0.08, ease: [0.16, 1, 0.3, 1] }}
                whileHover={{ y: -3 }}
                className="bg-white rounded-[24px] p-6 border border-[#1F2933]/10 flex flex-col justify-between gap-4 shadow-sm"
              >
                <div className="flex items-center gap-4">
                  <div
                    aria-hidden="true"
                    className="w-14 h-14 rounded-2xl bg-[#14281D] text-[#FFD166] font-display font-bold text-lg flex items-center justify-center shrink-0"
                  >
                    {member.initials}
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-display text-lg font-bold text-[#14281D] leading-snug">
                      {member.name}
                    </h3>
                    <p className="font-mono text-xs text-[#52606D] mt-0.5">
                      NPM {member.npm}
                    </p>
                  </div>
                </div>

                <div className="space-y-1.5 text-sm text-[#52606D]">
                  <p className="font-medium text-[#1F2933]">{member.role}</p>
                  <p className="text-xs">
                    {isId ? 'Tanggung jawab:' : 'Ownership:'} {member.sections}{' '}
                    <span aria-hidden="true">·</span>{' '}
                    <span className="font-mono font-semibold text-[#2F8F5B]">{member.share}</span>
                  </p>
                </div>
              </motion.article>
            ))}
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-[#1F2933]/10 bg-[#14281D] text-white py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="space-y-1">
            <p className="font-display text-lg font-bold text-white">
              Meal Builder &amp; Guardian (MBG)
            </p>
            <p className="text-xs sm:text-sm text-white/75">
              {courseMetadata.course} · {courseMetadata.program}
            </p>
            <p className="text-xs text-white/65">
              {courseMetadata.university} · {courseMetadata.term}
            </p>
          </div>
        </div>
      </footer>
    </>
  );
}
