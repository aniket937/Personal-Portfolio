import { readMedia } from "../../../server/store";
export async function GET(
  _: Request,
  { params }: { params: Promise<{ file: string }> },
) {
  const { file } = await params;
  if (!/^[0-9a-f-]{36}\.(webp|pdf)$/.test(file))
    return new Response(null, { status: 404 });
  try {
    const bytes = await readMedia(file);
    if (!bytes) return new Response(null, { status: 404 });
    return new Response(bytes, {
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
