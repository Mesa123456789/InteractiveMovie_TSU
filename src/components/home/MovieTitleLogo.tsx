"use client";

function Lantern({ className, size = "lg" }: { className?: string; size?: "lg" | "md" }) {
  const w = size === "lg" ? 42 : 36;
  const h = size === "lg" ? 84 : 74;
  return (
    <svg className={className} width={w} height={h} viewBox="0 0 42 84" fill="none" aria-hidden="true">
      <defs>
        <radialGradient id={`lantern-fill-${size}`} cx="50%" cy="42%" r="58%">
          <stop offset="0%" stopColor="#ffd28a" />
          <stop offset="38%" stopColor="#e53422" />
          <stop offset="100%" stopColor="#6b0b07" />
        </radialGradient>
        <linearGradient id={`lantern-gold-${size}`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#b07c29" />
          <stop offset="50%" stopColor="#fbe6a4" />
          <stop offset="100%" stopColor="#b07c29" />
        </linearGradient>
      </defs>
      <line x1="21" y1="0" x2="21" y2="16" stroke="#e4bc65" strokeWidth="1.5" />
      <circle cx="21" cy="14" r="2.2" fill="#f7da8c" />
      <rect x="12" y="16" width="18" height="4.5" rx="1.5" fill={`url(#lantern-gold-${size})`} />
      <ellipse cx="21" cy="38" rx="17" ry="19" fill={`url(#lantern-fill-${size})`} stroke="#f4cd76" strokeWidth="1.3" />
      <ellipse cx="21" cy="38" rx="9" ry="18.5" stroke="#f7da8c" strokeWidth="0.85" strokeOpacity="0.45" />
      <line x1="21" y1="19" x2="21" y2="57" stroke="#f7da8c" strokeWidth="0.85" strokeOpacity="0.4" />
      <rect x="12" y="56.5" width="18" height="4.5" rx="1.5" fill={`url(#lantern-gold-${size})`} />
      <path d="M17 61 L16 78 M21 61 L21 82 M25 61 L26 78" stroke="#d93221" strokeWidth="1.4" strokeLinecap="round" />
      <circle cx="21" cy="64" r="1.8" fill="#e6b95c" />
    </svg>
  );
}

export function MovieTitleLogo() {
  return (
    <div className="movie-logo" data-testid="movie-logo">
      {/* Soft warm crimson & gold glow behind the plaque */}
      <div className="movie-logo-glow" aria-hidden="true" />

      {/* Ornate Chinese roof crest, filigree frame, curved journey arc & clouds (transparent SVG) */}
      <svg className="movie-logo-ornaments" viewBox="0 0 560 248" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id="logo-gold" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#fff3c4" />
            <stop offset="45%" stopColor="#e4b75b" />
            <stop offset="100%" stopColor="#9c6a20" />
          </linearGradient>
          <linearGradient id="logo-roof-fill" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#43ad77" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#1c4e35" stopOpacity="0.95" />
          </linearGradient>
        </defs>

        {/* Chinese palace roof crest */}
        <g className="logo-roof">
          <path d="M196 52 C230 48 262 34 280 18 C298 34 330 48 364 52 L349 62 H211 Z" fill="url(#logo-roof-fill)" stroke="url(#logo-gold)" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M180 48 C218 46 254 30 280 10 C306 30 342 46 380 48" stroke="url(#logo-gold)" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M180 48 C184 42 188 40 194 42 M380 48 C376 42 372 40 366 42" stroke="url(#logo-gold)" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M225 52 C247 44 265 32 280 20 C295 32 313 44 335 52" stroke="#f7da8c" strokeWidth="1" strokeOpacity="0.65" />
          <path d="M254 52 V62 M280 19 V62 M306 52 V62" stroke="#f7da8c" strokeWidth="0.9" strokeOpacity="0.5" />
          <circle cx="280" cy="8.5" r="3" fill="#fff0bb" stroke="#c88e32" strokeWidth="0.8" />
        </g>

        {/* Subtle red-gold plaque frame */}
        <g className="logo-frame">
          <path d="M98 112 V80 C98 68 107 60 119 60 H208 M352 60 H441 C453 60 462 68 462 80 V112" stroke="url(#logo-gold)" strokeWidth="1.5" strokeOpacity="0.8" strokeLinecap="round" />
          <path d="M107 106 V83 C107 75 113 69 121 69 H198 M362 69 H439 C447 69 453 75 453 83 V106" stroke="#f7da8c" strokeWidth="0.8" strokeOpacity="0.42" strokeLinecap="round" />
          <path d="M98 168 V198 C98 210 107 218 119 218 H172 M388 218 H441 C453 218 462 210 462 198 V168" stroke="url(#logo-gold)" strokeWidth="1.4" strokeOpacity="0.72" strokeLinecap="round" />
          {/* Corner hooks */}
          <path d="M114 75 H128 V89 M446 75 H432 V89 M114 203 H128 V189 M446 203 H432 V189" stroke="#f2cc78" strokeWidth="0.9" strokeOpacity="0.45" />
        </g>

        {/* Journey arc + airplane */}
        <g className="logo-journey-arc">
          <path d="M126 196 C240 212 385 182 458 106" stroke="url(#logo-gold)" strokeWidth="1.4" strokeOpacity="0.68" strokeLinecap="round" />
          <path d="M140 202 C242 218 366 192 438 134" stroke="#f7da8c" strokeWidth="0.8" strokeDasharray="3 4" strokeOpacity="0.42" strokeLinecap="round" />
          <path d="M447 93 L474 86 L459 111 L455 101 L447 93 Z" fill="url(#logo-gold)" />
          <path d="M455 101 L463 97" stroke="#296d4b" strokeWidth="1" strokeLinecap="round" />
        </g>

        {/* Chinese auspicious clouds */}
        <g className="logo-clouds" fill="url(#logo-gold)" fillOpacity="0.88">
          <path d="M358 205 c0-4 3.5-7 7.5-7 1-4.5 4.8-7.5 9.5-7.5 4 0 7.2 2.4 8.3 5.8 2.8-1.5 6.4-1.1 8.6 1.5 2.4 2.8 5.2 3.6 10.6 3.6-3.8 2.6-8.4 3.4-13.6 2.5-2.6 5-7.5 6.8-13 5.2-3 2.5-8.4 2.6-12.5 0-3.2-1.8-5.4-2.8-5.4-4.1z" />
          <path d="M146 203 c0-3 2.6-5.2 5.6-5.2.8-3.4 3.6-5.6 7-5.6 3 0 5.4 1.8 6.2 4.3 2.1-1.1 4.8-.8 6.5 1.1 1.8 2 3.9 2.7 7.9 2.7-2.8 2-6.3 2.5-10.2 1.9-2 3.7-5.6 5.1-9.7 3.9-2.2 1.9-6.3 2-9.4 0-2.4-1.3-3.9-2.1-3.9-3.1z" opacity="0.72" />
        </g>

        {/* Subtle golden sparkles */}
        <g className="logo-sparkles" fill="#fff0b8">
          <path d="M150 90 L152 95 L157 97 L152 99 L150 104 L148 99 L143 97 L148 95 Z" opacity="0.85" />
          <path d="M406 88 L407.5 92 L411.5 93.5 L407.5 95 L406 99 L404.5 95 L400.5 93.5 L404.5 92 Z" opacity="0.8" />
          <path d="M422 184 L423.5 188 L427.5 189.5 L423.5 191 L422 195 L420.5 191 L416.5 189.5 L420.5 188 Z" opacity="0.75" />
          <circle cx="172" cy="188" r="1.6" opacity="0.65" />
          <circle cx="388" cy="172" r="1.5" opacity="0.6" />
        </g>
      </svg>

      {/* Separate swaying red lantern layers */}
      <div className="logo-lantern logo-lantern-left" aria-hidden="true">
        <Lantern size="lg" />
      </div>
      <div className="logo-lantern logo-lantern-right" aria-hidden="true">
        <Lantern size="md" />
      </div>

      {/* Real Thai semantic title typography + light sweep */}
      <div className="logo-title-lockup">
        <h1 id="film-title" className="movie-logo-title">
          <span className="movie-logo-line1" data-text="การเดินทาง">การเดินทาง</span>
          <span className="movie-logo-line2" data-text="ไปกับหมวย">ไปกับหมวย</span>
        </h1>
        <span className="movie-logo-sweep" aria-hidden="true" />
      </div>

      <p className="movie-logo-sub">
        <span aria-hidden="true" />
        INTERACTIVE MOVIE
        <span aria-hidden="true" />
      </p>
    </div>
  );
}
