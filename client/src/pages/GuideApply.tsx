import { useEffect, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import toast from "react-hot-toast";
import { useNavigate } from "react-router-dom";
import { FiAlertCircle, FiArrowLeft, FiCheckCircle, FiClock } from "react-icons/fi";
import { NavBar } from "../components/NavBar";
import { Footer } from "../components/Footer";
import { LoginPopup } from "../components/auth/LoginPopup";
import { API, apiErrorMessage, getMe } from "../api";
import { useAuth } from "../context/AuthContext";
import type { GuideStatus, Me } from "../types";

const ACCEPTED_TYPES = ["application/pdf", "image/jpeg", "image/png", "image/webp"];
const MAX_SIZE = 5 * 1024 * 1024;

const inputClass =
  "w-full rounded-lg border border-deep/10 bg-surface px-4 py-3 text-sm text-deep outline-none transition focus:border-moss";

const labelClass = "text-xs font-semibold tracking-wide text-deep/80 uppercase";

const fileInputClass =
  "w-full cursor-pointer rounded-lg border border-dashed border-deep/20 bg-surface px-4 py-3 text-sm text-deep/60 file:mr-3 file:cursor-pointer file:rounded-md file:border-0 file:bg-moss file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white hover:border-moss/50";

export default function GuideApply() {
  const { user } = useAuth();
  const nav = useNavigate();

  const [form, setForm] = useState({ experience: "", languages: "", about: "" });
  const [citizenship, setCitizenship] = useState<File | null>(null);
  const [license, setLicense] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [popup, setPopup] = useState<"login" | "register" | null>(null);

  const [me, setMe] = useState<Me | null>(null);
  const [justApplied, setJustApplied] = useState(false);

  // Guide status lives on the server, not the token, so it has to be read
  // after login. Re-runs when `user` changes, which covers logging in through
  // the popup without losing the page you're on.
  useEffect(() => {
    if (!user) return;

    let active = true;
    getMe()
      .then((res) => {
        if (active) setMe(res);
      })
      .catch(() => {
        // Never block the form on a failed status read.
        if (active) setMe({ _id: user.id, guideApplication: { status: "none" } } as Me);
      });

    return () => {
      active = false;
    };
  }, [user]);

  // Derived rather than tracked, so logging out needs no extra state reset.
  const loaded = !!user && me?._id === user.id;
  const status: GuideStatus = loaded ? me!.guideApplication.status : "none";
  const checking = !!user && !loaded;

  const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const validateFile = (file: File) => {
    if (!ACCEPTED_TYPES.includes(file.type)) {
      toast.error("Only PDF, JPG, PNG, or WEBP files are allowed");
      return false;
    }
    if (file.size > MAX_SIZE) {
      toast.error("File must be under 5MB");
      return false;
    }
    return true;
  };

  const handleFile =
    (setter: (f: File | null) => void) => (e: ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0] || null;
      if (file && !validateFile(file)) {
        e.target.value = "";
        setter(null);
        return;
      }
      setter(file);
    };

  const uploadDocument = async (file: File, documentType: "citizenship" | "license") => {
    const { data } = await API.post("/guides/upload-url", { documentType, fileType: file.type });
    const res = await fetch(data.uploadUrl, { method: "PUT", body: file });
    // A failed upload still resolves, so without this the path gets recorded
    // and the application looks complete with a dead document behind it.
    if (!res.ok) {
      throw new Error("Upload failed");
    }
    return data.path;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    if (!citizenship) {
      toast.error("Citizenship document is required");
      return;
    }

    setUploading(true);
    try {
      const citizenshipPath = await uploadDocument(citizenship, "citizenship");
      const licensePath = license ? await uploadDocument(license, "license") : undefined;

      await API.post("/guides/apply", {
        experience: form.experience,
        languages: form.languages,
        about: form.about,
        documents: {
          citizenship: citizenshipPath,
          ...(licensePath && { license: licensePath }),
        },
      });

      toast.success("Application submitted");
      setJustApplied(true);
    } catch (err) {
      toast.error(apiErrorMessage(err, "Failed to apply"));
    } finally {
      setUploading(false);
    }
  };

  const approved = user?.role === "guide" || status === "approved";
  const pending = status === "pending" || justApplied;
  const rejected = status === "rejected";

  return (
    <div className="flex min-h-screen flex-col bg-cream text-deep">
      <NavBar
        openLogin={() => setPopup("login")}
        openProfilePreview={() => nav("/profile")}
      />
      <div className="hero-bg h-14" />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-24 sm:px-6 lg:pb-16">
        <button
          onClick={() => nav(-1)}
          className="mt-6 mb-4 flex items-center gap-1.5 text-sm text-deep/60 transition hover:text-deep"
        >
          <FiArrowLeft size={16} /> Back
        </button>

        <div className="max-w-2xl">
          <h1 className="font-serif text-3xl leading-tight text-deep sm:text-4xl">
            Become a Verified Guide
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-deep/80">
            Share the trails, homestays and side routes that only a local can show. Applications are
            reviewed by our team, usually within two to three days.
          </p>
        </div>

        {!user ? (
          <div className="mt-10 max-w-2xl rounded-2xl border border-deep/10 bg-surface p-8 text-center">
            <h2 className="font-serif text-xl text-deep">Log in to apply</h2>
            <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-deep/70">
              Applications are tied to your account so you can track the review and manage your
              packages once approved.
            </p>
            <button
              onClick={() => setPopup("login")}
              className="mt-6 rounded-md bg-moss px-6 py-2.5 text-sm font-semibold text-white transition hover:brightness-90"
            >
              Log in
            </button>
          </div>
        ) : checking ? (
          <div className="mt-10 max-w-2xl rounded-2xl border border-deep/10 bg-surface p-8">
            <div className="h-4 w-40 animate-pulse rounded bg-deep/10" />
            <div className="mt-3 h-3 w-full animate-pulse rounded bg-deep/10" />
            <div className="mt-2 h-3 w-2/3 animate-pulse rounded bg-deep/10" />
          </div>
        ) : approved ? (
          <div className="mt-10 max-w-2xl rounded-2xl border border-deep/10 bg-surface p-8">
            <span className="inline-flex items-center gap-1.5 rounded-md bg-moss/10 px-3 py-1 text-xs font-semibold text-moss">
              <FiCheckCircle size={13} /> Verified guide
            </span>
            <h2 className="mt-4 font-serif text-xl text-deep">
              You&apos;re already a verified guide
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-deep/70">
              Your profile is live and you can list packages travellers can book. There&apos;s
              nothing to apply for again.
            </p>
            <button
              onClick={() => nav("/profile")}
              className="mt-6 rounded-md bg-moss px-5 py-2.5 text-sm font-semibold text-white transition hover:brightness-90"
            >
              Go to your profile
            </button>
          </div>
        ) : pending ? (
          <div className="mt-10 max-w-2xl rounded-2xl border border-deep/10 bg-surface p-8">
            <span className="inline-flex items-center gap-1.5 rounded-md bg-amber/10 px-3 py-1 text-xs font-semibold text-amber-700">
              <FiClock size={13} /> Pending review
            </span>
            <h2 className="mt-4 font-serif text-xl text-deep">Your application is in review</h2>
            <p className="mt-2 text-sm leading-relaxed text-deep/70">
              Our team is going through your details and documents. You&apos;ll get access to guide
              tools as soon as it&apos;s approved — usually within two to three days.
            </p>
            <p className="mt-4 text-xs text-deep/50">
              Need to change something? Email us and we&apos;ll update your application.
            </p>
          </div>
        ) : (
          <div className="mt-10 max-w-2xl">
            {rejected && (
              <div className="mb-8 flex gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-5">
                <FiAlertCircle size={18} className="mt-0.5 shrink-0 text-amber-600" />
                <div>
                  <p className="text-sm font-semibold text-amber-900">
                    Your previous application wasn&apos;t approved
                  </p>
                  <p className="mt-1 text-sm leading-relaxed text-amber-800/80">
                    You can apply again below. If you&apos;re not sure why, email us first so we
                    can tell you what to fix.
                  </p>
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="flex flex-col gap-5">
              <div>
                <label htmlFor="experience" className={labelClass}>
                  Years of Experience
                </label>
                <input
                  id="experience"
                  name="experience"
                  onChange={handleChange}
                  className={`mt-2 ${inputClass}`}
                  placeholder="e.g. 3-5 years"
                />
              </div>

              <div>
                <label htmlFor="languages" className={labelClass}>
                  Languages Spoken
                </label>
                <input
                  id="languages"
                  name="languages"
                  onChange={handleChange}
                  className={`mt-2 ${inputClass}`}
                  placeholder="Nepali, English, Hindi"
                />
              </div>

              <div>
                <label htmlFor="about" className={labelClass}>
                  About Yourself
                </label>
                <textarea
                  id="about"
                  name="about"
                  onChange={handleChange}
                  rows={5}
                  className={`mt-2 resize-y ${inputClass}`}
                  placeholder="Tell travellers about the routes you know, the homestays you trust, and what makes your trips different."
                />
              </div>

              <div>
                <label htmlFor="citizenship" className={labelClass}>
                  Citizenship Document <span className="text-red-500">*</span>
                </label>
                <input
                  id="citizenship"
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png,.webp"
                  onChange={handleFile(setCitizenship)}
                  className={`mt-2 ${fileInputClass}`}
                />
                <p className="mt-2 text-xs text-deep/60">
                  PDF, JPG, PNG or WEBP — max 5MB. {citizenship ? `Selected: ${citizenship.name}` : ""}
                </p>
              </div>

              <div>
                <label htmlFor="license" className={labelClass}>
                  License Document <span className="text-deep/50">(optional)</span>
                </label>
                <input
                  id="license"
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png,.webp"
                  onChange={handleFile(setLicense)}
                  className={`mt-2 ${fileInputClass}`}
                />
                <p className="mt-2 text-xs text-deep/60">
                  {license ? `Selected: ${license.name}` : "A trekking or guiding licence, if you have one."}
                </p>
              </div>

              <button
                type="submit"
                disabled={uploading}
                className="mt-2 h-11 self-start rounded-md bg-moss px-7 text-sm font-semibold text-white transition hover:brightness-90 disabled:opacity-40"
              >
                {uploading ? "Uploading..." : "Submit Application"}
              </button>
            </form>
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
    </div>
  );
}
