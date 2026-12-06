import type { SVGProps } from 'react';

/** A bare slash mark: no badge frame or background. */
export function CardDisabledIcon({ className, ...props }: SVGProps<SVGSVGElement>) {
  return <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.15"
    strokeLinecap="round" className={className} role="img" aria-label="Disabled" {...props}>
    <title>Disabled</title>
    <path d="M6.1 3.7a7.4 7.4 0 0 1 10.2 10.2M13.9 16.3A7.4 7.4 0 0 1 3.7 6.1M3.4 3.4l13.2 13.2" />
  </svg>;
};
