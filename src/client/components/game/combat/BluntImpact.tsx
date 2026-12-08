import './blunt-impact.css';

/** Two contact silhouettes that read as force, not a blade or a spell. */
export function BluntImpact({ variant, reverse }: { variant: 'shock-ring' | 'stone-burst'; reverse: boolean }) {
  return (
    <svg className="blunt-impact" data-blunt-impact={variant} data-reverse={reverse || undefined}
      viewBox="0 0 120 100" aria-hidden="true">
      {variant === 'shock-ring' ? <>
        <path className="blunt-impact__main" fill="#f5d6a3" fillRule="evenodd"
          d="M10 57Q13 39 59 38Q101 38 111 54Q106 71 60 75Q21 74 10 57ZM20 56Q27 66 59 66Q91 66 101 54Q91 44 61 45Q30 46 20 56Z" />
        <path className="blunt-impact__accent" fill="#ffefcf"
          d="m32 52 16-5-7 4 5 1-19 7 3-4-9 2Zm57 2 15-2-5 3 10 1-24 5 8-5Z" />
      </> : <>
        <path className="blunt-impact__main" fill="#a97758"
          d="m10 66 19-10 13 2 11-12 11 4 9-6 10 10 24 9-15 4-18-5-16 7-18-5-12 5Z" />
        <path className="blunt-impact__main" fill="#fff0c9"
          d="m22 62 22-4 9-15 10 9 11-13 3 14 22 10-24-4-16 5-14-3-16 4Z" />
        <path className="blunt-impact__accent" fill="#dfa87b"
          d="m24 47-9-9 11 3Zm17-6-3-17 9 13Zm22-5 1-16 6 12Zm18 5 12-13-4 11Zm15 7 14-5-7 9Z" />
      </>}
    </svg>
  );
}
