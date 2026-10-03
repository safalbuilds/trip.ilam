import { useEffect, useRef, useState } from "react";
import { GEO } from "../geo-data";

const HARD_TIMEOUT_MS = 6000;
const PLAYED_KEY = "introPlayed";

type Phase = "waiting" | "receding" | "zooming" | "zoomed" | "landed";
type View = { s: number; cx: number; cy: number };
type Point = { x: number; y: number };

const COUNTRY_BOX = { minX: 20, maxX: 780, minY: 207.8, maxY: 592.2 };
const GEO_BOX = { lngMin: 80.0587, lngMax: 88.2015, latMin: 26.347, latMax: 30.4471 };

const VIEW_WHOLE: View = { s: 1, cx: 400, cy: 400 };

function lngLatToSvg(lat: number, lng: number): Point {
  const { minX, maxX, minY, maxY } = COUNTRY_BOX;
  const { lngMin, lngMax, latMin, latMax } = GEO_BOX;
  const xf = (lng - lngMin) / (lngMax - lngMin);
  const yf = (latMax - lat) / (latMax - latMin);
  return {
    x: Math.min(maxX, Math.max(minX, minX + xf * (maxX - minX))),
    y: Math.min(maxY, Math.max(minY, minY + yf * (maxY - minY))),
  };
}

function easeInOutCubic(t: number) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function viewTransform({ s, cx, cy }: View) {
  return `translate(400px, 400px) scale(${s}) translate(${-cx}px, ${-cy}px)`;
}

function zoomViewAt(pt: Point, scale: number): View {
  return { s: scale, cx: pt.x, cy: pt.y };
}

export const Intro = () => {
  const [phase, setPhase] = useState<Phase>(() =>
    sessionStorage.getItem(PLAYED_KEY) ? "landed" : "waiting",
  );
  const [locLabel, setLocLabel] = useState("Nepal");
  const [locPt, setLocPt] = useState<Point | null>(null);
  const settledRef = useRef(false);
  const gRef = useRef<SVGGElement | null>(null);

  // --- Step 1: request location on mount, with a hard timeout fallback ---
  useEffect(() => {
    if (sessionStorage.getItem(PLAYED_KEY)) return;

    const done = (label: string, pt?: Point) => {
      if (settledRef.current) return;
      settledRef.current = true;
      setLocLabel(label);
      if (pt) setLocPt(pt);
      setPhase(pt ? "receding" : "zooming");
    };

    const hardTimer = setTimeout(() => done("Nepal"), HARD_TIMEOUT_MS);

    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          clearTimeout(hardTimer);
          done(
            "Your location",
            lngLatToSvg(pos.coords.latitude, pos.coords.longitude)
          );
        },
        () => {
          clearTimeout(hardTimer);
          done("Nepal");
        },
        { timeout: HARD_TIMEOUT_MS - 500 }
      );
    } else {
      clearTimeout(hardTimer);
      done("Nepal");
    }

    return () => clearTimeout(hardTimer);
  }, []);

  // --- Step 2: drive the map timeline — your location → whole Nepal → Ilam.
  //     requestAnimationFrame writes straight to the DOM node (no re-render churn). ---
  const ox = GEO.ilamXinCountry;
  const oy = GEO.ilamYinCountry;
  useEffect(() => {
    if (phase !== "receding" && phase !== "zooming") return;

    const g = gRef.current;
    if (!g) return;

    const from: View =
      phase === "receding" && locPt ? zoomViewAt(locPt, 4.5) : VIEW_WHOLE;
    const to: View =
      phase === "receding" ? VIEW_WHOLE : { s: 13, cx: ox, cy: oy };

    g.style.transform = viewTransform(from);

    let raf = 0;
    let timer: number | undefined;

    const animate = (duration: number, onDone: () => void) => {
      const start = performance.now();
      const step = (now: number) => {
        const t = Math.min(1, (now - start) / duration);
        const e = easeInOutCubic(t);
        g.style.transform = viewTransform({
          s: from.s + (to.s - from.s) * e,
          cx: from.cx + (to.cx - from.cx) * e,
          cy: from.cy + (to.cy - from.cy) * e,
        });
        if (t < 1) raf = requestAnimationFrame(step);
        else onDone();
      };
      raf = requestAnimationFrame(step);
    };

    if (phase === "receding") {
      timer = window.setTimeout(
        () => animate(1800, () => setPhase("zooming")),
        250
      );
    } else {
      timer = window.setTimeout(
        () => animate(3200, () => setPhase("zoomed")),
        350
      );
    }

    return () => {
      cancelAnimationFrame(raf);
      if (timer) clearTimeout(timer);
    };
  }, [phase, locPt, ox, oy]);

  // --- Brief hold on the fully-zoomed Ilam view, then reveal the page ---
  useEffect(() => {
    if (phase !== "zoomed") return;
    const t = setTimeout(() => {
      sessionStorage.setItem(PLAYED_KEY, "1");
      setPhase("landed");
    }, 320);
    return () => clearTimeout(t);
  }, [phase]);

  const introVisible = phase !== "landed";
  const slideOut = phase === "landed";
  useEffect(() => {
    document.body.style.overflow = introVisible ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [introVisible]);

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center text-center transition-[transform,opacity] duration-900 ease-in-out ${
        slideOut ? "pointer-events-none translate-x-full opacity-0" : "translate-x-0 opacity-100"
      }`}
      style={{
        background: "radial-gradient(circle at 30% 20%, #164D32, #020B07 70%)",
      }}
    >
      {phase !== "waiting" ? (
        <div className="relative flex h-full w-full items-center justify-center">
          <svg viewBox="0 0 800 800" className="h-full w-full">
            <defs>
              <filter id="introGlow">
                <feGaussianBlur stdDeviation={3} result="b" />
                <feMerge>
                  <feMergeNode in="b" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>
            <g
              ref={gRef}
              style={{
                transform:
                  phase === "receding" && locPt
                    ? viewTransform(zoomViewAt(locPt, 4.5))
                    : viewTransform(VIEW_WHOLE),
              }}
            >
              <path
                d={GEO.countryPath}
                fill="#164D32"
                stroke="#20C878"
                strokeOpacity={0.4}
                strokeWidth={1.4}
              />
              <path
                id="introIlamPath"
                d={GEO.ilamPathInCountry}
                fill="none"
                stroke="#20C878"
                strokeWidth={1.4}
                vectorEffect="non-scaling-stroke"
              />
              {/* settled on Ilam — a glow dot orbits the district border */}
              {(phase === "zoomed" || phase === "landed") && (
                <g filter="url(#introGlow)">
                  <circle id="introOrbitDot" r={0.5} fill="#20C878" />
                  <animateMotion
                    xlinkHref="#introOrbitDot"
                    dur="8s"
                    repeatCount="indefinite"
                    rotate="auto"
                  >
                    <mpath xlinkHref="#introIlamPath" />
                  </animateMotion>
                </g>
              )}
              {locPt && (
                <>
                  <circle cx={locPt.x} cy={locPt.y} r={4} fill="#20C878" />
                  <circle
                    cx={locPt.x}
                    cy={locPt.y}
                    r={10}
                    fill="none"
                    stroke="#20C878"
                    strokeWidth={1.2}
                    opacity={0.55}
                  />
                  <text
                    x={locPt.x}
                    y={locPt.y - 16}
                    textAnchor="middle"
                    fill="#20C878"
                    fontSize={5}
                  >
                    You
                  </text>
                </>
              )}
              <circle cx={ox} cy={oy} r={5} fill="#20C878" />
              <text
                x={ox-7}
                y={oy-25}
                textAnchor="middle"
                fill="#20C878"
                fontSize={15}
              >
                Ilam
              </text>
            </g>
          </svg>
          <div className="absolute bottom-15 left-0 right-0 text-center text-sm tracking-wide text-pine/70">
            {phase === "receding" ? locLabel : "Zooming into Ilam…"}
          </div>
        </div>
      ) : null}
      {/* phase === "waiting": plain dark screen — the native permission popup is the only thing on screen */}
    </div>
  );
};