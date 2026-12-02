import { ReactNode, useEffect, useId, useRef, useState } from 'react';
import { Info, ShieldAlert } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useLanguage } from '../context/LanguageContext';
import { getAllergenDefinition } from '../lib/guardianEngine';

interface AllergenTooltipProps {
  allergen: string;
  children?: ReactNode;
  align?: 'left' | 'center' | 'right';
  placement?: 'top' | 'bottom';
  triggerClassName?: string;
  ariaLabel?: string;
  iconOnly?: boolean;
}

export function AllergenTooltip({
  allergen,
  children,
  align = 'center',
  placement = 'top',
  triggerClassName = '',
  ariaLabel,
  iconOnly = false,
}: AllergenTooltipProps) {
  const [open, setOpen] = useState(false);
  const [pinned, setPinned] = useState(false);
  const containerRef = useRef<HTMLSpanElement | null>(null);
  const tooltipId = useId();
  const { lang } = useLanguage();
  const def = getAllergenDefinition(allergen, lang);

  useEffect(() => {
    if (!open) return;

    const handleOutside = (event: MouseEvent | TouchEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
        setPinned(false);
      }
    };

    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        setPinned(false);
      }
    };

    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside);
    document.addEventListener('keydown', handleKey);

    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  const positionClass =
    align === 'left'
      ? 'left-0'
      : align === 'right'
      ? 'right-0'
      : 'left-1/2 -translate-x-1/2';

  const verticalClass = placement === 'bottom' ? 'top-full mt-2.5' : 'bottom-full mb-2.5';

  const arrowPositionClass =
    align === 'left'
      ? 'left-4'
      : align === 'right'
      ? 'right-4'
      : 'left-1/2 -translate-x-1/2';

  return (
    <span
      ref={containerRef}
      className="relative inline-flex items-center"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => {
        if (!pinned) setOpen(false);
      }}
    >
      <button
        type="button"
        aria-describedby={open ? tooltipId : undefined}
        aria-expanded={open}
        aria-label={
          ariaLabel ??
          (lang === 'id'
            ? `Definisi dan sumber tersembunyi untuk ${def.title}`
            : `Definition and kitchen sources for ${def.title}`)
        }
        onFocus={() => setOpen(true)}
        onBlur={() => {
          if (!pinned) setOpen(false);
        }}
        onClick={(e) => {
          e.stopPropagation();
          setPinned((prev) => {
            const next = !prev;
            setOpen(next);
            return next;
          });
        }}
        className={
          triggerClassName ||
          'inline-flex items-center gap-1 underline decoration-dotted underline-offset-4 hover:opacity-85 transition-opacity cursor-pointer focus-visible:rounded-md'
        }
      >
        {children ?? (
          <>
            <span>{def.title}</span>
            {!iconOnly && <Info className="w-3.5 h-3.5 shrink-0 opacity-80" aria-hidden="true" />}
          </>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            id={tooltipId}
            role="tooltip"
            initial={{ opacity: 0, y: placement === 'bottom' ? -6 : 6, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: placement === 'bottom' ? -4 : 4, scale: 0.96 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className={`absolute ${verticalClass} z-50 w-72 sm:w-80 rounded-2xl bg-[#14281D] text-white p-4 shadow-2xl border border-white/15 text-left pointer-events-auto ${positionClass}`}
          >
            <div className="flex items-start justify-between gap-2 mb-1.5">
              <div>
                <p className="font-display text-sm font-bold text-[#FFD166] leading-snug">
                  {def.title}
                </p>
                <p className="text-[11px] font-mono text-white/70">{def.indonesianTitle}</p>
              </div>
              <ShieldAlert className="w-4 h-4 text-[#FF8A3D] shrink-0 mt-0.5" aria-hidden="true" />
            </div>

            <p className="text-xs text-white/90 leading-relaxed">{def.summary}</p>

            <div className="mt-2.5 pt-2 border-t border-white/15 space-y-1 text-[11px] leading-snug">
              <p className="text-white/80">
                <span className="font-semibold text-[#7CE0A8]">
                  {lang === 'id' ? 'Sumber tersembunyi: ' : 'Hidden sources: '}
                </span>
                {def.hiddenSources}
              </p>
              <p className="text-white/75">
                <span className="font-semibold text-[#FFD166]">
                  {lang === 'id' ? 'Catatan aman: ' : 'Safety note: '}
                </span>
                {def.safetyTip}
              </p>
            </div>

            {/* Arrow Pointer */}
            <span
              aria-hidden="true"
              className={`absolute ${
                placement === 'bottom'
                  ? '-top-1.5 border-l border-t'
                  : '-bottom-1.5 border-r border-b'
              } w-3 h-3 rotate-45 bg-[#14281D] border-white/15 ${arrowPositionClass}`}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </span>
  );
}
