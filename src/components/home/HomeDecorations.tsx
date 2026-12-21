"use client";

const particles = [
  { x: "11%", y: "28%", s: 3, d: "6.4s", delay: "0s" },
  { x: "22%", y: "52%", s: 2.5, d: "7.8s", delay: "1.1s" },
  { x: "34%", y: "20%", s: 3.5, d: "8.4s", delay: "0.6s" },
  { x: "42%", y: "62%", s: 2.5, d: "6.9s", delay: "2.2s" },
  { x: "55%", y: "18%", s: 3, d: "7.5s", delay: "1.5s" },
  { x: "66%", y: "44%", s: 2.5, d: "8.1s", delay: "0.4s" },
  { x: "78%", y: "25%", s: 3.5, d: "7.2s", delay: "1.9s" },
  { x: "88%", y: "58%", s: 2.5, d: "8.6s", delay: "0.9s" },
  { x: "18%", y: "74%", s: 2.5, d: "7.3s", delay: "2.6s" },
  { x: "48%", y: "34%", s: 2, d: "6.8s", delay: "1.3s" },
  { x: "72%", y: "68%", s: 3, d: "7.9s", delay: "0.2s" },
  { x: "91%", y: "32%", s: 2.5, d: "6.7s", delay: "2.1s" },
];

function PlumBranch({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 320 220" fill="none" aria-hidden="true">
      <defs>
        <radialGradient id="plum-petal" cx="40%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#ffd7df" />
          <stop offset="55%" stopColor="#ea7b91" />
          <stop offset="100%" stopColor="#9c2238" />
        </radialGradient>
        <radialGradient id="plum-petal-soft" cx="45%" cy="40%" r="65%">
          <stop offset="0%" stopColor="#ffe5ea" />
          <stop offset="65%" stopColor="#e88a9d" />
          <stop offset="100%" stopColor="#b03349" />
        </radialGradient>
      </defs>
      {/* Branch */}
      <path d="M-10 30 C44 48 92 42 146 66 C188 84 226 78 272 52" stroke="#421c19" strokeWidth="5.5" strokeLinecap="round" />
      <path d="M74 48 C96 76 124 102 162 114" stroke="#421c19" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M168 68 C194 48 214 26 238 14" stroke="#421c19" strokeWidth="2.8" strokeLinecap="round" />
      <path d="M18 39 C40 68 48 96 36 126" stroke="#421c19" strokeWidth="2.4" strokeLinecap="round" />

      {/* Blossom cluster helper */}
      {[
        { x: 58, y: 42, scale: 1.08, rot: -12 },
        { x: 118, y: 54, scale: 0.92, rot: 22 },
        { x: 158, y: 110, scale: 0.85, rot: 8 },
        { x: 196, y: 44, scale: 1.02, rot: -18 },
        { x: 256, y: 56, scale: 0.8, rot: 30 },
        { x: 38, y: 98, scale: 0.78, rot: -26 },
      ].map(({ x, y, scale, rot }, idx) => (
        <g key={idx} transform={`translate(${x} ${y}) rotate(${rot}) scale(${scale})`}>
          {[0, 72, 144, 216, 288].map((a) => (
            <ellipse
              key={a}
              cx="0"
              cy="-11"
              rx="7.5"
              ry="10.5"
              fill={idx % 2 === 0 ? "url(#plum-petal)" : "url(#plum-petal-soft)"}
              transform={`rotate(${a})`}
              opacity="0.95"
            />
          ))}
          <circle cx="0" cy="0" r="3.2" fill="#781725" />
          <g stroke="#f8d886" strokeWidth="0.9">
            <line x1="0" y1="0" x2="0" y2="-6.5" />
            <line x1="0" y1="0" x2="5.5" y2="-3.5" />
            <line x1="0" y1="0" x2="-5.5" y2="-3.5" />
            <line x1="0" y1="0" x2="4" y2="5.5" />
            <line x1="0" y1="0" x2="-4" y2="5.5" />
          </g>
          <g fill="#ffe89d">
            <circle cx="0" cy="-7" r="1.1" />
            <circle cx="6" cy="-4" r="1.1" />
            <circle cx="-6" cy="-4" r="1.1" />
            <circle cx="4.3" cy="5.8" r="1.1" />
            <circle cx="-4.3" cy="5.8" r="1.1" />
          </g>
        </g>
      ))}

      {/* Small unopened buds */}
      <ellipse cx="92" cy="84" rx="4.5" ry="6.5" fill="#d94e67" transform="rotate(-35 92 84)" />
      <ellipse cx="228" cy="20" rx="4" ry="5.8" fill="#ea7b91" transform="rotate(24 228 20)" />
      <ellipse cx="14" cy="68" rx="4" ry="6" fill="#d94e67" transform="rotate(15 14 68)" />
    </svg>
  );
}

export function HomeDecorations() {
  return (
    <div className="home-decor" aria-hidden="true">
      {/* Ambient glows */}
      <div className="home-glow-center" />
      <div className="home-glow-crimson" />

      {/* Top-left & bottom-right plum blossoms */}
      <div className="plum-corner plum-corner-tl">
        <PlumBranch className="plum-svg" />
      </div>
      <div className="plum-corner plum-corner-br">
        <PlumBranch className="plum-svg" />
      </div>

      {/* Floating plum petals */}
      <span className="plum-petal plum-petal-1" />
      <span className="plum-petal plum-petal-2" />
      <span className="plum-petal plum-petal-3" />

      {/* Floating golden ambient dust */}
      <div className="home-particles">
        {particles.map((p, i) => (
          <span
            key={i}
            style={{
              left: p.x,
              top: p.y,
              width: p.s,
              height: p.s,
              animationDuration: p.d,
              animationDelay: p.delay,
            }}
          />
        ))}
      </div>

      {/* Bottom Chinese cloud & golden wave border */}
      <svg className="home-wave-border" viewBox="0 0 1920 92" preserveAspectRatio="none" fill="none">
        <defs>
          <linearGradient id="wave-crimson-1" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#2f7652" stopOpacity="0.9" />
            <stop offset="30%" stopColor="#19432e" stopOpacity="0.72" />
            <stop offset="70%" stopColor="#286848" stopOpacity="0.76" />
            <stop offset="100%" stopColor="#338159" stopOpacity="0.92" />
          </linearGradient>
          <linearGradient id="wave-gold-line" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#e8c36c" stopOpacity="0.82" />
            <stop offset="22%" stopColor="#9b6e26" stopOpacity="0.35" />
            <stop offset="50%" stopColor="#f5da8c" stopOpacity="0.55" />
            <stop offset="78%" stopColor="#9b6e26" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#e8c36c" stopOpacity="0.82" />
          </linearGradient>
        </defs>
        <path d="M0 44 C210 12 390 78 650 62 C910 46 1060 22 1320 52 C1560 78 1740 24 1920 38 V92 H0 Z" fill="url(#wave-crimson-1)" />
        <path d="M0 58 C240 28 450 84 740 68 C1000 54 1180 32 1460 62 C1690 86 1810 42 1920 52 V92 H0 Z" fill="#0f271b" fillOpacity="0.78" />
        <path d="M0 44 C210 12 390 78 650 62 C910 46 1060 22 1320 52 C1560 78 1740 24 1920 38" stroke="url(#wave-gold-line)" strokeWidth="1.5" />
        <path d="M0 58 C240 28 450 84 740 68 C1000 54 1180 32 1460 62 C1690 86 1810 42 1920 52" stroke="url(#wave-gold-line)" strokeWidth="0.9" strokeOpacity="0.55" />
      </svg>
    </div>
  );
}
