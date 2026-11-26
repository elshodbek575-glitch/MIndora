import { requireSupabase, supabaseConfig } from "@/lib/supabase";

export type StorageBucket = "avatars" | "portfolio" | "notebooks" | "certificates";

export const bucketLimits: Record<StorageBucket, { bytes: number; types: string[]; label: string }> = {
  avatars: {
    bytes: 2 * 1024 * 1024,
    types: ["image/png", "image/jpeg", "image/webp"],
    label: "PNG, JPG or WebP up to 2 MB",
  },
  portfolio: {
    bytes: 5 * 1024 * 1024,
    types: ["image/png", "image/jpeg", "image/webp"],
    label: "PNG, JPG or WebP up to 5 MB",
  },
  notebooks: {
    bytes: 25 * 1024 * 1024,
    types: [
      "application/pdf",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "application/vnd.ms-powerpoint",
      "application/vnd.openxmlformats-officedocument.presentationml.presentation",
      "text/plain",
      "text/markdown",
    ],
    label: "PDF, DOC, DOCX, PPT, PPTX, TXT or MD up to 25 MB",
  },
  certificates: {
    bytes: 10 * 1024 * 1024,
    types: ["application/pdf", "image/png", "image/jpeg", "image/webp"],
    label: "PDF or image up to 10 MB",
  },
};

export function validateFile(bucket: StorageBucket, file: File): string | null {
  const limit = bucketLimits[bucket];
  if (file.size > limit.bytes) {
    return `“${file.name}” is too large. ${limit.label}.`;
  }
  if (file.type && !limit.types.includes(file.type)) {
    return `“${file.name}” has an unsupported file type. ${limit.label}.`;
  }
  return null;
}

const safeName = (name: string) =>
  name
    .normalize("NFKD")
    .replace(/[^\w.\- ]+/g, "")
    .replace(/\s+/g, "-")
    .slice(-80) || "file";

export function objectPath(userId: string, file: File): string {
  return `${userId}/${crypto.randomUUID()}-${safeName(file.name)}`;
}

/**
 * Uploads straight to Supabase Storage with real progress events.
 * The SDK's fetch-based upload cannot report progress, so this uses XHR with
 * the current access token. RLS still authorises the request server-side.
 */
export function uploadFile(
  bucket: StorageBucket,
  path: string,
  file: File,
  onProgress?: (percent: number) => void,
): Promise<void> {
  return new Promise((resolve, reject) => {
    void (async () => {
      try {
        const client = requireSupabase();
        const { data } = await client.auth.getSession();
        const token = data.session?.access_token;
        if (!token) {
          reject(new Error("You need to sign in before uploading files."));
          return;
        }

        const endpoint = `${supabaseConfig.url}/storage/v1/object/${bucket}/${path
          .split("/")
          .map(encodeURIComponent)
          .join("/")}`;

        const request = new XMLHttpRequest();
        request.open("POST", endpoint, true);
        request.setRequestHeader("Authorization", `Bearer ${token}`);
        request.setRequestHeader("apikey", supabaseConfig.key);
        request.setRequestHeader("x-upsert", "false");
        request.setRequestHeader("Content-Type", file.type || "application/octet-stream");

        request.upload.onprogress = (event) => {
          if (!event.lengthComputable || !onProgress) return;
          onProgress(Math.min(99, Math.round((event.loaded / event.total) * 100)));
        };
        request.onerror = () => reject(new Error("Upload failed. Check your connection and try again."));
        request.onabort = () => reject(new Error("Upload cancelled."));
        request.onload = () => {
          if (request.status >= 200 && request.status < 300) {
            onProgress?.(100);
            resolve();
            return;
          }
          let message = "Upload failed.";
          try {
            const body = JSON.parse(request.responseText) as { message?: string; error?: string };
            message = body.message || body.error || message;
          } catch {
            /* keep default */
          }
          if (request.status === 403 || request.status === 401) {
            message = "Upload rejected. Your session may have expired, or storage policies are missing.";
          }
          if (request.status === 413) message = "That file is larger than the bucket allows.";
          reject(new Error(message));
        };

        request.send(file);
      } catch (error) {
        reject(error instanceof Error ? error : new Error("Upload failed."));
      }
    })();
  });
}

export async function removeFile(bucket: StorageBucket, path: string): Promise<void> {
  const { error } = await requireSupabase().storage.from(bucket).remove([path]);
  if (error) throw new Error(error.message);
}

export async function signedUrl(bucket: StorageBucket, path: string, seconds = 3600): Promise<string | null> {
  const { data, error } = await requireSupabase().storage.from(bucket).createSignedUrl(path, seconds);
  if (error) return null;
  return data?.signedUrl ?? null;
}

export async function signedUrls(
  bucket: StorageBucket,
  paths: string[],
  seconds = 3600,
): Promise<Record<string, string>> {
  if (!paths.length) return {};
  const { data, error } = await requireSupabase().storage.from(bucket).createSignedUrls(paths, seconds);
  if (error) return {};
  return Object.fromEntries(
    (data ?? [])
      .filter((entry) => entry.path && entry.signedUrl)
      .map((entry) => [entry.path as string, entry.signedUrl as string]),
  );
}

export function publicUrl(bucket: "avatars" | "portfolio", path: string): string {
  return requireSupabase().storage.from(bucket).getPublicUrl(path).data.publicUrl;
}

export async function uploadAvatar(userId: string, file: File): Promise<string> {
  const invalid = validateFile("avatars", file);
  if (invalid) throw new Error(invalid);
  const path = objectPath(userId, file);
  await uploadFile("avatars", path, file);
  return publicUrl("avatars", path);
}
