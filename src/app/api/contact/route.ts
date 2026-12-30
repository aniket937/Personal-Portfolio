import { z } from "zod";

const recipient = "aniketsinganjude1@gmail.com";
const submission = z.strictObject({
  name: z
    .string()
    .trim()
    .min(1)
    .max(80)
    .regex(/^[^\r\n\p{Cc}]+$/u),
  email: z.string().trim().max(180).pipe(z.email()),
  message: z.string().trim().min(1).max(1400),
  requestId: z.string().regex(/^[a-f0-9]{32}$/),
});

// Bound email volume on the single local server, including callers who change addresses.
const attempts: { email: string; time: number }[] = [];
function takeSlot(email: string) {
  const now = Date.now();
  while (attempts.length && attempts[0].time <= now - 60000) attempts.shift();
  if (
    attempts.length >= 10 ||
    attempts.filter((a) => a.email === email).length >= 3
  )
    return false;
  attempts.push({ email, time: now });
  return true;
}

function error(status: number, message: string) {
  return Response.json({ error: message }, { status });
}
export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  // Next can normalize loopback URLs to localhost. Preserve the browser-facing host.
  const host = request.headers.get("host") ?? new URL(request.url).host;
  if (
    !origin ||
    (origin !== "https://" + host && origin !== "http://" + host) ||
    request.headers.get("sec-fetch-site") === "cross-site"
  )
    return error(403, "Please use the portfolio contact form.");
  if (request.headers.get("content-type")?.split(";")[0] !== "application/json")
    return error(415, "Expected JSON.");
  const size = Number(request.headers.get("content-length"));
  if (!size || size > 12288)
    return error(413, "Please check the length of your message.");
  const result = submission.safeParse(await request.json().catch(() => null));
  if (!result.success)
    return error(400, "Please check your name, email address and message.");
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from =
    process.env.RESEND_FROM?.trim() ||
    "Aniket’s Portfolio <onboarding@resend.dev>";
  if (!apiKey)
    return error(
      503,
      "The contact form is offline. Please use the email link below.",
    );
  const { name, email, message, requestId } = result.data;
  if (!takeSlot(email.toLowerCase()))
    return error(429, "Please wait a minute before trying again.");

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + apiKey,
        "Content-Type": "application/json",
        "Idempotency-Key": "portfolio/" + requestId,
      },
      body: JSON.stringify({
        from,
        to: [recipient],
        reply_to: email,
        subject: "Portfolio enquiry from " + name,
        text: "From: " + name + " <" + email + ">\n\n" + message,
      }),
      signal: AbortSignal.timeout(10000),
      cache: "no-store",
    });
    if (!response.ok) {
      console.warn(
        "Resend rejected a contact request (HTTP %d)",
        response.status,
      );
      return error(
        502,
        "Couldn’t send your message. Please try again or email me directly.",
      );
    }
    const receipt = await response.json();
    if (typeof receipt?.id === "string" && receipt.id)
      return Response.json({ sent: true });
  } catch {
    // A timeout can occur after acceptance. The form reuses its key on retry.
  }
  return error(
    504,
    "Couldn’t confirm sending. Please retry without changing your message.",
  );
}
