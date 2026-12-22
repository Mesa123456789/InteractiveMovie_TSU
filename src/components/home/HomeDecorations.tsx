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
    </div>
    </>
  );
}
