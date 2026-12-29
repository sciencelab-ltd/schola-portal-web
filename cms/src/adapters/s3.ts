import { createStorage as createS3 } from "emdash/storage/s3";

/**
 * EmDash's S3 storage without signed uploads. The S3 port is closed to browsers, so the editor must
 * send files through the CMS; it does that when signing fails with the code NOT_SUPPORTED.
 */
export function createStorage(config: Record<string, unknown>) {
  const storage = createS3(config);
  storage.getSignedUploadUrl = async () => {
    throw Object.assign(new Error("Signed uploads are disabled"), { code: "NOT_SUPPORTED" });
  };
  return storage;
}
