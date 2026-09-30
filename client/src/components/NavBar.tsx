import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { FiUser, FiMenu, FiX } from "react-icons/fi";
import { useAuth } from "../context/AuthContext";
import { Avatar } from "./Avatar";

interface Props {
  openLogin: () => void;
  openProfilePreview: () => void;
}

// Absolute paths, not bare "#hash" — this bar renders on /packages/:id,
// /guide-apply and /payments/* too, where those anchors don't exist.
const NAV_LINKS = [
  { label: "Explore", to: "/#explore" },
  { label: "Guides", to: "/#guides" },
  { label: "Contact", to: "/#contact" },
];

export const NavBar = ({ openLogin, openProfilePreview }: Props) => {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const { user } = useAuth();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div
      id="nav-bar"
      className={`fixed inset-x-0 top-0 z-50 flex items-center justify-between gap-4 p-4 pb-2 transition-[background-color,box-shadow,border-color,backdrop-filter] duration-300 ${
        scrolled
          ? "border-b border-cream/10 bg-deep/70 shadow-[0_8px_24px_-8px_rgba(0,0,0,0.4)] backdrop-blur-md"
          : "border-b border-transparent"
      }`}
    >
      <a href="." className="font-serif inline-flex items-center whitespace-nowrap text-xl font-semibold tracking-tight text-cream drop-shadow-[0_2px_12px_rgba(32,200,120,0.25)] sm:text-2xl">
        <span className="text-pine mr-1.5">{"{ "}</span>
        Trip
        <span className="text-pine">.</span>
        <span className="text-pine">Ilam</span>
        <span className="text-pine ml-1.5">{" }"}</span>
      </a>

      <nav className="hidden items-center gap-7 md:flex">
        {NAV_LINKS.map((link) => (
          <Link
            key={link.to}
            to={link.to}
            className="group relative py-1.5 text-sm font-medium text-cream/80 transition-colors hover:text-pine"
          >
            {link.label}
            <span className="absolute inset-x-0 bottom-0 h-px origin-left scale-x-0 bg-pine transition-transform duration-300 group-hover:scale-x-100" />
          </Link>
        ))}
      </nav>

      <div className="flex items-center gap-3">
        <button
          onClick={() => (user ? openProfilePreview() : openLogin())}
          className="text-cream/70 p-1 transition-transform hover:scale-110"
          aria-label="Account"
        >
          {user ? (
            <Avatar name={user.name} src={user.avatar} className="size-8" />
          ) : (
            <FiUser className="size-5" />
          )}
        </button>

        <button
          onClick={() => setMenuOpen((o) => !o)}
          className="text-cream/70 p-1 transition-transform hover:scale-110 md:hidden"
          aria-label="Menu"
        >
          {menuOpen ? <FiX className="size-6" /> : <FiMenu className="size-6" />}
        </button>
      </div>

      {menuOpen && (
        <div className="absolute right-4 top-full mt-1 flex w-40 flex-col gap-1 rounded-2xl border border-cream/10 bg-deep/95 p-2 shadow-lg backdrop-blur-md md:hidden">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              onClick={() => setMenuOpen(false)}
              className="rounded-lg px-4 py-2 text-sm font-medium text-cream/80 transition-colors hover:bg-cream/10 hover:text-pine"
            >
              {link.label}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
};