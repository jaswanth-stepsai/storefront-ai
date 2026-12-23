import { AbstractFileProviderService, ModuleProvider, Modules } from "@medusajs/framework/utils";
import s3 from "@medusajs/file-s3";
import local from "@medusajs/file-local";
import { bucketConfig } from "../../platform/bucket";
import { forward, storeConfig } from "../route";

const S3: any = (s3 as any).services[0];
const Local: any = (local as any).services[0];
const made = new Map<string, { sig: string; inst: any }>();
const PUBLIC = () => process.env.PUBLIC_API_URL || "http://localhost:9000";

// Files are stored by the platform: one bucket (S3_* settings in the backend environment), a folder per store.
// Without a bucket (local demo) each store gets its own folder on the server.
class FileRouter extends AbstractFileProviderService {
  static identifier = "s3";
  constructor(protected cradle_: Record<string, unknown>) { super(); }
  async forStore() {
    const { slug } = await storeConfig("files", "File storage");
    const cfg = bucketConfig();
    const sig = JSON.stringify(cfg), hit = made.get(slug);
    if (hit?.sig === sig) return hit.inst;
    const inst = cfg
      ? new S3(this.cradle_, { ...cfg, prefix: `${slug}/` })
      : new Local(this.cradle_, { upload_dir: `static/${slug}`, private_upload_dir: `static/${slug}/private`, backend_url: `${PUBLIC()}/static/${slug}` });
    made.set(slug, { sig, inst });
    return inst;
  }
}
forward(FileRouter, ["upload", "getUploadStream", "delete", "getDownloadStream", "getAsBuffer", "getPresignedDownloadUrl", "getPresignedUploadUrl"], (s) => s.forStore());
export default ModuleProvider(Modules.FILE, { services: [FileRouter as any] });
