/** Brand mark: a coral "g" made of two strokes and a drop. Same shapes as app/icon.svg. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="100 50 200 200" aria-hidden className={className}>
      <g fill="none" stroke="#EE5B3E" strokeWidth="32" strokeLinecap="round" strokeLinejoin="round">
        <path d="M219 94A48 48 0 1 0 229 148" />
        <path d="M254 146C264 188 240 215 198 224" />
      </g>
      <path
        fill="#EE5B3E"
        d="M268 118c-7-7-4-20 6-32 5-6 14-8 21-4 7 5 6 15 0 23-7 10-20 20-27 13z"
      />
    </svg>
  );
}
