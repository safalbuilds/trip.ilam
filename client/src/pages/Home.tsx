import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";

import { NavBar } from "../components/NavBar";
import { Hero } from "../components/Hero";
import { Intro } from "../components/Intro";
import { Explore } from "../components/Explore";
import { Guides } from "../components/Guides";
import { Contact } from "../components/Contact";
import { Footer } from "../components/Footer";
import { LoginPopup } from "../components/auth/LoginPopup";
import { RegisterPopup } from "../components/auth/RegisterPopup";
import { ProfilePreview } from "../components/profile/ProfilePreview";
import { LogoutPopup } from "../components/profile/LogoutPopup";
import { AddPackagePopup } from "../components/package/AddPackagePopup";
import { PaymentPortal } from "../components/booking/PaymentPortal";
import { useAuth } from "../context/AuthContext";
import type { Package } from "../types";

type PopupType = "login" | "register" | null;

export const Home = () => {
  const { user } = useAuth();

  const [popup, setPopup] = useState<PopupType>(null);
  const nav = useNavigate();
  const [profilePreview, setProfilePreview] = useState(false);
  const [logoutPopup, setLogoutPopup] = useState(false);
  const [showAddPackage, setShowAddPackage] = useState(false);
  const [bookingPackage, setBookingPackage] = useState<Package | null>(null);
  const [catalogVersion, setCatalogVersion] = useState(0);

  useEffect(() => {
    const reloadCatalog = () => setCatalogVersion((v) => v + 1);
    window.addEventListener("packages-changed", reloadCatalog);
    return () => window.removeEventListener("packages-changed", reloadCatalog);
  }, []);

  const handleBook = (pkg: Package) => {
    if (!user) {
      toast.error("Log in to book this package");
      setPopup("login");
      return;
    }
    setBookingPackage(pkg);
  };

  return (
    <div className="hero-bg min-h-screen">
      <NavBar
        openLogin={() => setPopup("login")}
        openProfilePreview={() => setProfilePreview(true)}
      />

      <Intro />

      <main>
        <Hero />

        <Explore
          onBook={handleBook}
          catalogVersion={catalogVersion}
          showAddPackage={user?.role === "guide"}
          onAddPackage={() => setShowAddPackage(true)}
        />

        <Guides />

        <Contact />

        <Footer />
      </main>

      {popup === "login" && (
        <LoginPopup closePopup={() => setPopup(null)} openRegister={() => setPopup("register")} />
      )}

      {popup === "register" && (
        <RegisterPopup closePopup={() => setPopup(null)} openLogin={() => setPopup("login")} />
      )}

      {profilePreview && user && (
        <ProfilePreview
          onClose={() => setProfilePreview(false)}
          openProfile={() => nav("/profile")}
          onLogout={() => setLogoutPopup(true)}
        />
      )}

      {logoutPopup && <LogoutPopup onClose={() => setLogoutPopup(false)} />}

      {showAddPackage && (
        <AddPackagePopup
          closePopup={() => setShowAddPackage(false)}
          onCreated={() => setCatalogVersion((v) => v + 1)}
        />
      )}

      {bookingPackage && (
        <PaymentPortal pkg={bookingPackage} onClose={() => setBookingPackage(null)} />
      )}
    </div>
  );
};