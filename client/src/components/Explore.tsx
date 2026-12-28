import { useEffect, useMemo, useState } from "react";
import type { SVGProps } from "react";
import { getPackages } from "../api";
import type { Package } from "../types";
import { PackageCard } from "./PackageCard";
import { DURATION_FILTERS, FILTER_TAGS } from "../constants";

const PER_PAGE = 9;

interface Props {
  onBook: (pkg: Package) => void;
  catalogVersion?: number;
  showAddPackage?: boolean;
  onAddPackage?: () => void;
}

export const Explore = ({
  onBook,
  catalogVersion = 0,
  showAddPackage = false,
  onAddPackage,
}: Props) => {
  const [packages, setPackages] = useState<Package[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [search, setSearch] = useState("");
  const [activeTag, setActiveTag] = useState("All");
  const [visible, setVisible] = useState(PER_PAGE);
  const [tagsExpanded, setTagsExpanded] = useState(false);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const data = await getPackages();
        if (!cancelled) {
          if (!Array.isArray(data)) {
            throw new Error("Unexpected response from server");
          }
          setPackages(data);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Couldn't load packages",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [attempt, catalogVersion]);

  const filtered = useMemo(() => {
    const textOf = (pkg: Package) =>
      [pkg.name, pkg.description, pkg.duration, pkg.Location?.address]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

    const matchesFilter = (pkg: Package, filter: string): boolean => {
      if (filter === "All") return true;
      const text = textOf(pkg);
      if ((DURATION_FILTERS as readonly string[]).includes(filter)) {
        switch (filter) {
          case "Half day":
            return text.includes("half");
          case "Full day":
            return text.includes("full");
          case "Multi-day":
            return text.includes("multi") || /(\d+\s*days?)/.test(text);
          default:
            return false;
        }
      }
      const hasTag = (pkg.tags ?? []).includes(filter);
      return hasTag || text.includes(filter.toLowerCase());
    };

    const query = search.trim().toLowerCase();
    return packages.filter((pkg) => {
      if (!matchesFilter(pkg, activeTag)) return false;
      if (!query) return true;
      return textOf(pkg).includes(query);
    });
  }, [packages, search, activeTag]);

  const retry = () => {
    setLoading(true);
    setError(null);
    setAttempt((a) => a + 1);
  };

  const showMore = () => setVisible((v) => v + PER_PAGE);

  return (
    <section id="explore" className="relative bg-cream px-[6vw] pb-12 pt-24">
      <div className="mx-auto w-full max-w-275">
    <div className="flex flex-wrap items-end justify-between gap-6">
      <div>
        <div className="flex items-center gap-4 text-xs uppercase tracking-[0.25em] text-pine">
          <span className="h-px w-10 bg-pine" />
          Explore packages
        </div>
        <h2 className="mt-4 max-w-150 font-serif text-3xl leading-tight text-deep md:text-4xl">
          Ilam Is Beautiful. Plan a Trip.
        </h2>
      </div>

      {/* search bar */}
      <div className="mt-10 flex max-w-275 md:w-125 flex-row items-center rounded-lg border border-deep/15 bg-surface shadow-lg focus-within:border-pine/70">
        <SearchIcon className="ms-6 size-5 text-deep/40" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search packages, places..."
          className="min-w-0 flex-1 bg-transparent px-5 py-3.5 text-deep outline-0 placeholder:text-deep/40"
        />
      </div>
    </div>

    {/* tag filter */}
    <div
      id="tags"
      className={`mt-2 flex flex-wrap gap-2 overflow-hidden transition-[max-height] duration-300 md:max-h-none ${
        tagsExpanded ? "max-h-120" : "max-h-18"
      }`}
    >
      {FILTER_TAGS.map((tag) => (
        <button
          key={tag}
          onClick={() => {
            setActiveTag(tag);
            setVisible(PER_PAGE);
          }}
          className={`rounded-md border px-3 py-1 text-sm transition-colors ${
            activeTag === tag
              ? "border-moss bg-moss font-semibold text-white"
              : "border-deep/20 text-deep/70 hover:border-moss/60 hover:text-moss"
          }`}
        >
          {tag}
        </button>
      ))}
    </div>

    <button
      onClick={() => setTagsExpanded((e) => !e)}
      className="mt-1 text-xs font-medium text-deep/50 underline-offset-2 hover:text-pine hover:underline md:hidden"
    >
      {tagsExpanded ? "Show fewer tags" : `Show all tags (${FILTER_TAGS.length})`}
    </button>

    {showAddPackage && onAddPackage && (
      <button
        onClick={onAddPackage}
        className="mt-6 w-full rounded-lg border border-dashed border-deep/30 px-6 py-4 text-left text-deep/60 transition-colors hover:border-pine/60 hover:text-pine"
      >
        + Add a new package...
      </button>
    )}

    {loading ? (
      <SkeletonGrid />
    ) : error ? (
      <div className="mt-12 rounded-2xl border border-deep/10 bg-surface px-6 py-12 text-center">
        <p className="font-serif text-xl text-deep">
          Couldn't load packages
        </p>
        <p className="mt-2 text-sm text-deep/60">{error}</p>
        <button
          onClick={retry}
          className="mt-6 rounded-md bg-moss px-6 py-2.5 text-sm font-semibold text-white transition hover:brightness-90"
        >
          Try again
        </button>
      </div>
    ) : filtered.length === 0 ? (
      <p className="mt-12 rounded-2xl border border-deep/10 bg-surface px-6 py-16 text-center text-deep/60">
        No packages match your search or filter.
      </p>
    ) : (
      <>
        <div
          id="cards"
          className="mt-2 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3"
        >
          {filtered.slice(0, visible).map((pkg) => (
            <PackageCard key={pkg._id} pkg={pkg} onBook={onBook} />
          ))}
        </div>

        {filtered.length > visible && (
          <div className="mt-12 flex justify-center">
            <button
              onClick={showMore}
              className="rounded-md border border-pine px-8 py-3 text-sm font-semibold text-pine transition-colors hover:bg-moss hover:text-white"
            >
              See more
            </button>
          </div>
        )}
      </>
    )}

    {!loading && !error && filtered.length > 0 && (
      <div className="mt-8 flex justify-center">
        <span className="text-xs tracking-wide text-deep/50">
          Showing {filtered.length} of {packages.length} packages
        </span>
      </div>
    )}
  </div>
</section>
  );
};

function SkeletonGrid() {
  return (
    <div
      id="cards"
      className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
    >
      {Array.from({ length: PER_PAGE }).map((_, i) => (
        <div
          key={i}
          className="animate-pulse overflow-hidden rounded-2xl border border-deep/10 bg-surface"
        >
          <div className="h-40 bg-moss/10" />
          <div className="space-y-3 p-4">
            <div className="h-4 w-2/3 rounded bg-moss/10" />
            <div className="h-3 w-1/3 rounded bg-moss/10" />
            <div className="h-3 w-full rounded bg-moss/10" />
            <div className="h-3 w-5/6 rounded bg-moss/10" />
          </div>
        </div>
      ))}
    </div>
  );
}

function SearchIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.35-4.35" />
    </svg>
  );
}
