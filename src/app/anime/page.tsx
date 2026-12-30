import { adminKey } from "../../server/store";
import Editor from "./Editor";
export const metadata = {
  title: "Portfolio studio",
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";
export default function AdminPage() {
  if (!process.env.VERCEL) adminKey();
  return <Editor chunkUploads={Boolean(process.env.BLOB_READ_WRITE_TOKEN)} />;
}
