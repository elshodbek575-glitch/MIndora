import { deleteObject, getDownloadURL, ref, uploadBytesResumable } from "firebase/storage";
import { firebaseStorage } from "@/lib/firebase";

export type StorageBucket = "avatars" | "portfolio" | "notebooks" | "certificates";

/**
 * Storage limits mirror the Security Rules in `storage.rules`.
 * Keep both files in sync: the rules are the real enforcement point.
 */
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

/** `bucket/{uid}/{unique}-{name}` — the uid prefix is what the rules check. */
export function objectPath(bucket: StorageBucket, userId: string, file: File): string {
  return `${bucket}/${userId}/${crypto.randomUUID()}-${safeName(file.name)}`;
}

function ensureSignedIn(): void {
  if (!firebaseStorage()) throw new Error("You need to sign in before uploading files.");
}

/**
 * Uploads to Cloud Storage with real progress events.
 * Storage Rules authorise the request server-side; only the owner's uid may
 * write under the `{bucket}/{uid}/…` prefix.
 */
export function uploadFile(
  path: string,
  file: File,
  onProgress?: (percent: number) => void,
): Promise<{ path: string; downloadUrl: string }> {
  return new Promise((resolve, reject) => {
    try {
      ensureSignedIn();
      const storageRef = ref(firebaseStorage(), path);
      const task = uploadBytesResumable(storageRef, file, {
        contentType: file.type || "application/octet-stream",
        customMetadata: { originalName: file.name },
      });

      task.on(
        "state_changed",
        (snapshot) => {
          if (!onProgress || !snapshot.totalBytes) return;
          const percent = Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100);
          onProgress(Math.min(99, percent));
        },
        (error) => {
          const code = (error as { code?: string })?.code ?? "";
          if (code.includes("unauthorized") || code.includes("permission-denied")) {
            reject(new Error("Upload rejected. Check that Storage Rules are deployed and you are signed in."));
            return;
          }
          if (code.includes("quota-exceeded")) {
            reject(new Error("That file is larger than the Storage limit allows."));
            return;
          }
          reject(new Error(error.message || "Upload failed. Check your connection and try again."));
        },
        () => {
          void getDownloadURL(storageRef)
            .then((downloadUrl) => {
              onProgress?.(100);
              resolve({ path, downloadUrl });
            })
            .catch(() => {
              onProgress?.(100);
              resolve({ path, downloadUrl: "" });
            });
        },
      );
    } catch (error) {
      reject(error instanceof Error ? error : new Error("Upload failed."));
    }
  });
}

export async function removeFile(path: string): Promise<void> {
  try {
    await deleteObject(ref(firebaseStorage(), path));
  } catch (error) {
    const code = (error as { code?: string })?.code ?? "";
    if (code.includes("object-not-found")) return;
    throw new Error((error as Error)?.message || "Could not delete that file.");
  }
}

/** Firebase download URLs are unguessable, tokenised links to a private object. */
export async function downloadUrl(path: string): Promise<string | null> {
  try {
    return await getDownloadURL(ref(firebaseStorage(), path));
  } catch {
    return null;
  }
}

export async function downloadUrls(paths: string[]): Promise<Record<string, string>> {
  if (!paths.length) return {};
  const entries = await Promise.all(
    paths.map(async (path) => [path, await downloadUrl(path)] as const),
  );
  return Object.fromEntries(entries.filter((entry): entry is readonly [string, string] => Boolean(entry[1])));
}

/** Alias used by the notebook UI, which thinks in terms of signed URLs. */
export const signedUrls = downloadUrls;

export async function uploadAvatar(userId: string, file: File): Promise<string> {
  const invalid = validateFile("avatars", file);
  if (invalid) throw new Error(invalid);
  const path = objectPath("avatars", userId, file);
  const { downloadUrl: url } = await uploadFile(path, file);
  if (!url) throw new Error("Uploaded, but Firebase did not return a download URL.");
  return url;
}
