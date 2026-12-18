import { useState, useEffect } from 'react';
import { FileSpreadsheet } from 'lucide-react';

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
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#071529] via-[#0B1F3A] to-[#143159] text-[#DCE6F4] p-6 ${className}`}
      >
        <FileSpreadsheet className="w-8 h-8 opacity-60 mb-2" aria-hidden="true" />
        <span className="font-headline font-semibold text-lg tracking-wide opacity-85">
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
