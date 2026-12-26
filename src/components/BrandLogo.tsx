import React from 'react';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showText?: boolean;
  subtitle?: string;
  variant?: 'default' | 'light' | 'dark';
  className?: string;
}

const SIZE_MAP = {
  sm: { icon: 'w-8 h-8', text: 'text-base', sub: 'text-[9px]' },
  md: { icon: 'w-10 h-10', text: 'text-lg', sub: 'text-[10px]' },
  lg: { icon: 'w-12 h-12', text: 'text-2xl', sub: 'text-xs' },
  xl: { icon: 'w-16 h-16', text: 'text-3xl', sub: 'text-xs' },
};

export const BrandLogo: React.FC<BrandLogoProps> = ({
  size = 'md',
  showText = false,
  subtitle,
  variant = 'default',
  className = '',
}) => {
  const dims = SIZE_MAP[size];
  const titleColor = variant === 'light' ? 'text-white' : 'text-slate-900';
  const accentColor = variant === 'light' ? 'text-indigo-300' : 'text-indigo-600';
  const subColor = variant === 'light' ? 'text-slate-400' : 'text-slate-500';
  const gradId = React.useId();

  return (
    <div className={`inline-flex items-center gap-3 select-none ${className}`}>
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 64 64"
        fill="none"
        className={`${dims.icon} shrink-0 drop-shadow-sm`}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`${gradId}-bg`} x1="6" y1="4" x2="58" y2="60" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={variant === 'dark' ? '#1E293B' : '#4F46E5'} />
            <stop offset="100%" stopColor="#0F172A" />
          </linearGradient>
          <linearGradient id={`${gradId}-spark`} x1="46" y1="8" x2="56" y2="18" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#34D399" />
            <stop offset="100%" stopColor="#10B981" />
          </linearGradient>
        </defs>
        <rect width="64" height="64" rx="16" fill={`url(#${gradId}-bg)`} />
        <ellipse cx="20.5" cy="27" rx="4.2" ry="5.5" transform="rotate(-18 20.5 27)" fill="#FFFFFF" />
        <ellipse cx="29" cy="20.5" rx="4.1" ry="5.6" transform="rotate(-6 29 20.5)" fill="#FFFFFF" />
        <ellipse cx="38.5" cy="21" rx="4.1" ry="5.6" transform="rotate(8 38.5 21)" fill="#FFFFFF" />
        <ellipse cx="46" cy="28" rx="4.1" ry="5.3" transform="rotate(22 46 28)" fill="#FFFFFF" />
        <path
          d="M32 29.5c-7.6 0-14 6.1-14 12.6 0 4.4 3.4 7.4 7.9 7.4 2.6 0 4.4-0.9 6.1-0.9s3.5 0.9 6.1 0.9c4.5 0 7.9-3 7.9-7.4 0-6.5-6.4-12.6-14-12.6z"
          fill="#FFFFFF"
        />
        <rect x="29.9" y="34.5" width="4.2" height="10.6" rx="1.6" fill="#4F46E5" />
        <rect x="26.7" y="37.7" width="10.6" height="4.2" rx="1.6" fill="#4F46E5" />
        <path
          d="M51 9l1.2 3.3L55.5 13.5l-3.3 1.2L51 18l-1.2-3.3-3.3-1.2 3.3-1.2L51 9z"
          fill={`url(#${gradId}-spark)`}
        />
      </svg>
      {showText && (
        <div className="flex flex-col leading-none">
          <span className={`font-display font-black tracking-tight ${dims.text} ${titleColor}`}>
            PatiSağlık <span className={accentColor}>AI</span>
          </span>
          {subtitle && (
            <span className={`font-bold uppercase tracking-widest mt-1 ${dims.sub} ${subColor}`}>
              {subtitle}
            </span>
          )}
        </div>
      )}
    </div>
  );
};
