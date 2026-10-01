import { useEffect, useRef, useState, type MouseEvent } from "react";
import { FiEdit2, FiLogOut, FiMail, FiPlus, FiTrash2 } from "react-icons/fi";
import toast from "react-hot-toast";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { API, apiErrorMessage } from "../../api";
import type { Booking, BookingStatus, Package } from "../../types";
import { PaymentPortal } from "../booking/PaymentPortal";
import { EditPackagePopup } from "../package/EditPackagePopup";
import { AddPackagePopup } from "../package/AddPackagePopup";
import { Avatar } from "../Avatar";

interface Props {
  onLogout: () => void;
}

interface PendingGuide {
  _id: string;
  name: string;
  email: string;
  contact: string;
  guideApplication: {
    status: string;
    experience?: string;
    languages?: string;
    about?: string;
    documents?: {
      citizenship?: string;
      license?: string;
    };
  };
}

const STATUS_STYLES: Record<BookingStatus, string> = {
  paid: "bg-pine text-white",
  pending: "bg-pine/20 text-pine",
  failed: "bg-red-100 text-red-500",
  cancelled: "bg-red-100 text-red-500",
};

export const Profile = ({ onLogout }: Props) => {
  const { user, login, refreshUser } = useAuth();
  const nav = useNavigate();

  const [pending, setPending] = useState<PendingGuide[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [myPackages, setMyPackages] = useState<Package[]>([]);
  const [allPackages, setAllPackages] = useState<Package[]>([]);
  const [bookingPkg, setBookingPkg] = useState<Package | null>(null);
  const [editingPkg, setEditingPkg] = useState<Package | null>(null);
  const [addingPkg, setAddingPkg] = useState(false);
  const [deletingPkg, setDeletingPkg] = useState<Package | null>(null);
  const [editing, setEditing] = useState(false);
  const [nameInput, setNameInput] = useState("");
  const [contactInput, setContactInput] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const avatarInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    refreshUser();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadPending = async () => {
    try {
      const res = await API.get("/guides/pending");
      setPending(res.data);
    } catch (err) {
      toast.error(apiErrorMessage(err, "Failed to load applications"));
    }
  };

  const loadMyPackages = async () => {
    try {
      const res = await API.get(`/packages?guide=${user?.id}`);
      setMyPackages(res.data);
    } catch (err) {
      toast.error(apiErrorMessage(err, "Failed to load packages"));
    }
  };

  const deletePackage = async () => {
    if (!deletingPkg) return;
    try {
      await API.delete(`/packages/${deletingPkg._id}`);
      toast.success("Package deleted");
      setDeletingPkg(null);
      loadMyPackages();
      window.dispatchEvent(new CustomEvent("packages-changed"));
    } catch (err) {
      toast.error(apiErrorMessage(err, "Failed to delete package"));
    }
  };

  useEffect(() => {
    if (!user) return;
    let cancelled = false;

    (async () => {
      const guide = user.role === "guide";

      const requests: Promise<void>[] = [
        API.get("/booking/mine")
          .then((res) => {
            if (!cancelled) setBookings(res.data);
          })
          .catch((err) => {
            toast.error(apiErrorMessage(err, "Failed to load bookings"));
          }),
        (guide ? API.get(`/packages?guide=${user.id}`) : API.get("/packages"))
          .then((res) => {
            if (cancelled) return;
            if (guide) setMyPackages(res.data);
            else setAllPackages(res.data);
          })
          .catch((err) => {
            toast.error(apiErrorMessage(err, "Failed to load packages"));
          }),
      ];

      if (user.role === "admin") {
        requests.push(
          API.get("/guides/pending")
            .then((res) => {
              if (!cancelled) setPending(res.data);
            })
            .catch((err) => {
              toast.error(apiErrorMessage(err, "Failed to load applications"));
            })
        );
      }

      await Promise.all(requests);
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, user?.role]);

  const approve = async (id: string) => {
    try {
      await API.patch(`/guides/approve/${id}`);
      toast.success("Guide approved");
      loadPending();
    } catch (err) {
      toast.error(apiErrorMessage(err, "Failed to approve"));
    }
  };

  const reject = async (id: string) => {
    try {
      await API.patch(`/guides/reject/${id}`);
      toast.success("Application rejected");
      loadPending();
    } catch (err) {
      toast.error(apiErrorMessage(err, "Failed to reject"));
    }
  };

  const getDocumentUrl = async (guideId: string, type: "citizenship" | "license") => {
    try {
      const res = await API.get(`/guides/document-url/${guideId}`, {
        params: { type },
      });
      window.open(res.data.url, "_blank");
    } catch (err) {
      toast.error(apiErrorMessage(err, "Couldn't load document"));
    }
  };

  const startEditing = () => {
    setNameInput(user?.name ?? "");
    setContactInput(user?.contact ?? "");
    setEditing(true);
  };

  const uploadAvatar = async (file: File) => {
    try {
      setUploadingAvatar(true);
      const { data } = await API.post("/auth/avatar-url", {
        fileType: file.type,
      });
      await fetch(data.uploadUrl, { method: "PUT", body: file });
      const res = await API.patch("/auth/me", { avatar: data.path });
      login(res.data.token);
      toast.success("Profile picture updated");
    } catch (err) {
      toast.error(apiErrorMessage(err, "Couldn't upload profile picture"));
    } finally {
      setUploadingAvatar(false);
    }
  };

  const saveProfile = async () => {
    if (!nameInput.trim() || !contactInput.trim()) {
      toast.error("Name and contact cannot be empty");
      return;
    }
    try {
      setSavingProfile(true);
      const res = await API.patch("/auth/me", {
        name: nameInput,
        contact: contactInput,
      });
      login(res.data.token);
      setEditing(false);
      toast.success("Profile updated");
    } catch (err) {
      toast.error(apiErrorMessage(err, "Failed to update profile"));
    } finally {
      setSavingProfile(false);
    }
  };

  if (!user) return null;

  const links = [
    { id: "info", label: "Info" },
    { id: "bookings", label: "My Bookings" },
    { id: "packages", label: user.role === "guide" ? "My Packages" : "Packages" },
    ...(user.role === "admin" ? [{ id: "pending", label: "Pending Guides" }] : []),
  ];

  // replaceState, not pushState: hopping between sections shouldn't stack history
  // entries, so one Back press leaves the page instead of walking every link.
  const jumpTo = (e: MouseEvent<HTMLAnchorElement>, id: string) => {
    e.preventDefault();
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
    window.history.replaceState(null, "", `#${id}`);
  };

  return (
    <>
      <div className="w-full overflow-hidden rounded-2xl border border-deep/10 bg-surface text-deep">

          <div className="relative h-32 rounded-t-2xl bg-moss">
            <div className="absolute -bottom-10 left-5">
              <Avatar
                name={user.name}
                src={user.avatar}
                className="size-24 border-4 border-surface text-2xl"
              />
              <button
                onClick={() => avatarInputRef.current?.click()}
                disabled={uploadingAvatar}
                title="Change photo"
                className="absolute -bottom-1 -right-1 grid size-8 place-items-center rounded-full border border-deep/10 bg-moss text-xs text-white shadow hover:brightness-90"
              >
                <FiEdit2 className="size-4" />
              </button>
            </div>
          </div>

          <input
            ref={avatarInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) uploadAvatar(file);
              e.target.value = "";
            }}
          />

          <nav className="flex flex-wrap items-center gap-6 px-5 pt-14">
            {links.map((link) => (
              <a
                key={link.id}
                href={`#${link.id}`}
                onClick={(e) => jumpTo(e, link.id)}
                className="group relative py-1.5 text-sm font-medium text-deep/70 transition-colors hover:text-pine"
              >
                {link.label}
                <span className="absolute inset-x-0 bottom-0 h-px origin-left scale-x-0 bg-pine transition-transform duration-300 group-hover:scale-x-100" />
              </a>
            ))}
          </nav>

          <section id="info" className="px-5 pt-5 pb-4">
            {editing ? (
              <>
                <label className="block text-sm font-medium">Name</label>
                <input
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-deep/15 bg-cream px-3 py-2 text-deep outline-0 focus:border-pine"
                />
                <label className="mt-3 block text-sm font-medium">Contact</label>
                <input
                  value={contactInput}
                  onChange={(e) => setContactInput(e.target.value)}
                  placeholder="Phone or WhatsApp number"
                  className="mt-1 w-full rounded-lg border border-deep/15 bg-cream px-3 py-2 text-deep outline-0 focus:border-pine"
                />
                <div className="mt-4 flex gap-2">
                  <button
                    onClick={() => setEditing(false)}
                    className="flex-1 rounded-lg border border-deep/15 py-2 text-sm"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={saveProfile}
                    disabled={savingProfile}
                    className="flex-1 rounded-lg bg-moss py-2 text-sm font-semibold text-white hover:brightness-90 disabled:opacity-60"
                  >
                    {savingProfile ? "Saving..." : "Save"}
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="flex items-center justify-between gap-2">
                  <p className="text-base font-medium">{user.name}</p>
                  <button
                    onClick={startEditing}
                    className="flex shrink-0 items-center gap-1 rounded-lg border border-deep/15 px-3 py-1.5 text-sm hover:bg-pine/5"
                  >
                    <FiEdit2 className="h-3 w-3" /> Edit profile
                  </button>
                </div>

                <div className="mt-2 flex items-center gap-2 text-sm opacity-70">
                  <FiMail className="h-4 w-4" />
                  <span>{user.email}</span>
                </div>

                {user.contact && (
                  <div className="mt-1 text-sm opacity-70">Contact: {user.contact}</div>
                )}

                <div className="mt-3 border-t border-deep/10 pt-3">
                  <span className="text-sm opacity-70">Role: </span>
                  <span className="text-sm font-medium capitalize">{user.role}</span>
                </div>
              </>
            )}

            {user.role === "user" && (
              <button
                onClick={() => nav("/guide-apply")}
                className="mt-3 w-full rounded-lg border border-deep/15 py-2 text-sm"
              >
                Apply to become a Guide
              </button>
            )}
          </section>

          <section id="bookings" className="border-t border-deep/10 px-5 py-4">
            <h2 className="font-display text-2xl font-semibold tracking-tight text-moss">
              My Bookings
            </h2>

            <div className="mt-3 flex flex-col gap-3">
              {bookings.length === 0 && (
                <p className="text-sm opacity-70">You haven't booked any trips yet.</p>
              )}

              {bookings.map((b) => (
                <Link
                  key={b._id}
                  to={`/packages/${b.package.slug}`}
                  className="flex gap-3 rounded-lg border border-deep/10 p-3 hover:bg-pine/5"
                >
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-moss/10">
                    {b.package.images?.[0] ? (
                      <img src={b.package.images[0]} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <span className="text-xs text-deep/50">n/a</span>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{b.package.name}</p>
                    <p className="text-xs opacity-70">
                      by {b.package.guide?.name} · Rs. {b.amount.toLocaleString()}
                    </p>

                    <div className="mt-1 flex items-center gap-2">
                      <span
                        className={`rounded px-2 py-0.5 text-xs capitalize ${STATUS_STYLES[b.status]}`}
                      >
                        {b.status}
                      </span>
                      <span className="text-xs opacity-50">
                        {new Date(b.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </section>

          <section id="packages" className="border-t border-deep/10 px-5 py-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-2xl font-semibold tracking-tight text-moss">
                {user.role === "guide" ? "My Packages" : "Packages"}
              </h2>

              {user.role === "guide" && (
                <button
                  onClick={() => setAddingPkg(true)}
                  className="flex items-center gap-1.5 rounded-md bg-moss px-3 py-1.5 text-sm font-semibold text-white transition hover:brightness-90"
                >
                  <FiPlus className="h-4 w-4" /> Add Package
                </button>
              )}
            </div>

            <p className="mt-1 text-sm opacity-60">
              {user.role === "guide"
                ? "Every trip you have listed, with options to edit or remove it."
                : "Browse the trips available to book."}
            </p>

            {user.role === "guide" ? (
              <div className="mt-3 flex flex-col gap-3">
                {myPackages.length === 0 && (
                  <p className="text-sm opacity-70">You haven't listed any packages yet.</p>
                )}

                {myPackages.map((p) => (
                  <div key={p._id} className="rounded-lg border border-deep/10 p-3">
                    <Link to={`/packages/${p.slug}`} className="flex gap-3 hover:bg-pine/5">
                      <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-moss/10">
                        {p.images?.[0] ? (
                          <img src={p.images[0]} alt="" className="h-full w-full object-cover" />
                        ) : (
                          <span className="text-xs text-deep/50">n/a</span>
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium">{p.name}</p>
                        <p className="text-xs opacity-70">Rs. {p.price.toLocaleString()}/person</p>
                        {p.duration && <p className="text-xs opacity-60">{p.duration}</p>}
                      </div>
                    </Link>

                    <div className="mt-2 flex gap-2">
                      <button
                        onClick={() => setEditingPkg(p)}
                        className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-deep/15 py-1.5 text-sm hover:bg-pine/5"
                      >
                        <FiEdit2 className="h-3.5 w-3.5" /> Edit
                      </button>
                      <button
                        onClick={() => setDeletingPkg(p)}
                        className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-red-400/50 py-1.5 text-sm text-red-500 hover:bg-red-100"
                      >
                        <FiTrash2 className="h-3.5 w-3.5" /> Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="mt-3 flex flex-col gap-3">
                {allPackages.length === 0 && (
                  <p className="text-sm opacity-70">No packages are available yet.</p>
                )}

                {allPackages.map((p) => (
                  <div
                    key={p._id}
                    className="flex items-center gap-3 rounded-lg border border-deep/10 p-3"
                  >
                    <Link
                      to={`/packages/${p.slug}`}
                      className="flex min-w-0 flex-1 gap-3 hover:opacity-80"
                    >
                      <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-moss/10">
                        {p.images?.[0] ? (
                          <img src={p.images[0]} alt="" className="h-full w-full object-cover" />
                        ) : (
                          <span className="text-xs text-deep/50">n/a</span>
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium">{p.name}</p>
                        <p className="truncate text-xs opacity-70">
                          by {p.guide?.name} · Rs. {p.price.toLocaleString()}/person
                        </p>
                      </div>
                    </Link>

                    <button
                      onClick={() => setBookingPkg(p)}
                      className="shrink-0 rounded-md bg-moss px-3 py-1.5 text-sm font-semibold text-white transition hover:brightness-90"
                    >
                      Book
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          {user.role === "admin" && (
            <section id="pending" className="border-t border-deep/10 px-5 py-4">
              <h2 className="font-display text-2xl font-semibold tracking-tight text-moss">
                Pending Guides
              </h2>

              <div className="mt-3 flex flex-col gap-3">
                {pending.length === 0 && (
                  <p className="text-sm opacity-70">No pending applications.</p>
                )}

                {pending.map((p) => (
                  <div key={p._id} className="rounded-lg border border-deep/10 p-3 text-sm">
                    <p className="font-medium">
                      {p.name} — {p.email}
                    </p>

                    <p className="opacity-70">Contact: {p.contact}</p>

                    <p className="mt-1">
                      <span className="font-medium">Experience:</span>{" "}
                      {p.guideApplication?.experience || "N/A"}
                    </p>

                    <p>
                      <span className="font-medium">Languages:</span>{" "}
                      {p.guideApplication?.languages || "N/A"}
                    </p>

                    <p>
                      <span className="font-medium">About:</span>{" "}
                      {p.guideApplication?.about || "N/A"}
                    </p>

                    {p.guideApplication?.documents && (
                      <div className="mt-2 flex gap-3 text-sm underline">
                        {p.guideApplication.documents.citizenship && (
                          <button
                            onClick={() => getDocumentUrl(p._id, "citizenship")}
                            className="hover:opacity-70"
                          >
                            View citizenship
                          </button>
                        )}
                        {p.guideApplication.documents.license && (
                          <button
                            onClick={() => getDocumentUrl(p._id, "license")}
                            className="hover:opacity-70"
                          >
                            View license
                          </button>
                        )}
                      </div>
                    )}

                    <div className="mt-2 flex gap-2">
                      <button
                        onClick={() => approve(p._id)}
                        className="rounded bg-moss px-3 py-1.5 text-sm text-white"
                      >
                        Approve
                      </button>

                      <button
                        onClick={() => reject(p._id)}
                        className="rounded border border-red-400 px-3 py-1.5 text-sm text-red-500"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          <div className="flex gap-2 border-t border-deep/10 px-5 py-3">
            <button
              onClick={onLogout}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-deep/15 py-2 text-sm font-medium text-red-500 hover:bg-red-100"
            >
              <FiLogOut className="h-3.5 w-3.5" />
              Log out
            </button>
          </div>
        </div>

      {deletingPkg && (
        <div className="fixed inset-0 z-60 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-cream p-5 text-deep">
            <p className="font-medium">Delete "{deletingPkg.name}"?</p>
            <p className="mt-1 text-sm opacity-70">
              This removes the package and its images. This can't be undone.
            </p>
            <div className="mt-4 flex gap-2">
              <button
                onClick={() => setDeletingPkg(null)}
                className="flex-1 rounded-lg border border-deep/15 py-2 text-sm"
              >
                Cancel
              </button>
              <button
                onClick={deletePackage}
                className="flex-1 rounded-lg bg-red-500 py-2 text-sm font-medium text-white hover:brightness-95"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {bookingPkg && <PaymentPortal pkg={bookingPkg} onClose={() => setBookingPkg(null)} />}

      {editingPkg && (
        <EditPackagePopup
          pkg={editingPkg}
          closePopup={() => setEditingPkg(null)}
          onSaved={() => {
            loadMyPackages();
            window.dispatchEvent(new CustomEvent("packages-changed"));
          }}
        />
      )}

      {addingPkg && (
        <AddPackagePopup
          closePopup={() => setAddingPkg(false)}
          onCreated={() => {
            loadMyPackages();
            window.dispatchEvent(new CustomEvent("packages-changed"));
          }}
        />
      )}
    </>
  );
};