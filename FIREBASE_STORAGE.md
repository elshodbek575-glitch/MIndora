# FIREBASE_STORAGE — files, uploads and private downloads

Supabase Storage is replaced by **Cloud Storage for Firebase**. All file access
goes through `src/services/firebase/storage.ts`; pages never import the Storage
SDK.

## Buckets and limits

One Cloud Storage bucket is used, with four logical folders:

| Folder | Used by | Types | Max size |
| --- | --- | --- | --- |
| `avatars/{uid}/…` | Settings → profile photo | PNG, JPEG, WebP | 2 MB |
| `portfolio/{uid}/…` | Portfolio project image | PNG, JPEG, WebP | 5 MB |
| `notebooks/{uid}/{notebookId}/…` | StudySpace documents | PDF, DOC, DOCX, PPT, PPTX, TXT, MD | 25 MB |
| `certificates/{uid}/…` | Certificates | PDF, PNG, JPEG, WebP | 10 MB |

The limits exist twice on purpose: the client checks them for a friendly error
(`validateFile`), and `storage.rules` enforces them server-side.

## Upload flow

```ts
const { path, downloadUrl } = await uploadFile(
  `notebooks/${uid}/${notebookId}/${crypto.randomUUID()}-chapter-1.pdf`,
  file,
  (percent) => setProgress(percent),
);
```

- `uploadFile` uses `uploadBytesResumable`, so **real progress** is reported
  (0–99 % during transfer, 100 % on completion).
- The object path starts with the signed-in uid, which is exactly what
  `storage.rules` checks.
- Notebook uploads then write a `notebookFiles` document
  (`file_name`, `file_path`, `file_type`, `file_size`). If the Firestore write
  fails, the uploaded object is deleted again — no orphaned files, no fake
  success.
- In demo mode no upload is attempted; the UI says Firebase Storage is required.

## Private access and download URLs

Nothing in Storage is public. Files are read through Firebase **download URLs**:

```ts
const url = await downloadUrl(file.file_path); // null if not permitted
const urls = await downloadUrls(paths);        // { path: url }
```

A download URL is an unguessable, tokenised bearer link to a private object
(the Cloud Storage equivalent of a Supabase signed URL). `notebookSignedUrls()`
maps them back onto `notebookFiles` ids so the existing StudySpace UI can keep
opening documents in a new tab.

Signed URLs are also available server-side when a URL must expire:
`prepareStudyDocument` (Cloud Function) returns a 15-minute v4 signed URL after
verifying that the file belongs to the caller.

## Delete flow

```ts
await removeFile(file.file_path);                 // Storage object
await deleteNotebookFile(userId, file);           // Firestore record + object
await deleteNotebook(userId, notebookId);         // all files + the notebook
```

Deleting a notebook removes every document object under
`notebooks/{uid}/{notebookId}/` and its `notebookFiles` records.

Account deletion removes all four uid prefixes (`avatars/`, `portfolio/`,
`notebooks/`, `certificates/`) in the `deleteAccount` Cloud Function.

## Rules summary

`storage.rules`:

- read: only the owner (`request.auth.uid == userId`),
- create/update: owner **and** an allowed content type **and** size limit,
- delete: owner,
- everything else: denied.

## Deploy

```bash
firebase deploy --only storage
```

Test locally with the emulator suite (`firebase emulators:start`) and
`VITE_USE_FIREBASE_EMULATORS=true`.

## Troubleshooting

| Symptom | Fix |
| --- | --- |
| “Upload rejected” | Deploy `storage.rules`; confirm you are signed in |
| “That file is larger than the Storage limit” | Check `bucketLimits` and the rule |
| Document link opens but shows an error | The tokenised URL expired or the object was deleted; reload the workspace |
| CORS error on download | Add your origin to the bucket CORS config (`gsutil cors set cors.json gs://<bucket>`) |
