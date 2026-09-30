import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { FiMail, FiPhone } from "react-icons/fi";
import { getGuides, apiErrorMessage } from "../api";
import type { Guide } from "../types";

export const Guides = () => {
  const [guides, setGuides] = useState<Guide[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const data = await getGuides();
        if (!cancelled) setGuides(data);
      } catch (err) {
        if (!cancelled) setError(apiErrorMessage(err, "Couldn't load guides"));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <section id="guides" className="bg-cream px-[6vw] pb-24 pt-12">
      <div className="mx-auto w-full max-w-275">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <div className="flex items-center gap-4 text-xs uppercase tracking-[0.25em] text-pine">
              <span className="h-px w-10 bg-pine" />
              Verified guides
            </div>
            <h2 className="mt-4 max-w-155 font-display text-3xl leading-tight text-deep md:text-5xl">
              Companions matter the most
            </h2>
          </div>
          <Link
            to="/guide-apply"
            className="rounded-md border border-pine px-6 py-2.5 text-sm font-semibold text-pine transition-colors hover:bg-moss hover:text-white"
          >
            Become a guide
          </Link>
        </div>

        {loading ? (
          <div id="guide-cards" className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div
                key={i}
                className="animate-pulse rounded-2xl border border-deep/10 bg-surface p-6"
              >
                <div className="flex items-center gap-4">
                  <div className="size-14 rounded-full bg-moss/10" />
                  <div className="space-y-2">
                    <div className="h-4 w-28 rounded bg-moss/10" />
                    <div className="h-3 w-20 rounded bg-moss/10" />
                  </div>
                </div>
                <div className="mt-5 space-y-2">
                  <div className="h-3 w-full rounded bg-moss/10" />
                  <div className="h-3 w-5/6 rounded bg-moss/10" />
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="mt-12 rounded-2xl border border-deep/10 bg-surface px-6 py-12 text-center">
            <p className="font-display text-xl text-deep">Couldn't load guides</p>
            <p className="mt-2 text-sm text-deep/60">{error}</p>
            <button
              onClick={() => window.location.reload()}
              className="mt-6 rounded-md bg-moss px-6 py-2.5 text-sm font-semibold text-white transition hover:brightness-90"
            >
              Try again
            </button>
          </div>
        ) : guides.length === 0 ? (
          <div className="mt-12 flex flex-col items-center gap-4 rounded-2xl border border-dashed border-deep/25 bg-surface px-6 py-16 text-center">
            <p className="font-display text-xl text-deep">No verified guides yet</p>
            <p className="max-w-[40ch] text-sm text-deep/60">
              Local experts are being onboarded. Want to lead walks through the
              tea gardens of Ilam?
            </p>
            <Link
              to="/guide-apply"
              className="mt-2 rounded-md bg-moss px-6 py-2.5 text-sm font-semibold text-white transition hover:brightness-90"
            >
              Apply to become a guide
            </Link>
          </div>
        ) : (
          <div id="guide-cards" className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {guides.map((guide) => (
              <GuideCard key={guide._id} guide={guide} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
};

function GuideCard({ guide }: { guide: Guide }) {
  const languages = guide.guideApplication.languages ?? [];
  const experience = guide.guideApplication.experience;
  const about = guide.guideApplication.about;

  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-deep/10 bg-surface p-6 transition-all duration-200 hover:-translate-y-1 hover:border-pine/50 hover:shadow-lg hover:shadow-pine/10">
      <div className="flex items-center gap-4">
        <span className="grid size-14 shrink-0 place-items-center overflow-hidden rounded-full bg-moss/10 font-display text-2xl text-pine">
          {guide.avatar ? (
            <img
              src={guide.avatar}
              alt={guide.name}
              className="h-full w-full object-cover"
            />
          ) : (
            guide.name.charAt(0).toUpperCase()
          )}
        </span>
        <div className="min-w-0">
          <p className="font-display text-lg leading-tight text-deep">{guide.name}</p>
          {experience && <p className="mt-0.5 text-xs text-deep/50">{experience} exp.</p>}
        </div>
      </div>

      {about && (
        <p className="text-sm leading-relaxed text-deep/70 line-clamp-3">{about}</p>
      )}

      {languages.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {languages.map((lang) => (
            <span
              key={lang}
              className="rounded border border-deep/15 px-2 py-0.5 text-xs text-deep/60"
            >
              {lang}
            </span>
          ))}
        </div>
      )}

      <div className="flex items-center justify-between gap-3 border-t border-deep/10 pt-4">
        <div className="flex min-w-0 flex-col gap-1">
          <a
            href={`tel:${guide.contact}`}
            className="flex min-w-0 items-center gap-1.5 text-xs text-deep/60 transition-colors hover:text-moss"
          >
            <FiPhone className="size-3 shrink-0" />
            <span className="truncate">{guide.contact}</span>
          </a>
          <a
            href={`mailto:${guide.email}`}
            className="flex min-w-0 items-center gap-1.5 text-xs text-deep/60 transition-colors hover:text-moss"
          >
            <FiMail className="size-3 shrink-0" />
            <span className="truncate">{guide.email}</span>
          </a>
        </div>
        <a
          href={`tel:${guide.contact}`}
          className="shrink-0 rounded-md bg-moss px-4 py-1.5 text-sm font-semibold text-white transition hover:brightness-90"
        >
          Contact
        </a>
      </div>
    </div>
  );
}