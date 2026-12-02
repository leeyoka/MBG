import { useState } from 'react';
import { Utensils } from 'lucide-react';

interface FoodPhotoProps {
  src: string;
  alt: string;
  className?: string;
  eager?: boolean;
  aspectClass?: string;
}

export function FoodPhoto({
  src,
  alt,
  className = '',
  eager = false,
  aspectClass = 'aspect-[4/3]',
}: FoodPhotoProps) {
  const [hasError, setHasError] = useState(false);

  if (hasError || !src) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`relative overflow-hidden bg-gradient-to-br from-[#EFE6D8] via-[#E5EFE7] to-[#F7E3D4] flex flex-col items-center justify-center p-4 text-center ${aspectClass} ${className}`}
      >
        <div className="w-12 h-12 rounded-2xl bg-white/80 border border-[#2F8F5B]/20 flex items-center justify-center text-[#2F8F5B] mb-2">
          <Utensils className="w-6 h-6" aria-hidden="true" />
        </div>
        <span className="text-xs font-medium text-[#1F2933]/80 max-w-[20ch] leading-snug">
          {alt}
        </span>
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden bg-[#EFE6D8] ${aspectClass} ${className}`}>
      <img
        src={src}
        alt={alt}
        loading={eager ? 'eager' : 'lazy'}
        decoding={eager ? 'sync' : 'async'}
        referrerPolicy="no-referrer"
        onError={() => setHasError(true)}
        className="w-full h-full object-cover"
      />
    </div>
  );
}
