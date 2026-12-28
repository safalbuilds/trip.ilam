import { Link, useSearchParams } from "react-router-dom";
import { FiCheckCircle, FiXCircle } from "react-icons/fi";
import { NavBar } from "../components/NavBar";
import { Footer } from "../components/Footer";

export default function PaymentComplete() {
  const [params] = useSearchParams();
  const status = params.get("status");
  const bookingId = params.get("bookingId");
  const success =
    status === "success" || status === "paid" || status === "pending";

  return (
    <div className="hero-bg flex min-h-screen flex-col">
      <NavBar openLogin={() => {}} openProfilePreview={() => {}} />

      <div className="flex flex-1 justify-center px-4 py-16 sm:px-6 sm:py-20">
        <div className="flex w-full max-w-md flex-col items-center gap-3 rounded-2xl border border-cream/15 bg-cream p-8 text-center text-deep">
          {success ? (
            <>
              <FiCheckCircle size={48} className="text-pine" />
              <h1 className="text-2xl font-bold">Payment successful!</h1>
              <p className="text-sm opacity-70">
                Your booking is confirmed{bookingId ? ` (ref: ${bookingId.slice(-6)})` : ""}.
                You'll find it under your profile.
              </p>
            </>
          ) : (
            <>
              <FiXCircle size={48} className="text-red-500" />
              <h1 className="text-2xl font-bold">Payment didn't go through</h1>
              <p className="text-sm opacity-70">
                The payment was cancelled or failed. No amount has been charged — feel free
                to try again.
              </p>
            </>
          )}

          <Link
            to="/"
            className="mt-4 w-full rounded-lg bg-moss py-2.5 font-semibold text-white transition-transform hover:brightness-90 hover:-translate-y-0.5"
          >
            Back to home
          </Link>
        </div>
      </div>

      <Footer />
    </div>
  );
}