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

export function HomeDecorations() {
  return (
    <>
    {/* Beijing line-art layers from Figma (S2 · Motion / layers): eave, skyline, clouds, ripples, lantern on a plum branch */}
    <div className="home-motion" aria-hidden="true">
      <span className="menu-layer menu-skyline" />
      <span className="menu-layer menu-ripples" />
      <span className="menu-layer menu-wisps" />
      <span className="menu-layer menu-eave" />
      <span className="menu-layer menu-lantern" />
    </div>
    <div className="home-decor" aria-hidden="true">
      {/* Ambient glows */}
      <div className="home-glow-center" />
      <div className="home-glow-crimson" />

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
    </>
  );
}
