import { useEffect } from "react";
import { BrowserRouter, Route, Routes, useLocation } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import { AuthProvider } from "./context/AuthContext";
import { Home } from "./pages/Home";
import PackagePage from "./pages/PackagePage";
import PaymentComplete from "./pages/PaymentComplete";
import GuideApply from "./pages/GuideApply";
import ProfilePage from "./pages/ProfilePage";

// React Router doesn't restore the hash on navigation the way a native browser
// does, so "/#guides" would change the URL without ever reaching the section.
// Deferred a frame so the target route has committed its DOM first.
const ScrollToHash = () => {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (!hash) return;

    const id = hash.slice(1);
    const raf = requestAnimationFrame(() => {
      document.getElementById(id)?.scrollIntoView();
    });

    return () => cancelAnimationFrame(raf);
  }, [pathname, hash]);

  return null;
};

export const App = () => {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Toaster />
        <ScrollToHash />
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/packages/:id" element={<PackagePage />} />
          <Route path="/payments/complete" element={<PaymentComplete />} />
          <Route path="/payments/failed" element={<PaymentComplete />} />
          <Route path="/bookings/:id" element={<PaymentComplete />} />
          <Route path="/guide-apply" element={<GuideApply />} />
          <Route path="/profile" element={<ProfilePage />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
};