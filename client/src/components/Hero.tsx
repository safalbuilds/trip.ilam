import { useState } from "react";
import { GEO } from "../geo-data";

export const Hero = () => {
  const [pointer, setPointer] = useState({ x: 0.5, y: 0.5, active: false });

  const tiltX = (pointer.y - 0.5) * 50;
  const tiltY = (pointer.x - 0.5) * 50;

  return (
    <section
      id="top"
      onMouseMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        setPointer({
          x: (e.clientX - rect.left) / rect.width,
          y: (e.clientY - rect.top) / rect.height,
          active: true,
        });
      }}
      onMouseLeave={() => setPointer((p) => ({ ...p, active: false }))}
      className="relative grid min-h-[44vh] place-items-center overflow-hidden px-[6vw] pt-20 pb-10"
    >
      {pointer.active && (
        <div
          className="pointer-events-none absolute size-104 max-w-[70vw] rounded-full blur-2xl"
          style={{
            left: `${pointer.x * 100}%`,
            top: `${pointer.y * 100}%`,
            transform: "translate(-50%, -50%)",
            background:
              "radial-gradient(circle, rgba(32,200,120,0.28) 0%, rgba(32,200,120,0) 62%)",
          }}
        />
      )}

      <div className="relative z-10 grid w-full max-w-300 grid-cols-1 items-center gap-8 md:grid-cols-[1.05fr_1fr]">
        <div>
          <h1 className="max-w-[20ch] font-serif text-3xl leading-tight text-cream md:text-5xl">
            Discover Ilam
            <br />
            <span className="bg-linear-to-r from-pine to-moss bg-clip-text text-transparent text-3xl md:text-5xl">
              guided by someone who calls it home.
            </span>
          </h1>

          <p className="mt-4 max-w-[46ch] text-base leading-relaxed text-cream/80 md:text-lg">
            Explore Ilam's tea gardens, hidden trails, and misty forests guided by locals who know it beyond the map.
          </p>
        </div>

        <div className="flex justify-end">
          <div
            className="relative w-full max-w-72 drop-shadow-[0_30px_60px_rgba(0,0,0,.7)]"
            style={{
              transform: `perspective(800px) rotateX(${tiltX}deg) rotateY(${tiltY}deg)`,
              transition: pointer.active
                ? "transform 0.12s ease-out"
                : "transform 0.8s cubic-bezier(.22,.61,.36,1)",
              willChange: "transform",
              transformStyle: "preserve-3d",
            }}
          >
            <OrbitMap />
          </div>
        </div>
      </div>
    </section>
  );
};

function OrbitMap() {
  return (
    <svg viewBox="18 66 446 352" width="100%" height="100%">
      <defs>
        <filter id="glow">
          <feGaussianBlur stdDeviation={6} result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      <path d={GEO.ilamPathOwn} transform="translate(4 7)" fill="#0B2416" opacity={0.6} />
      <path
        id="districtPath"
        d={GEO.ilamPathOwn}
        fill="#164D32"
        stroke="#20C878"
        strokeWidth={2}
      />
      <circle cx={200} cy={180} r={3} fill="#20C878" opacity={0.7} />
      <circle cx={330} cy={250} r={3} fill="#20C878" opacity={0.7} />
      <circle cx={150} cy={300} r={3} fill="#20C878" opacity={0.7} />
      <circle id="orbitDot" r={6} fill="#20C878" filter="url(#glow)" />
      <animateMotion
        xlinkHref="#orbitDot"
        dur="9s"
        repeatCount="indefinite"
        rotate="auto"
      >
        <mpath xlinkHref="#districtPath" />
      </animateMotion>
    </svg>
  );
}