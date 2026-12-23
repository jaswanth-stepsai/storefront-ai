// The platform's shared bucket (S3_* settings), or null when files stay on the server.
export function bucketConfig(e: Record<string, string | undefined> = process.env) {
  if (!e.S3_BUCKET) return null;
  return { bucket: e.S3_BUCKET, region: e.S3_REGION || "us-east-1", access_key_id: e.S3_ACCESS_KEY_ID, secret_access_key: e.S3_SECRET_ACCESS_KEY,
    file_url: e.S3_FILE_URL || `https://${e.S3_BUCKET}.s3.amazonaws.com`, endpoint: e.S3_ENDPOINT || undefined };
}
