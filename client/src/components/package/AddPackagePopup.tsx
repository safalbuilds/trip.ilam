import { useEffect, useRef, useState } from "react";
import type { FormEvent, ChangeEvent } from "react";
import toast from "react-hot-toast";
import { FiX, FiImage, FiMapPin, FiDollarSign, FiTag, FiSearch, FiCrosshair } from "react-icons/fi";
import { API, apiErrorMessage } from "../../api";
import { PACKAGE_TAGS } from "../../constants";
import { cleanText, titleCase, cleanTags } from "../../utils/text";
import type { PlaceSuggestion } from "../../utils/mapLocation";
import {
  searchPlaces,
  buildGoogleMapsUrl,
  buildGoogleMapsEmbedUrl,
  parseGoogleMapsLink,
  isGoogleMapsUrl,
} from "../../utils/mapLocation";

interface Props {
  closePopup: () => void;
  onCreated: () => void;
}

interface LocationState {
  address: string;
  lat?: number;
  lng?: number;
  mapUrl?: string;
}

const MAX_IMAGES = 6;
const MAX_SIZE = 5 * 1024 * 1024;
const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"];

export const AddPackagePopup = ({ closePopup, onCreated }: Props) => {
  const [form, setForm] = useState({ name: "", description: "", duration: "", price: "" });
  const [images, setImages] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [showLocation, setShowLocation] = useState(false);
  const [location, setLocation] = useState<LocationState>({ address: "" });
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  const [placeQuery, setPlaceQuery] = useState("");
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);
  const [searching, setSearching] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const searchDebounce = useRef<ReturnType<typeof setTimeout> | null>(null);

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag],
    );
  };

  const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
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

    const combined = [...images, ...valid].slice(0, MAX_IMAGES);
    if (images.length + valid.length > MAX_IMAGES) {
      toast.error(`Only ${MAX_IMAGES} photos allowed per package`);
    }
    setImages(combined);
    setPreviews(combined.map((f) => URL.createObjectURL(f)));
    e.target.value = "";
  };

  const removeImage = (index: number) => {
    setImages((prev) => prev.filter((_, i) => i !== index));
    setPreviews((prev) => prev.filter((_, i) => i !== index));
  };

  const useCurrentLocation = () => {
    if (!navigator.geolocation) {
      toast.error("Location isn't available on this device");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude: lat, longitude: lng } = pos.coords;
        setLocation((prev) => ({ ...prev, lat, lng, mapUrl: buildGoogleMapsUrl(lat, lng) }));
        toast.success("Location pinned");
      },
      () => toast.error("Couldn't get your location"),
    );
  };

  useEffect(() => {
    if (searchDebounce.current) clearTimeout(searchDebounce.current);

    searchDebounce.current = setTimeout(async () => {
      if (placeQuery.trim().length < 3) {
        setSuggestions([]);
        setShowSuggestions(false);
        return;
      }

      setSearching(true);
      try {
        const results = await searchPlaces(placeQuery);
        setSuggestions(results);
        setShowSuggestions(true);
      } catch {
        // silent — manual fallbacks still work
      } finally {
        setSearching(false);
      }
    }, 400);

    return () => {
      if (searchDebounce.current) clearTimeout(searchDebounce.current);
    };
  }, [placeQuery]);

  const pickSuggestion = (place: PlaceSuggestion) => {
    setLocation({
      address: place.displayName,
      lat: place.lat,
      lng: place.lng,
      mapUrl: buildGoogleMapsUrl(place.lat, place.lng),
    });
    setPlaceQuery(place.displayName);
    setShowSuggestions(false);
  };

  const handleMapUrlChange = (value: string) => {
    setLocation((prev) => ({ ...prev, mapUrl: value }));

    if (isGoogleMapsUrl(value)) {
      const coords = parseGoogleMapsLink(value);
      if (coords) {
        setLocation((prev) => ({ ...prev, ...coords, mapUrl: value }));
        toast.success("Coordinates read from the link");
      }
    }
  };

  const handleManualCoord = (field: "lat" | "lng", value: string) => {
    const num = value === "" ? undefined : Number(value);
    setLocation((prev) => ({ ...prev, [field]: Number.isNaN(num) ? undefined : num }));
  };

  // Server flow: create package → request signed upload URLs → PUT files → register paths
  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const createRes = await API.post("/packages", {
        name: titleCase(form.name),
        description: cleanText(form.description),
        duration: cleanText(form.duration),
        price: Number(form.price),
        ...(location.address || location.lat
          ? {
              Location: JSON.stringify({
                ...location,
                address: titleCase(location.address),
              }),
            }
          : {}),
        ...(selectedTags.length
          ? { tags: JSON.stringify(cleanTags(selectedTags)) }
          : {}),
      });
      const packageId = createRes.data._id;

      try {
        for (const file of images) {
          const { data } = await API.post(`/packages/upload-url/${packageId}`, {
            fileType: file.type,
          });
          await fetch(data.uploadUrl, { method: "PUT", body: file });
          await API.post(`/packages/images/${packageId}`, { path: data.path });
        }
      } catch {
        toast.error("Some photos couldn't be uploaded");
      }

      toast.success("Package posted");
      onCreated();
      closePopup();
    } catch (err) {
      toast.error(apiErrorMessage(err, "Failed to add package"));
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
            <span className="text-lg font-bold">Create Package</span>
            <button type="button" onClick={closePopup} className="hover:scale-110">
              <FiX size={20} />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-3 p-4">
            <input
              name="name"
              value={form.name}
              onChange={handleChange}
              placeholder="Package title"
              className="border-b border-deep/20 pb-2 text-lg font-semibold outline-none bg-transparent"
              required
            />

            <textarea
              name="description"
              value={form.description}
              onChange={handleChange}
              placeholder="Describe the experience..."
              rows={3}
              className="resize-none bg-transparent outline-none"
            />

            <input
              name="duration"
              value={form.duration}
              onChange={handleChange}
              placeholder="Duration, e.g. Full day · 6 hrs"
              className="border-b border-deep/20 pb-2 outline-none bg-transparent"
              required
            />

            {previews.length > 0 && (
              <div className="grid grid-cols-3 gap-2">
                {previews.map((src, i) => (
                  <div key={src} className="relative h-20 overflow-hidden rounded-lg border border-deep/10">
                    <img src={src} className="h-full w-full object-cover" alt={`Preview ${i + 1}`} />
                    <button
                      type="button"
                      onClick={() => removeImage(i)}
                      className="absolute top-1 right-1 rounded bg-black/60 p-0.5 text-white"
                    >
                      <FiX size={12} />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              <label className="flex items-center gap-2 rounded-md border border-deep/15 px-3 py-2 text-sm hover:bg-pine/5">
                <FiImage size={18} />
                {images.length ? `${images.length} photo(s) added` : "Add photos"}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  hidden
                  onChange={handleImages}
                />
              </label>

              <button
                type="button"
                onClick={() => setShowLocation((s) => !s)}
                className="flex items-center gap-2 rounded-md border border-deep/15 px-3 py-2 text-sm hover:bg-pine/5"
              >
                <FiMapPin size={18} />
                {location.address || location.lat ? "Location added" : "Add location"}
              </button>
            </div>

            {showLocation && (
              <div className="flex flex-col gap-3 rounded-md border border-deep/15 p-3">
                <div className="relative">
                  <div className="flex items-center gap-2 rounded border border-deep/15 px-2">
                    <FiSearch size={16} className="shrink-0 opacity-60" />
                    <input
                      value={placeQuery}
                      onChange={(e) => {
                        setPlaceQuery(e.target.value);
                        setLocation((p) => ({ ...p, address: e.target.value }));
                      }}
                      onFocus={() => suggestions.length > 0 && setShowSuggestions(true)}
                      onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
                      placeholder="Search for the exact spot, e.g. Kanyam Tea Garden, Ilam"
                      className="w-full bg-transparent p-2 outline-none"
                    />
                    {searching && <span className="shrink-0 text-xs opacity-50">…</span>}
                  </div>

                  {showSuggestions && suggestions.length > 0 && (
                    <ul className="absolute left-0 right-0 z-10 mt-1 max-h-48 overflow-y-auto rounded-lg border border-deep/10 bg-surface shadow-lg">
                      {suggestions.map((place, i) => (
                        <li key={`${place.lat}-${place.lng}-${i}`}>
                          <button
                            type="button"
                            onMouseDown={() => pickSuggestion(place)}
                            className="w-full px-3 py-2 text-left text-sm hover:bg-pine/5"
                          >
                            {place.displayName}
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <button
                  type="button"
                  onClick={useCurrentLocation}
                  className="self-start flex items-center gap-1 text-sm underline"
                >
                  <FiCrosshair size={14} /> Use my current location
                </button>

                {location.lat != null && location.lng != null && (
                  <>
                    <iframe
                      title="location-preview"
                      className="h-40 w-full rounded-lg border border-deep/10"
                      src={buildGoogleMapsEmbedUrl(location.lat, location.lng)}
                    />
                    <p className="text-xs opacity-60">
                      Pinned at {location.lat.toFixed(5)}, {location.lng.toFixed(5)}
                    </p>
                  </>
                )}

                <p className="-mb-1 text-xs opacity-60">
                  Can't find it above? Paste a Google Maps link, or enter coordinates directly.
                </p>

                <input
                  value={location.mapUrl || ""}
                  onChange={(e) => handleMapUrlChange(e.target.value)}
                  placeholder="Google Maps link (optional)"
                  className="rounded border border-deep/15 p-2"
                />

                <div className="flex gap-2">
                  <input
                    type="number"
                    step="any"
                    value={location.lat ?? ""}
                    onChange={(e) => handleManualCoord("lat", e.target.value)}
                    placeholder="Latitude"
                    className="flex-1 rounded border border-deep/15 p-2"
                  />
                  <input
                    type="number"
                    step="any"
                    value={location.lng ?? ""}
                    onChange={(e) => handleManualCoord("lng", e.target.value)}
                    placeholder="Longitude"
                    className="flex-1 rounded border border-deep/15 p-2"
                  />
                </div>
              </div>
            )}

            <div className="flex flex-col gap-2">
              <label className="flex items-center gap-1 text-sm opacity-70">
                <FiTag size={14} /> Tags (helps travelers filter)
              </label>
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

            <div className="flex gap-2">
              <div className="flex flex-1 flex-col">
                <label className="flex items-center gap-1 text-sm">
                  <FiDollarSign size={14} /> Price (Rs.)
                </label>
                <input
                  name="price"
                  type="number"
                  min="0"
                  value={form.price}
                  onChange={handleChange}
                  className="rounded border border-deep/15 p-2"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="mt-2 h-10 rounded bg-moss font-semibold text-white hover:brightness-90 disabled:opacity-50"
            >
              {loading ? "Posting..." : "Post Package"}
            </button>
          </form>
        </div>
      </div>
    </>
  );
};