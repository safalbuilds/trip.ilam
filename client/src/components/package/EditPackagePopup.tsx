import { useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import toast from "react-hot-toast";
import { FiX, FiMapPin, FiImage } from "react-icons/fi";
import { API, apiErrorMessage } from "../../api";
import { PACKAGE_TAGS } from "../../constants";
import { cleanText, titleCase, cleanTags } from "../../utils/text";
import type { Package } from "../../types";

interface Props {
  pkg: Package;
  closePopup: () => void;
  onSaved: () => void;
}

const MAX_IMAGES = 6;
const MAX_SIZE = 5 * 1024 * 1024;
const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"];

export const EditPackagePopup = ({ pkg, closePopup, onSaved }: Props) => {
  const [form, setForm] = useState({
    name: pkg.name,
    description: pkg.description,
    duration: pkg.duration ?? "",
    price: String(pkg.price),
  });
  const [address, setAddress] = useState(pkg.Location?.address ?? "");
  const [mapUrl, setMapUrl] = useState(pkg.Location?.mapUrl ?? "");
  const [selectedTags, setSelectedTags] = useState<string[]>(pkg.tags ?? []);
  const [loading, setLoading] = useState(false);

  // Existing photos that survive this edit, plus files staged for upload.
  const [keptImages, setKeptImages] = useState<string[]>(pkg.images ?? []);
  const [addedFiles, setAddedFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);

  const totalImages = keptImages.length + addedFiles.length;

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag],
    );
  };

  const handleImages = (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    const valid: File[] = [];

    for (const file of files) {
      if (!ACCEPTED_TYPES.includes(file.type)) {
        toast.error(`${file.name} isn't a supported image type`);
        continue;
      }
      if (file.size > MAX_SIZE) {
        toast.error(`${file.name} is over 5MB`);
        continue;
      }
      valid.push(file);
    }

    const room = MAX_IMAGES - totalImages;
    const combined = [...addedFiles, ...valid].slice(0, Math.max(room, 0));
    if (valid.length > room) {
      toast.error(`Only ${MAX_IMAGES} photos allowed per package`);
    }
    setAddedFiles(combined);
    setPreviews(combined.map((f) => URL.createObjectURL(f)));
    e.target.value = "";
  };

  const removeExisting = (src: string) => {
    setKeptImages((prev) => prev.filter((img) => img !== src));
  };

  const removeAdded = (index: number) => {
    setAddedFiles((prev) => prev.filter((_, i) => i !== index));
    setPreviews((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      await API.patch(`/packages/${pkg._id}`, {
        name: titleCase(form.name),
        description: cleanText(form.description),
        duration: cleanText(form.duration),
        price: Number(form.price),
        ...(address || mapUrl
          ? { Location: JSON.stringify({ ...pkg.Location, address: titleCase(address), mapUrl }) }
          : {}),
        ...{ tags: JSON.stringify(cleanTags(selectedTags)) },
      });

      const removed = (pkg.images ?? []).filter((src) => !keptImages.includes(src));

      for (const url of removed) {
        try {
          await API.delete(`/packages/images/${pkg._id}`, { params: { url } });
        } catch {
          toast.error(`Couldn't remove ${url.split("/").pop()}`);
        }
      }

      for (const file of addedFiles) {
        const { data } = await API.post(`/packages/upload-url/${pkg._id}`, {
          fileType: file.type,
        });
        await fetch(data.uploadUrl, { method: "PUT", body: file });
        await API.post(`/packages/images/${pkg._id}`, { path: data.path });
      }

      toast.success("Package updated");
      onSaved();
      closePopup();
    } catch (err) {
      toast.error(apiErrorMessage(err, "Failed to update package"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div className="fixed inset-0 z-40 bg-black/60" onClick={closePopup} />

      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl bg-cream text-deep shadow-2xl">
          <div className="flex items-center justify-between border-b border-deep/10 p-4">
            <span className="text-lg font-bold">Edit Package</span>
            <button type="button" onClick={closePopup} className="hover:scale-110">
              <FiX size={20} />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-3 p-4">
            <input
              name="name"
              value={form.name}
              onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
              placeholder="Package title"
              className="border-b border-deep/20 pb-2 text-lg font-semibold outline-none bg-transparent"
              required
            />

            <textarea
              name="description"
              value={form.description}
              onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
              placeholder="Describe the experience..."
              rows={3}
              className="resize-none bg-transparent outline-none"
              required
            />

            <input
              name="duration"
              value={form.duration}
              onChange={(e) => setForm((prev) => ({ ...prev, duration: e.target.value }))}
              placeholder="Duration, e.g. Full day · 6 hrs"
              className="border-b border-deep/20 pb-2 outline-none bg-transparent"
              required
            />

            {(keptImages.length > 0 || previews.length > 0) && (
              <div className="grid grid-cols-3 gap-2">
                {keptImages.map((src) => (
                  <div
                    key={src}
                    className="relative h-20 overflow-hidden rounded-lg border border-deep/10"
                  >
                    <img src={src} className="h-full w-full object-cover" alt="" />
                    <button
                      type="button"
                      onClick={() => removeExisting(src)}
                      title="Remove photo"
                      className="absolute top-1 right-1 rounded bg-black/60 p-0.5 text-white hover:bg-black/80"
                    >
                      <FiX size={12} />
                    </button>
                  </div>
                ))}

                {previews.map((src, i) => (
                  <div
                    key={src}
                    className="relative h-20 overflow-hidden rounded-lg border border-deep/10"
                  >
                    <img src={src} className="h-full w-full object-cover" alt={`Preview ${i + 1}`} />
                    <button
                      type="button"
                      onClick={() => removeAdded(i)}
                      title="Remove photo"
                      className="absolute top-1 right-1 rounded bg-black/60 p-0.5 text-white hover:bg-black/80"
                    >
                      <FiX size={12} />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <label
              className={`flex items-center gap-2 self-start rounded-md border border-deep/15 px-3 py-2 text-sm ${
                totalImages >= MAX_IMAGES ? "cursor-not-allowed opacity-50" : "hover:bg-pine/5"
              }`}
            >
              <FiImage size={18} />
              {totalImages
                ? `${totalImages}/${MAX_IMAGES} photo(s) · add more`
                : "Add photos"}
              <input
                type="file"
                accept={ACCEPTED_TYPES.join(",")}
                multiple
                disabled={totalImages >= MAX_IMAGES}
                hidden
                onChange={handleImages}
              />
            </label>

            <div className="flex flex-col gap-1">
              <label className="flex items-center gap-1 text-sm opacity-70">
                <FiMapPin size={14} /> Location
              </label>
              <input
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Address / place name"
                className="rounded border border-deep/15 p-2"
              />
              <input
                value={mapUrl}
                onChange={(e) => setMapUrl(e.target.value)}
                placeholder="Google Maps link (optional)"
                className="rounded border border-deep/15 p-2"
              />
            </div>

            <div className="flex flex-col gap-2">
              <label className="flex items-center gap-1 text-sm opacity-70">Tags</label>
              <div className="flex flex-wrap gap-2">
                {PACKAGE_TAGS.map((tag) => {
                  const active = selectedTags.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => toggleTag(tag)}
                      className={`rounded-md border px-3 py-1 text-sm transition-colors ${
                        active ? "border-pine bg-moss text-white" : "border-deep/20 hover:bg-pine/5"
                      }`}
                    >
                      {tag}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-1 flex-col">
              <label className="text-sm">Price (Rs.)</label>
              <input
                name="price"
                type="number"
                min="0"
                value={form.price}
                onChange={(e) => setForm((prev) => ({ ...prev, price: e.target.value }))}
                className="rounded border border-deep/15 p-2"
                required
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="mt-2 h-10 rounded bg-moss font-semibold text-white hover:brightness-90 disabled:opacity-50"
            >
              {loading ? "Saving..." : "Save Changes"}
            </button>
          </form>
        </div>
      </div>
    </>
  );
};