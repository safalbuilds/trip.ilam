import { Link } from "react-router-dom";
import { BsStarFill } from "react-icons/bs";
import type { Package } from "../types";

interface Props {
  pkg: Package;
  onBook: (pkg: Package) => void;
}

export const PackageCard = ({ pkg, onBook }: Props) => {
  const cover = pkg.images?.[0];

  return (
    <div className="flex w-full flex-col overflow-hidden rounded-2xl border border-deep/10 bg-surface transition-all duration-200 hover:-translate-y-1 hover:border-pine/50 hover:shadow-lg hover:shadow-pine/10">
      <Link to={`/packages/${pkg.slug}`} className="flex flex-1 flex-col">
        <div className="flex h-40 w-full items-center justify-center overflow-hidden bg-moss/10">
          {cover ? (
            <img src={cover} alt={pkg.name} className="h-full w-full object-cover" />
          ) : (
            <span className="font-serif text-4xl text-moss/30">{pkg.name.charAt(0)}</span>
          )}
        </div>

        <div className="flex flex-col gap-3 p-5">
          <div className="flex items-start justify-between gap-3">
            <span className="font-display text-lg leading-snug text-deep min-w-0 line-clamp-2 sm:text-xl">
              {pkg.name}
            </span>
            <span className="flex shrink-0 flex-col items-end gap-0 leading-none">
              <span className="flex items-center gap-1 text-sm font-medium text-moss">
                <BsStarFill size={11} /> 4.9
              </span>
              {pkg.duration && (
                <span className="text-[10px] text-deep/60">{pkg.duration}</span>
              )}
            </span>
          </div>

          {pkg.tags && pkg.tags.length > 0 && (
            <div className="flex items-center gap-1.5 overflow-hidden">
              {pkg.tags.slice(0, 3).map((tag) => (
                <span
                  key={tag}
                  className="shrink-0 rounded border border-deep/15 px-2 py-0.5 text-xs text-deep/60"
                >
                  {tag}
                </span>
              ))}
              {pkg.tags.length > 3 && (
                <span className="shrink-0 rounded bg-deep/10 px-2 py-0.5 text-xs font-medium text-deep/60">
                  +{pkg.tags.length - 3}
                </span>
              )}
            </div>
          )}

          <p className="text-sm leading-relaxed text-deep/70 line-clamp-2">{pkg.description}</p>
        </div>
      </Link>

      {/* the "stub" — torn from the rest of the permit, price + action live here */}
      <div className="mx-2 flex items-center justify-between gap-3 px-4 pb-4">
        <div className="flex min-w-0 flex-col leading-none">
          <span className="whitespace-nowrap font-display text-deep h-6">
            <span className="text-sm font-medium text-deep/60">Rs.</span>{" "}
            <span className="text-2xl font-semibold text-moss">{pkg.price}</span>
          </span>
          <span className=" text-[11px] text-deep/50">/person</span>
        </div>

        <button
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onBook(pkg);
          }}
          className="shrink-0 rounded-md bg-moss px-4 py-1.5 text-sm font-semibold text-white transition hover:brightness-90"
        >
          Book Now
        </button>
      </div>
    </div>
  );
};