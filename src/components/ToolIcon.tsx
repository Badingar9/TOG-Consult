import type { ReactNode } from 'react';

interface ToolIconProps {
  tool: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<ToolIconProps['size']>, string> = {
  sm: 'w-4 h-4 rounded-[4px]',
  md: 'w-7 h-7 rounded-md',
  lg: 'w-10 h-10 rounded-lg',
};

function renderToolSvg(tool: string): {
  label: string;
  svg: ReactNode;
} {
  const key = tool.toLowerCase();

  if (key.includes('excel')) {
    // Recognizable Microsoft Excel layered spreadsheet + X glyph
    return {
      label: 'Icône Microsoft Excel',
      svg: (
        <svg
          viewBox="0 0 32 32"
          fill="none"
          aria-hidden="true"
          className="w-full h-full"
        >
          <rect width="32" height="32" rx="6" fill="#185C37" />
          <rect x="14" y="6" width="12" height="20" rx="1.5" fill="#21A366" />
          <rect x="14" y="6" width="12" height="5" rx="1.5" fill="#33C481" />
          <rect x="14" y="16" width="12" height="5" fill="#107C41" />
          <path d="M20 11v15" stroke="#185C37" strokeWidth="1" opacity="0.55" />
          <rect x="6" y="9" width="14" height="14" rx="2" fill="#107C41" />
          <path
            d="M10.1 19.6 12.1 16l-1.9-3.6h2l1.05 2.22L14.3 12.4h1.9L14.3 16l2 3.6h-2l-1.1-2.3-1.1 2.3h-2Z"
            fill="#FFFFFF"
          />
        </svg>
      ),
    };
  }

  if (key.includes('word')) {
    // Recognizable Microsoft Word layered document + W glyph
    return {
      label: 'Icône Microsoft Word',
      svg: (
        <svg
          viewBox="0 0 32 32"
          fill="none"
          aria-hidden="true"
          className="w-full h-full"
        >
          <rect width="32" height="32" rx="6" fill="#185ABD" />
          <rect x="14" y="6" width="12" height="20" rx="1.5" fill="#2B7CD3" />
          <rect x="14" y="6" width="12" height="5" rx="1.5" fill="#41A5EE" />
          <rect x="14" y="16" width="12" height="5" fill="#103F91" />
          <rect x="6" y="9" width="14" height="14" rx="2" fill="#185ABD" />
          <path
            d="M8.8 12.6h1.65l1.1 4.65 1.15-4.65h1.55l1.15 4.65 1.1-4.65h1.65l-1.9 7h-1.65l-1.12-4.35-1.13 4.35H10.7l-1.9-7Z"
            fill="#FFFFFF"
          />
        </svg>
      ),
    };
  }

  if (key.includes('e-tax') || key.includes('etax')) {
    // Institutional E-Tax portal emblem (deep navy + tax document & check)
    return {
      label: 'Icône E-Tax',
      svg: (
        <svg
          viewBox="0 0 32 32"
          fill="none"
          aria-hidden="true"
          className="w-full h-full"
        >
          <rect width="32" height="32" rx="6" fill="#0B1F3A" />
          <path
            d="M8 9.5A2.5 2.5 0 0 1 10.5 7h11A2.5 2.5 0 0 1 24 9.5v13a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 8 22.5v-13Z"
            fill="#1D4ED8"
            fillOpacity="0.28"
            stroke="#93C5FD"
            strokeWidth="1.5"
          />
          <path
            d="M11.5 13h9M11.5 16.5h6M11.5 20h4"
            stroke="#FFFFFF"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <circle cx="21" cy="20" r="3.5" fill="#22C55E" />
          <path
            d="M19.5 20.1l1 1 2-2"
            stroke="#062615"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      ),
    };
  }

  if (key.includes('i7')) {
    // Sage Comptabilité i7 — Sage green + clear i7 monogram
    return {
      label: 'Icône Sage Comptabilité i7',
      svg: (
        <svg
          viewBox="0 0 32 32"
          fill="none"
          aria-hidden="true"
          className="w-full h-full"
        >
          <rect width="32" height="32" rx="6" fill="#0B2E1B" />
          <rect x="4" y="4" width="24" height="24" rx="4.5" fill="#008A2E" />
          <circle cx="11.2" cy="10.8" r="1.65" fill="#FFFFFF" />
          <rect x="9.7" y="14" width="3" height="8.5" rx="1.2" fill="#FFFFFF" />
          <path
            d="M15.2 12.4h7.5v2.2l-4.2 7.9h-3.1l4.1-7.5h-4.3v-2.6Z"
            fill="#FFFFFF"
          />
        </svg>
      ),
    };
  }

  if (key.includes('paie')) {
    // Sage Paie — teal-emerald badge + payslip sheet with checkmark
    return {
      label: 'Icône Sage Paie',
      svg: (
        <svg
          viewBox="0 0 32 32"
          fill="none"
          aria-hidden="true"
          className="w-full h-full"
        >
          <rect width="32" height="32" rx="6" fill="#0F766E" />
          <rect x="7" y="6" width="14" height="19" rx="2" fill="#FFFFFF" fillOpacity="0.96" />
          <rect x="10" y="10" width="8" height="1.8" rx="0.9" fill="#0F766E" />
          <rect x="10" y="14" width="8" height="1.8" rx="0.9" fill="#5EEAD4" />
          <rect x="10" y="18" width="5" height="1.8" rx="0.9" fill="#5EEAD4" />
          <circle cx="21.5" cy="21" r="5.5" fill="#00D639" />
          <path
            d="M19 21.1 20.7 22.8 24.2 19.3"
            stroke="#062615"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      ),
    };
  }

  if (key.includes('gestion commerciale')) {
    // Sage Gestion commerciale — emerald badge + ascending sales bars
    return {
      label: 'Icône Sage Gestion commerciale',
      svg: (
        <svg
          viewBox="0 0 32 32"
          fill="none"
          aria-hidden="true"
          className="w-full h-full"
        >
          <rect width="32" height="32" rx="6" fill="#065F46" />
          <rect x="6.5" y="17.5" width="4.5" height="8" rx="1" fill="#6EE7B7" />
          <rect x="13.75" y="13" width="4.5" height="12.5" rx="1" fill="#34D399" />
          <rect x="21" y="8" width="4.5" height="17.5" rx="1" fill="#FFFFFF" />
          <path
            d="M7 12.5 14 9l4 2.2 6.5-5"
            stroke="#00D639"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      ),
    };
  }

  // Default: Sage Saari — iconic bright Sage green badge with clean rounded "s"
  return {
    label: 'Icône Sage Saari',
    svg: (
      <svg
        viewBox="0 0 32 32"
        fill="none"
        aria-hidden="true"
        className="w-full h-full"
      >
        <rect width="32" height="32" rx="6" fill="#00A63E" />
        <path
          d="M21.4 12.1c-.4-.9-1.7-2.1-4.8-2.1-3.3 0-5.4 1.6-5.4 4.1 0 2.4 1.9 3.4 4.7 3.9l1.8.3c1.6.3 2.2.8 2.2 1.6 0 1-1.1 1.7-3 1.7-2 0-3.2-.7-3.7-1.9l-2.6 1.2c.7 1.8 2.6 3.3 6.2 3.3 3.7 0 6.1-1.7 6.1-4.4 0-2.5-1.8-3.6-4.8-4.1l-1.8-.3c-1.5-.2-2.1-.7-2.1-1.5 0-.8.9-1.4 2.5-1.4 1.6 0 2.6.6 3.1 1.5l1.6-1.9Z"
          fill="#FFFFFF"
        />
        <circle cx="24" cy="23.5" r="2.2" fill="#00D639" />
      </svg>
    ),
  };
}

export function ToolIcon({ tool, size = 'md', className = '' }: ToolIconProps) {
  const { label, svg } = renderToolSvg(tool);
  return (
    <span
      role="img"
      aria-label={label}
      className={`inline-flex items-center justify-center shrink-0 overflow-hidden shadow-xs ${SIZE_CLASSES[size]} ${className}`}
    >
      {svg}
    </span>
  );
}
