import { useState } from "react";
import toast from "react-hot-toast";
import { FiX, FiLock } from "react-icons/fi";
import { API, apiErrorMessage } from "../../api";
import type { Package, PaymentMethod } from "../../types";

interface Props {
  pkg: Package;
  onClose: () => void;
}

type Gateway = "esewa" | "khalti";

// eSewa's epay v2 API is form-submission based — the browser (not fetch/XHR)
// has to do the POST to the hosted payment page.
const submitEsewaForm = (formUrl: string, fields: Record<string, string | number>) => {
  const form = document.createElement("form");
  form.method = "POST";
  form.action = formUrl;

  Object.entries(fields).forEach(([name, value]) => {
    const input = document.createElement("input");
    input.type = "hidden";
    input.name = name;
    input.value = String(value);
    form.appendChild(input);
  });

  document.body.appendChild(form);
  form.submit();
};

export const PaymentPortal = ({ pkg, onClose }: Props) => {
  const [travelers, setTravelers] = useState(1);
  const [loading, setLoading] = useState<Gateway | null>(null);

  const total = pkg.price * travelers;

  const initiate = async (method: PaymentMethod, gateway: Gateway) => {
    setLoading(gateway);
    try {
      const bookingRes = await API.post("/booking", {
        packageId: pkg._id,
        travelerCount: travelers,
        method,
      });
      const booking = bookingRes.data;

      const res = await API.post("/payments/initiate", { bookingId: booking._id });

      if (gateway === "esewa" && res.data.formUrl) {
        submitEsewaForm(res.data.formUrl, res.data.fields);
        // browser is navigating away to eSewa now — no need to clear loading
      } else if (gateway === "khalti" && res.data.paymentUrl) {
        window.location.href = res.data.paymentUrl;
      } else {
        toast.error("Couldn't start checkout");
        setLoading(null);
      }
    } catch (err) {
      toast.error(apiErrorMessage(err, "Couldn't start checkout"));
      setLoading(null);
    }
  };

  return (
    <>
      <div className="fixed inset-0 z-40 bg-black/60" onClick={onClose} />

      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div className="relative max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl bg-cream text-deep shadow-2xl">
          <div className="flex items-center justify-between p-4">
            <span className="flex items-center gap-2 text-lg font-serif">
              <FiLock size={15} className="text-deep/50" /> Trip Permit — Checkout
            </span>
            <button type="button" onClick={onClose} className="text-deep/60 hover:scale-110">
              <FiX size={20} />
            </button>
          </div>

          <div className="flex flex-col gap-4 px-5 pb-5">
            <div className="flex justify-between rounded-lg bg-moss/10 p-3">
              <div>
                <p className="font-serif">{pkg.name}</p>
                <p className="text-xs text-deep/60">by {pkg.guide?.name}</p>
              </div>
              <p className="font-semibold">Rs. {pkg.price}/person</p>
            </div>

            <div>
              <label className="text-sm text-deep/60">Travelers</label>
              <div className="mt-1 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setTravelers((t) => Math.max(1, t - 1))}
                  className="h-8 w-8 rounded-md border border-deep/15 font-bold"
                >
                  -
                </button>
                <span className="w-6 text-center">{travelers}</span>
                <button
                  type="button"
                  onClick={() => setTravelers((t) => Math.min(20, t + 1))}
                  className="h-8 w-8 rounded-md border border-deep/15 font-bold"
                >
                  +
                </button>
              </div>
            </div>

            <div className="border-dashed flex justify-between border-y pt-4 pb-2">
              <span className="text-sm text-deep/60">Total</span>
              <span className="font-serif text-xl">Rs. {total.toLocaleString()}</span>
            </div>

            <div className="flex flex-col gap-3">
              <label className="-mb-1 text-sm text-deep/60">Pay with</label>

              <button
                onClick={() => initiate("esewa", "esewa")}
                disabled={loading !== null}
                className="w-full rounded-md py-3 font-semibold text-white disabled:opacity-50"
                style={{ backgroundColor: "#60BB46" }}
              >
                {loading === "esewa" ? "Redirecting to eSewa..." : "Pay with eSewa"}
              </button>

              <button
                onClick={() => initiate("khalti", "khalti")}
                disabled={loading !== null}
                className="w-full rounded-md py-3 font-semibold text-white disabled:opacity-50"
                style={{ backgroundColor: "#5C2D91" }}
              >
                {loading === "khalti" ? "Redirecting to Khalti..." : "Pay with Khalti"}
              </button>
            </div>

            <p className="flex items-center justify-center gap-1 text-center text-xs text-deep/60">
              <FiLock size={11} /> You'll be redirected to complete payment securely.
            </p>
          </div>
        </div>
      </div>
    </>
  );
};