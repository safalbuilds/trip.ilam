import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { FiArrowLeft } from "react-icons/fi";
import { NavBar } from "../components/NavBar";
import { Footer } from "../components/Footer";
import { LoginPopup } from "../components/auth/LoginPopup";
import { Profile } from "../components/profile/Profile";
import { LogoutPopup } from "../components/profile/LogoutPopup";
import { useAuth } from "../context/AuthContext";

export default function ProfilePage() {
  const { user } = useAuth();
  const nav = useNavigate();

  const [popup, setPopup] = useState<"login" | "register" | null>(null);
  const [logoutPopup, setLogoutPopup] = useState(false);

  return (
    <div className="flex min-h-screen flex-col bg-cream text-deep">
      <NavBar
        openLogin={() => setPopup("login")}
        openProfilePreview={() => nav("/profile")}
      />
      <div className="hero-bg h-14" />

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 pb-24 sm:px-6 lg:pb-16">
        <button
          onClick={() => nav(-1)}
          className="mt-6 mb-4 flex items-center gap-1.5 text-sm text-deep/60 transition hover:text-deep"
        >
          <FiArrowLeft size={16} /> Back
        </button>

        {user ? (
          <Profile onLogout={() => setLogoutPopup(true)} />
        ) : (
          <div className="rounded-2xl border border-deep/10 bg-surface p-8 text-center">
            <h1 className="font-serif text-2xl text-deep">Log in to view your profile</h1>
            <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-deep/70">
              Your bookings, packages and guide applications all live here.
            </p>
            <button
              onClick={() => setPopup("login")}
              className="mt-6 rounded-md bg-moss px-6 py-2.5 text-sm font-semibold text-white transition hover:brightness-90"
            >
              Log in
            </button>
          </div>
        )}
      </main>

      <Footer />

      {popup === "login" && (
        <LoginPopup
          closePopup={() => setPopup(null)}
          openRegister={() => setPopup("register")}
        />
      )}

      {logoutPopup && <LogoutPopup onClose={() => setLogoutPopup(false)} />}
    </div>
  );
}
