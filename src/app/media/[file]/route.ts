import { mediaRoot } from "../../../server/store";
import fs from "node:fs/promises";
import path from "node:path";
export async function GET(
  _: Request,
  { params }: { params: Promise<{ file: string }> },
) {
  const { file } = await params;
  if (!/^[0-9a-f-]{36}\.(webp|pdf)$/.test(file))
    return new Response(null, { status: 404 });
  try {
    const bytes = await fs.readFile(path.join(mediaRoot, file));
    return new Response(new Uint8Array(bytes), {
      headers: {
        "Content-Type": file.endsWith(".pdf")
          ? "application/pdf"
          : "image/webp",
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "public,max-age=31536000,immutable",
      },
    });
  } catch {
    return new Response(null, { status: 404 });
  }
}
