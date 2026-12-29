import { Request, Response } from "express";
import { Package } from "../models/Package.js";
import {
  createPackageImageUploadUrl,
  getPublicUrl,
  pathBelongsToPackage,
  deleteFile,
} from "../services/storage.service.js";

const slugify = (name: string) =>
  name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

const clean = (value?: string) => (value ?? "").trim().replace(/\s+/g, " ");

const titleCase = (value?: string) =>
  clean(value).toLowerCase().replace(/\b\w/g, (ch) => ch.toUpperCase());

const cleanTags = (tags: string[]) => [
  ...new Set(tags.map((t) => t.trim().toLowerCase()).filter(Boolean)),
];

const MAX_IMAGES = 6;

const mapPackage = (doc: any) => {
  const guide = doc.guideId as unknown as { name?: string } | null;
  return {
    _id: doc._id,
    name: doc.name,
    slug: doc.slug,
    description: doc.description,
    duration: doc.duration,
    price: doc.price,
    images: doc.images.map(getPublicUrl),
    Location: doc.Location,
    tags: doc.tags,
    guide:
      guide && typeof guide.name === "string"
        ? { name: guide.name }
        : undefined,
  };
};

export const createPackage = async (req: Request, res: Response) => {
  try {
    const {
      name,
      description,
      duration,
      price,
      Location,
      tags,
    } = req.body as {
      name?: string;
      description?: string;
      duration?: string;
      price?: number;
      Location?: string;
      tags?: string;
    };

    if (
      !name ||
      !description ||
      !duration ||
      typeof price !== "number" ||
      price < 0
    ) {
      return res
        .status(400)
        .json({ message: "name, description, duration and a valid price are required" });
    }

    const cleanName = titleCase(name);
    if (!cleanName || !clean(description) || !clean(duration) || typeof price !== "number" || price < 0) {
      return res
        .status(400)
        .json({ message: "name, description, duration and a valid price are required" });
    }

    const baseSlug = slugify(cleanName);
    let slug = baseSlug;
    let n = 2;
    while (await Package.exists({ slug })) {
      slug = `${baseSlug}-${n}`;
      n += 1;
    }

    const parsedLocation = Location ? JSON.parse(Location) : undefined;
    const parsedTags = tags ? JSON.parse(tags) : undefined;

    const pkg = await Package.create({
      guideId: req.user!.id,
      name: cleanName,
      slug,
      description: clean(description),
      duration: clean(duration),
      price,
      images: [],
      ...(parsedLocation
        ? {
            Location: {
              ...parsedLocation,
              ...(parsedLocation.address
                ? { address: titleCase(parsedLocation.address) }
                : {}),
              ...(parsedLocation.mapUrl ? { mapUrl: parsedLocation.mapUrl.trim() } : {}),
            },
          }
        : {}),
      ...(parsedTags ? { tags: cleanTags(parsedTags) } : {}),
    });

    return res.status(201).json(mapPackage(pkg));
  } catch (err) {
    return res
      .status(400)
      .json({ message: err instanceof Error ? err.message : "Failed to create package" });
  }
};

export const getPackage = async (req: Request, res: Response) => {
  try {
    const doc = await Package.findOne({ slug: req.params.id })
      .select("name slug description duration price images Location tags guideId")
      .populate("guideId", "name")
      .lean();

    if (!doc) return res.status(404).json({ message: "Package not found" });

    return res.json(mapPackage(doc));
  } catch (err) {
    return res
      .status(400)
      .json({ message: err instanceof Error ? err.message : "Failed to load package" });
  }
};

export const listPackages = async (req: Request, res: Response) => {
  try {
    const { tag, search, guide } = req.query;

    const filter: Record<string, unknown> = {};
    if (typeof tag === "string" && tag.trim()) {
      filter.tags = tag.trim();
    }
    if (typeof guide === "string" && guide.trim()) {
      filter.guideId = guide.trim();
    }
    if (typeof search === "string" && search.trim()) {
      const q = new RegExp(search.trim(), "i");
      filter.$or = [{ name: q }, { description: q }, { duration: q }, { "Location.address": q }];
    }

    const docs = await Package.find(filter)
      .select("name slug description duration price images Location tags guideId")
      .populate("guideId", "name")
      .sort({ createdAt: -1 })
      .lean();

    console.log(docs)

    return res.json(docs.map(mapPackage));
  } catch (err) {
    return res
      .status(400)
      .json({ message: err instanceof Error ? err.message : "Failed to list packages" });
  }
};

export const requestImageUploadUrl = async (req: Request, res: Response) => {
  try {
    const packageId = req.params.packageId as string;
    const fileType = req.body.fileType;

    const pkg = await Package.findById(packageId);
    if (!pkg) return res.status(404).json({ message: "Package not found" });

    const isOwner = pkg.guideId.toString() === req.user!.id;
    if (!isOwner)
      return res
        .status(403)
        .json({ message: "Not authorized to manage this package" });

    const result = await createPackageImageUploadUrl(packageId, fileType);
    return res.json(result);
  } catch (err: any) {
    return res.status(400).json({ message: err.message });
  }
};

export const addPackageImage = async (req: Request, res: Response) => {
  try {
    const packageId = req.params.packageId as string;
    const path = req.body.path;

    if (!path) return res.status(400).json({ message: "Path is required" });
    if (!pathBelongsToPackage(path, packageId)) {
      return res.status(403).json({
        message: "Invalid image path",
      });
    }

    const pkg = await Package.findById(packageId);
    if (!pkg) {
      return res.status(404).json({
        message: "Package not found",
      });
    }

    const isOwner = pkg.guideId.toString() === req.user!.id;
    if (!isOwner) {
      return res.status(403).json({
        message: "Not allowed to manage this package",
      });
    }

    if (pkg.images.length >= MAX_IMAGES) {
      return res
        .status(400)
        .json({ message: `Only ${MAX_IMAGES} photos allowed per package` });
    }

    pkg.images.push(path);
    await pkg.save();

    return res.json({
      message: "Image added",
      images: pkg.images.map(getPublicUrl),
    });
  } catch (err: any) {
    return res.status(500).json({
      message: err.message,
    });
  }
};

// The client only ever sees public URLs, so the matching storage path is
// resolved by comparing the mapped URLs rather than trusting the request.
export const removePackageImage = async (req: Request, res: Response) => {
  try {
    const { packageId } = req.params;
    const url = req.query.url as string | undefined;

    if (!url) return res.status(400).json({ message: "Image url is required" });

    const pkg = await Package.findById(packageId);
    if (!pkg) return res.status(404).json({ message: "Package not found" });

    const isOwner = pkg.guideId.toString() === req.user!.id;
    if (!isOwner) {
      return res.status(403).json({ message: "Not allowed to manage this package" });
    }

    const index = pkg.images.findIndex((p) => getPublicUrl(p) === url);
    if (index === -1) return res.status(404).json({ message: "Image not found" });

    const [removed] = pkg.images.splice(index, 1);
    await pkg.save();

    try {
      await deleteFile(removed);
    } catch {
      // best-effort: drop the DB reference even if storage cleanup fails
    }

    return res.json({
      message: "Image removed",
      images: pkg.images.map(getPublicUrl),
    });
  } catch (err: any) {
    return res.status(500).json({ message: err.message });
  }
};

export const updatePackage = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { name, description, duration, price, Location, tags } = req.body as {
      name?: string;
      description?: string;
      duration?: string;
      price?: number;
      Location?: string;
      tags?: string;
    };

    const pkg = await Package.findById(id);
    if (!pkg) return res.status(404).json({ message: "Package not found" });

    const isOwner = pkg.guideId.toString() === req.user!.id;
    if (!isOwner) {
      return res.status(403).json({ message: "Not allowed to manage this package" });
    }

    if (name !== undefined) {
      const cleanName = titleCase(name);
      if (!cleanName) return res.status(400).json({ message: "name cannot be empty" });
      pkg.name = cleanName;
    }
    if (description !== undefined) {
      const cleanDescription = clean(description);
      if (!cleanDescription) return res.status(400).json({ message: "description cannot be empty" });
      pkg.description = cleanDescription;
    }
    if (duration !== undefined) {
      const cleanDuration = clean(duration);
      if (!cleanDuration) return res.status(400).json({ message: "duration cannot be empty" });
      pkg.duration = cleanDuration;
    }
    if (price !== undefined) {
      if (typeof price !== "number" || price < 0) {
        return res.status(400).json({ message: "a valid price is required" });
      }
      pkg.price = price;
    }
    if (Location !== undefined) {
      const parsedLocation = JSON.parse(Location);
      pkg.Location = {
        ...parsedLocation,
        ...(parsedLocation.address
          ? { address: titleCase(parsedLocation.address) }
          : {}),
        ...(parsedLocation.mapUrl ? { mapUrl: parsedLocation.mapUrl.trim() } : {}),
      };
    }
    if (tags !== undefined) pkg.tags = cleanTags(JSON.parse(tags));

    await pkg.save();
    return res.json(mapPackage(pkg));
  } catch (err: any) {
    return res.status(400).json({ message: err.message });
  }
};

export const deletePackage = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const pkg = await Package.findById(id);
    if (!pkg) return res.status(404).json({ message: "Package not found" });

    const isOwner = pkg.guideId.toString() === req.user!.id;
    if (!isOwner) {
      return res.status(403).json({ message: "Not allowed to manage this package" });
    }

    for (const path of pkg.images) {
      try {
        await deleteFile(path);
      } catch {
        // best-effort: remove the DB row even if storage cleanup fails
      }
    }

    await Package.findByIdAndDelete(id);
    return res.json({ message: "Package deleted" });
  } catch (err: any) {
    return res.status(500).json({ message: err.message });
  }
};
