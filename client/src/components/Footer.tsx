import { Link } from "react-router-dom";
import { FiMail, FiPhone, FiMapPin, FiInstagram, FiFacebook } from "react-icons/fi";

const FOOTER_LINKS = [
  { label: "Explore packages", to: "/#explore" },
  { label: "Verified guides", to: "/#guides" },
  { label: "Get in touch", to: "/#contact" },
  { label: "Become a guide", to: "/guide-apply" },
];

export const Footer = () => {
  return (
    <footer className="border-t border-cream/10 bg-deep px-[6vw] pb-24 pt-20 lg:pb-12">
      <div className="mx-auto w-full max-w-275">
        <div className="grid gap-14 md:grid-cols-[1.2fr_1fr_1fr] md:gap-12">
          <div>
            <Link
              to="/"
              className="font-serif inline-flex items-center whitespace-nowrap text-xl font-semibold tracking-tight text-cream drop-shadow-[0_2px_12px_rgba(32,200,120,0.25)] sm:text-2xl"
            >
              <span className="text-pine mr-1.5">{"{ "}</span>
              Trip
              <span className="text-pine">.</span>
              <span className="text-pine">Ilam</span>
              <span className="text-pine ml-1.5">{" }"}</span>
            </Link>
            <p className="mt-5 max-w-[42ch] text-sm leading-relaxed text-cream/75">
              Hand-picked trips, homestays and verified local guides from the tea
              gardens of Ilam, Nepal.
            </p>

            <div className="mt-7 flex gap-3">
              <a
                href="https://instagram.com"
                target="_blank"
                rel="noreferrer"
                aria-label="Instagram"
                className="grid size-9 place-items-center rounded-full border border-cream/25 text-cream/80 transition-colors hover:border-pine hover:text-pine"
              >
                <FiInstagram className="size-4" />
              </a>
              <a
                href="https://facebook.com"
                target="_blank"
                rel="noreferrer"
                aria-label="Facebook"
                className="grid size-9 place-items-center rounded-full border border-cream/25 text-cream/80 transition-colors hover:border-pine hover:text-pine"
              >
                <FiFacebook className="size-4" />
              </a>
            </div>
          </div>

          <div>
            <p className="text-xs uppercase tracking-[0.25em] text-pine">Explore</p>
            <ul className="mt-5 space-y-4 text-sm">
              {FOOTER_LINKS.map((item) => (
                <li key={item.label}>
                  <Link
                    to={item.to}
                    className="text-cream/85 transition-colors hover:text-pine"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="text-xs uppercase tracking-[0.25em] text-pine">Contact</p>
            <ul className="mt-5 space-y-4 text-sm text-cream/85">
              <li className="flex items-start gap-2.5">
                <FiMapPin className="mt-0.5 shrink-0 text-pine" />
                <span>Ilam -10, Godak, Ilam, Nepal</span>
              </li>
              <li>
                <a
                  href="mailto:namaste@tripilam.com"
                  className="flex items-center gap-2.5 transition-colors hover:text-pine"
                >
                  <FiMail className="shrink-0 text-pine" />
                  namaste@tripilam.com
                </a>
              </li>
              <li>
                <a
                  href="tel:+9779810000000"
                  className="flex items-center gap-2.5 transition-colors hover:text-pine"
                >
                  <FiPhone className="shrink-0 text-pine" />
                  +977 981-0000000
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-14 flex flex-col items-center justify-between gap-4 border-t border-cream/10 pt-8 text-sm text-cream/60 sm:flex-row">
          <p>© {new Date().getFullYear()} Trip.Ilam. All rights reserved.</p>
          <p>Made with care in Ilam, Nepal</p>
        </div>
      </div>
    </footer>
  );
};