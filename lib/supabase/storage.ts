import { createClient } from "./client";

export type StorageBucket = "coaches" | "programs" | "workouts" | "exercises" | "team";

/**
 * Upload a file to Supabase Storage
 * @param bucket - The storage bucket name
 * @param file - The file to upload
 * @param folder - Optional folder path within the bucket
 * @returns The public URL of the uploaded file
 */
export async function uploadImage(
  bucket: StorageBucket,
  file: File,
  folder?: string
): Promise<string> {
  const supabase = createClient();

  // Generate unique filename with timestamp and random string
  const timestamp = Date.now();
  const randomStr = Math.random().toString(36).substring(2, 8);
  const extension = file.name.split(".").pop() || "jpg";
  const fileName = `${timestamp}-${randomStr}.${extension}`;

  // Build the full path
  const filePath = folder ? `${folder}/${fileName}` : fileName;

  const { data, error } = await supabase.storage
    .from(bucket)
    .upload(filePath, file, {
      cacheControl: "3600",
      upsert: false,
    });

  if (error) {
    throw new Error(`Upload failed: ${error.message}`);
  }

  // Get the public URL
  const {
    data: { publicUrl },
  } = supabase.storage.from(bucket).getPublicUrl(data.path);

  return publicUrl;
}

/**
 * Delete a file from Supabase Storage
 * @param bucket - The storage bucket name
 * @param url - The public URL or path of the file to delete
 */
export async function deleteImage(
  bucket: StorageBucket,
  url: string
): Promise<void> {
  const supabase = createClient();

  // Extract the file path from the URL
  const path = extractPathFromUrl(bucket, url);
  if (!path) {
    console.warn("Could not extract path from URL:", url);
    return;
  }

  const { error } = await supabase.storage.from(bucket).remove([path]);

  if (error) {
    throw new Error(`Delete failed: ${error.message}`);
  }
}

/**
 * Get the public URL for a file in storage
 * @param bucket - The storage bucket name
 * @param path - The file path within the bucket
 * @returns The public URL
 */
export function getPublicUrl(bucket: StorageBucket, path: string): string {
  const supabase = createClient();
  const {
    data: { publicUrl },
  } = supabase.storage.from(bucket).getPublicUrl(path);
  return publicUrl;
}

/**
 * Extract the file path from a Supabase Storage public URL
 */
function extractPathFromUrl(bucket: StorageBucket, url: string): string | null {
  try {
    // URL format: https://<project>.supabase.co/storage/v1/object/public/<bucket>/<path>
    const match = url.match(
      new RegExp(`/storage/v1/object/public/${bucket}/(.+)$`)
    );
    return match ? decodeURIComponent(match[1]) : null;
  } catch {
    return null;
  }
}

/**
 * Validate file type and size before upload
 */
export function validateFile(
  file: File,
  maxSizeMB: number,
  allowedTypes: string[]
): { valid: boolean; error?: string } {
  const maxBytes = maxSizeMB * 1024 * 1024;

  if (file.size > maxBytes) {
    return {
      valid: false,
      error: `File size exceeds ${maxSizeMB}MB limit`,
    };
  }

  if (!allowedTypes.includes(file.type)) {
    return {
      valid: false,
      error: `File type ${file.type} is not allowed. Allowed: ${allowedTypes.join(", ")}`,
    };
  }

  return { valid: true };
}
