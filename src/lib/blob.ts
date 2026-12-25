/*
 * Whether a Vercel Blob store is connected. Vercel needs one, as it does not let the app write files.
 * Without one, what is kept is on disk, in the folder "data".
 */
export const usesBlob = Boolean(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);
