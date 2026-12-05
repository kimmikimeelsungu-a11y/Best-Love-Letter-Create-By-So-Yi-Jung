interface DecorativeRoseSvgProps {
  className?: string;
}

/** Layered animated blooming SVG rose ornament for the celebration screen. */
export function DecorativeRoseSvg({ className = 'w-12 h-12' }: DecorativeRoseSvgProps) {
  return (
    <svg viewBox="0 0 64 64" className={`animate-rose-sway ${className}`} fill="none" aria-hidden="true">
      {/* Soft emerald leaves */}
      <path
        d="M16 42C8 40 6 31 12 27C18 23 26 30 26 38C22 41 19 42 16 42Z"
        fill="#34a06f"
        fillOpacity="0.9"
      />
      <path
        d="M48 42C56 40 58 31 52 27C46 23 38 30 38 38C42 41 45 42 48 42Z"
        fill="#2b8a5e"
        fillOpacity="0.9"
      />
      <path
        d="M32 54C26 52 24 44 32 40C40 44 38 52 32 54Z"
        fill="#2d9464"
        fillOpacity="0.85"
      />

      {/* Outer rose petals */}
      <circle cx="22" cy="27" r="11" fill="#ff75b5" />
      <circle cx="42" cy="27" r="11" fill="#ff5ca8" />
      <circle cx="32" cy="20" r="11.5" fill="#ff85c0" />
      <circle cx="26" cy="36" r="10.5" fill="#ff4c9b" />
      <circle cx="38" cy="36" r="10.5" fill="#f43f8e" />

      {/* Mid spiral petals */}
      <circle cx="28" cy="27" r="8" fill="#ff2a85" />
      <circle cx="36" cy="27" r="8" fill="#e11d74" />
      <circle cx="32" cy="33" r="7.8" fill="#d81b60" />

      {/* Inner rosebud curl */}
      <circle cx="32" cy="28" r="5.5" fill="#be185d" />
      <path
        d="M28.8 27.5C28.8 25.2 31.2 24 33.2 25.2C35 26.3 34.8 29.2 32.6 30.1C30.8 30.8 29.3 29.6 29.8 27.9"
        stroke="#ffc2de"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}
