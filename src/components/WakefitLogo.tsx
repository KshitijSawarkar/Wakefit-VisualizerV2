'use client';

import React from 'react';

interface WakefitLogoProps {
  className?: string;
  variant?: 'dawn-on-dark' | 'dusk-on-light' | 'white';
  ariaLabel?: string;
}

/**
 * Official Wakefit Infinity Home Logo & Wordmark SVG (from wakefit.co).
 */
export const WakefitLogo: React.FC<WakefitLogoProps> = ({
  className = 'h-8 w-auto',
  variant = 'dawn-on-dark',
  ariaLabel = 'Wakefit'
}) => {
  const colorClass =
    variant === 'dawn-on-dark'
      ? 'text-[#F39293]'
      : variant === 'white'
        ? 'text-white'
        : 'text-[#433487]';

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      fill="currentColor"
      viewBox="0 0 134 52"
      role="img"
      aria-label={ariaLabel}
      className={`${colorClass} ${className}`}
    >
      <path d="M31.7 24.9v3.7h14.7c.9 0 1.6-.7 1.6-1.6V14.8q0-.75-.6-1.2L38 7.4c-.5-.4-1.3-.5-1.9-.1l-9.4 6.4c-.4.3-.6.8-.6 1.3v20.3H10.9v-9l7.3-4.6 5.8 3.9v-4.5l-5-3.4c-.6-.4-1.4-.4-1.9.1L7.8 24c-.4.3-.6.8-.6 1.2v12.1c0 .9.7 1.6 1.6 1.6h19.1c1 0 1.8-.8 1.8-1.8v-21l7.3-4.9 7.3 4.6v9H31.7zm57.7 17.3c-1.4 0-2.2-.8-2.3-2.2h8.3v-1c0-3.5-2.2-5.6-6.1-5.6-3.5 0-6 2.2-6 5.8 0 3.5 2.3 5.9 6.1 5.9 3.5 0 5.7-1.7 6-4.2h-3.8c-.2.8-1 1.3-2.2 1.3m-.1-6c1.3 0 2.2.7 2.3 1.9H87c.1-1.2 1-1.9 2.3-1.9m9.4-2.8v.2h-2.1V37h2.1v4.5h-2.1v3.3h9.1v-3.3h-3.2V37h3.2v-3.3h-3.2v-.1c0-1.2.5-1.7 1.5-1.7h2.4v-3.3h-1.9c-3.9 0-5.8 1.7-5.8 4.8m24.1 8.1V37h3.7v-3.3h-3.7v-3.2l-3.8 1.2v2h-2.7V37h2.7v5.9c0 1.3.7 1.9 1.9 1.9h6v-3.3zm-54.6 0v-3.1c0-3.6-2.6-5-5.7-5s-5.7 1.5-5.8 4.5h3.6c0-1 .7-1.6 2.1-1.6 1.5 0 2.1.5 2.1 1.6l-3.5.4c-3.4.4-4.6 1.5-4.6 3.5 0 1.2.6 3.3 4.1 3.3 1.9 0 3-.5 3.8-1.1v.9h5.2v-3.3h-1.3zm-6.6.6c-.7 0-1.4-.2-1.4-.9 0-.6.6-.7 1.6-.9l2.7-.4c-.1 1.3-1.4 2.2-2.9 2.2" />
      <path d="M50.6 41.8 48 33.6h-3.9l-2.6 8.2-1.5-8.2h-3.9l2.2 11.2h6.1l1.7-5.2 1.6 5.2h6.2L56 33.6h-3.8zm33.2-8.2h-4.6L75 37.9v-7.4c0-1.3-.8-2-2.1-2h-3.4v3.6h1.7v12.7H75v-4.6l4.2 4.6h4.6L78.4 39zm30.3 1.9c0-1.2-.7-1.9-1.9-1.9h-4.3V37h2.7v4.5h-3.1v3.3h9.8v-3.3h-3.2zm-2-2.8c1.4 0 2.3-.6 2.3-1.9s-.9-1.9-2.3-1.9-2.2.6-2.2 1.9.8 1.9 2.2 1.9" />
    </svg>
  );
};
