import { randomBytes } from "crypto";
import { supabase, SUPABASE_BUCKET } from "../config/supabase.js";

const MIME_EXT: Record<string, string> = {
  "application/pdf": "pdf",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};
const IMAGE_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"];
export type DocumentType = "citizenship" | "license";

const randomName = () => {
  return randomBytes(6).toString("hex");
};

export const createGuideDocumentUploadUrl = async (
  userId: string,
  documentType: DocumentType,
  fileType: string,
) => {
  const ext = MIME_EXT[fileType];
  if (!ext) throw new Error("Unsupported file type");

  const path = `guides/${userId}/documents/${documentType}-${randomName()}.${ext}`;

  const { data, error } = await supabase.storage
    .from(SUPABASE_BUCKET)
    .createSignedUploadUrl(path);

  if (error) throw new Error(error.message);

  return { uploadUrl: data.signedUrl, token: data.token, path };
};

export const createPackageImageUploadUrl = async (
  packageID: string,
  fileType: string,
) => {
  if (!IMAGE_MIME_TYPES.includes(fileType))
    throw new Error("Unsupported file type");

  const ext = MIME_EXT[fileType];
  const path = `packages/${packageID}/images/${randomName()}.${ext}`;

  const { data, error } = await supabase.storage
    .from(SUPABASE_BUCKET)
    .createSignedUploadUrl(path);

  if (error) throw new Error(error.message);

  return { uploadUrl: data.signedUrl, token: data.token, path };
};

export const createAvatarUploadUrl = async (
  userId: string,
  fileType: string,
) => {
  if (!IMAGE_MIME_TYPES.includes(fileType))
    throw new Error("Unsupported file type");

  const ext = MIME_EXT[fileType];
  const path = `profiles/${userId}/avatar-${randomName()}.${ext}`;

  const { data, error } = await supabase.storage
    .from(SUPABASE_BUCKET)
    .createSignedUploadUrl(path);

  if (error) throw new Error(error.message);

  return { uploadUrl: data.signedUrl, token: data.token, path };
};

export const getPublicUrl = (path: string) => {
  const { data } = supabase.storage.from(SUPABASE_BUCKET).getPublicUrl(path);
  return data.publicUrl;
};

export const createDownloadUrl = async (path: string) => {
  const { data, error } = await supabase.storage
    .from(SUPABASE_BUCKET)
    .createSignedUrl(path, 60);
  if (error) throw new Error(error.message);

  return data.signedUrl;
};

export async function deleteFile(path: string) {
  const { error } = await supabase.storage.from(SUPABASE_BUCKET).remove([path]);
  if (error) throw new Error(error.message);
}

export function pathBelongsToUser(path: string, userId: string) {
  return path.startsWith(`guides/${userId}/documents/`);
}

export function pathBelongsToProfile(path: string, userId: string) {
  return path.startsWith(`profiles/${userId}/`);
}

export function pathBelongsToPackage(path: string, packageId: string) {
  return path.startsWith(`packages/${packageId}/images/`);
}