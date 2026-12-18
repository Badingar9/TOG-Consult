import { useState, useEffect } from 'react';
import { BRAND_ASSETS } from '../data/siteContent';

interface SafeImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
  eager?: boolean;
}

export function SafeImage({
  src,
  alt,
  className = '',
  fallbackTitle = 'TOG Consult',
  eager = false,
}: SafeImageProps) {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [src]);

  if (hasError) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#071529] via-[#0B1F3A] to-[#143159] text-[#DCE6F4] p-6 gap-2 ${className}`}
      >
        <img
          src={BRAND_ASSETS.logoMark}
          alt=""
          aria-hidden="true"
          className="w-12 h-12 object-contain opacity-90"
        />
        <span className="font-headline font-semibold text-base tracking-wide opacity-90">
          {fallbackTitle}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={eager ? 'eager' : 'lazy'}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={className}
    />
  );
}
