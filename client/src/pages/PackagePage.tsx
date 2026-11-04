import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import toast from "react-hot-toast";
import { FiArrowLeft } from "react-icons/fi";
import { MdLocationOn } from "react-icons/md";
import { BsStarFill } from "react-icons/bs";

import { NavBar } from "../components/NavBar";
import { Footer } from "../components/Footer";
import { LoginPopup } from "../components/auth/LoginPopup";
import { RegisterPopup } from "../components/auth/RegisterPopup";
import { ProfilePreview } from "../components/profile/ProfilePreview";
import { LogoutPopup } from "../components/profile/LogoutPopup";
import { PaymentPortal } from "../components/booking/PaymentPortal";
import { useAuth } from "../context/AuthContext";
import { API } from "../api";
import type { Package } from "../types";

type PopupType = "login" | "register" | null;

export default function PackagePage() {
  const { id } = useParams<{ id: string }>();
  const nav = useNavigate();
  const { user } = useAuth();

  const [pkg, setPkg] = useState<Package | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeImage, setActiveImage] = useState(0);

  const [popup, setPopup] = useState<PopupType>(null);
  const [profilePreview, setProfilePreview] = useState(false);
  const [logoutPopup, setLogoutPopup] = useState(false);
  const [showPayment, setShowPayment] = useState(false);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      setLoading(true);
      try {
        const res = await API.get(`/packages/${id}`);
        if (!cancelled) setPkg(res.data);
      } catch {
        if (!cancelled) setPkg(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [id]);

  const handleBookClick = () => {
    if (!user) {
      toast.error("Log in to book this package");
      setPopup("login");
      return;
    }
    setShowPayment(true);
  };

  return (
    <div className="flex min-h-screen flex-col bg-cream text-deep">
      <NavBar
        openLogin={() => setPopup("login")}
        openProfilePreview={() => setProfilePreview(true)}
      />

      <div className="hero-bg h-14" />

      <div className="mx-auto w-full max-w-5xl flex-1 px-4 pb-24 sm:px-6 lg:pb-16">
        <button
          onClick={() => nav(-1)}
          className="mb-4 flex items-center gap-1 text-sm text-deep/60 hover:text-deep mt-4"
        >
          <FiArrowLeft size={16} /> Back
        </button>

        {loading ? (
          <div className="mt-2 flex flex-col gap-4 animate-pulse">
            <div className="h-72 w-full rounded-2xl bg-moss/30 sm:h-96" />
            <div className="h-8 w-2/3 rounded bg-moss/30" />
            <div className="h-4 w-1/3 rounded bg-moss/30" />
          </div>
        ) : !pkg ? (
          <div className="py-20 text-center">
            <p className="mb-4 text-deep/60">
              This package doesn't exist or was removed.
            </p>
            <Link to="/" className="underline text-pine">
              Go back home
            </Link>
          </div>
        ) : (
          <div className="mt-2 grid grid-cols-1 gap-8 lg:grid-cols-3">
            <div className="flex flex-col gap-4 lg:col-span-2">
              <div className="flex h-72 w-full items-center justify-center overflow-hidden rounded-2xl bg-moss/10 text-deep/50 sm:h-96">
                {pkg.images && pkg.images.length > 0 ? (
                  <img
                    src={pkg.images[activeImage]}
                    alt={pkg.name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  "No image yet"
                )}
              </div>

              {pkg.images && pkg.images.length > 1 && (
                <div className="flex gap-2 overflow-x-auto">
                  {pkg.images.map((img, i) => (
                    <button
                      key={img}
                      onClick={() => setActiveImage(i)}
                      className={`h-16 w-24 shrink-0 overflow-hidden rounded-lg border-2 ${
                        i === activeImage ? "border-pine" : "border-transparent"
                      }`}
                    >
                      <img
                        src={img}
                        alt=""
                        className="h-full w-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}

              <div className="flex items-start justify-between gap-4">
                <div>
                  <h1 className="font-serif text-2xl leading-tight text-deep sm:text-3xl md:text-4xl">
                    {pkg.name}
                  </h1>
                  <p className="mt-1 text-deep/60">by {pkg.guide?.name}</p>
                </div>
                <span className="flex shrink-0 items-center gap-1 font-semibold text-pine">
                  <BsStarFill size={14} /> 4.9
                </span>
              </div>

              {pkg.duration && (
                <span className="text-sm font-medium text-deep/80">
                  Duration: {pkg.duration}
                </span>
              )}

              <div className="flex flex-wrap gap-4 text-sm text-deep/60">
                {pkg.Location?.address && (
                  <span>
                    {pkg.Location.mapUrl && (
                      <a
                        href={pkg.Location.mapUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="ml-1 underline flex items-center gap-1 max-w-52 truncate"
                      >
                        <MdLocationOn size={16} />
                        {pkg.Location?.address}
                      </a>
                    )}
                  </span>
                )}
              </div>

              {pkg.tags && pkg.tags.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {pkg.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded border border-deep/20 px-2 py-0.5 text-xs text-deep/60"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}

              <div>
                <h2 className="mb-2 font-serif text-xl text-deep">
                  About this trip
                </h2>
                <p className="text-sm leading-relaxed whitespace-pre-line text-deep/80">
                  {pkg.description || "No description provided yet."}
                </p>
              </div>
            </div>

            <div className="lg:col-span-1">
              <div className="sticky top-6 overflow-hidden rounded-2xl border border-deep/10 bg-surface text-deep">
                <div className="flex flex-col gap-3 p-5">
                  <div className="flex items-baseline gap-1">
                    <span className="font-serif text-2xl">Rs. {pkg.price}</span>
                    <span className="text-sm text-deep/60">/person</span>
                  </div>
                  <p className="text-xs text-deep/60">
                    You won't be charged until you complete checkout.
                  </p>
                </div>

                <div className="mx-5">
                  <button
                    onClick={handleBookClick}
                    className="mb-4 mt-4 w-full rounded-md bg-moss py-2.5 font-semibold text-white transition hover:brightness-90"
                  >
                    Book Now
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      <Footer />

      {pkg && !loading && (
        <div className="fixed bottom-0 left-0 right-0 z-30 flex items-center justify-between gap-3 border-t border-cream/10 bg-deep/95 px-4 py-3 lg:hidden">
          <div className="min-w-0">
            <p className="truncate text-sm text-cream/80">{pkg.name}</p>
            <span className="font-serif text-lg text-cream">
              Rs. {pkg.price}{" "}
              <span className="text-xs text-cream/60">/person</span>
            </span>
          </div>
          <button
            onClick={handleBookClick}
            className="shrink-0 rounded-md bg-moss px-6 py-2.5 font-semibold text-white transition hover:brightness-90"
          >
            Book Now
          </button>
        </div>
      )}

      {popup === "login" && (
        <LoginPopup
          closePopup={() => setPopup(null)}
          openRegister={() => setPopup("register")}
        />
      )}

      {popup === "register" && (
        <RegisterPopup
          closePopup={() => setPopup(null)}
          openLogin={() => setPopup("login")}
        />
      )}

      {profilePreview && user && (
        <ProfilePreview
          onClose={() => setProfilePreview(false)}
          openProfile={() => nav("/profile")}
          onLogout={() => setLogoutPopup(true)}
        />
      )}


      {logoutPopup && <LogoutPopup onClose={() => setLogoutPopup(false)} />}

      {showPayment && pkg && (
        <PaymentPortal pkg={pkg} onClose={() => setShowPayment(false)} />
      )}
    </div>
  );
}
