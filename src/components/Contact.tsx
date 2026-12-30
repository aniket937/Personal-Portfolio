import { useRef, useState } from "react";
import { useContent } from "./ContentProvider";
import { useNetworks } from "./useNetworks";
import css from "./contact.module.css";
export function Contact({ go }: { go: (path: string) => void }) {
  const { profile } = useContent();
  const [github, linkedin, instagram, x] = useNetworks();
  const email = [
    "Email",
    "mailto:" + profile.email,
    "",
    <g
      key="mail"
      stroke="currentColor"
      fill="none"
      strokeWidth="1.75"
      strokeLinejoin="round"
    >
      <rect x="1.5" y="4" width="21" height="16" rx="3" />
      <path d="m2 6 10 7 10-7" />
    </g>,
  ] as const;
  const split = profile.contact.lastIndexOf(" ");
  const [message, set] = useState("");
  const [sending, setSending] = useState(false);
  const [receipt, setReceipt] = useState<{ ok: boolean; text: string } | null>(
    null,
  );
  const retry = useRef<{ draft: string; id: string } | null>(null);
  async function send(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;
    const form = event.currentTarget;
    const fields = Object.fromEntries(new FormData(form));
    const draft = JSON.stringify(fields);
    if (retry.current?.draft !== draft) {
      const bytes = crypto.getRandomValues(new Uint8Array(16));
      retry.current = {
        draft,
        id: Array.from(bytes, (n) => n.toString(16).padStart(2, "0")).join(""),
      };
    }
    setSending(true);
    setReceipt(null);
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...fields, requestId: retry.current.id }),
      });
      const result = await response.json();
      if (response.ok && result.sent) {
        retry.current = null;
        form.reset();
        setReceipt({ ok: true, text: "Thanks! Your message was sent." });
      } else {
        setReceipt({
          ok: false,
          text: result.error || "Couldn’t send your message. Please try again.",
        });
      }
    } catch {
      setReceipt({
        ok: false,
        text: "Couldn’t confirm sending. Check your connection and retry.",
      });
    } finally {
      setSending(false);
      requestAnimationFrame(() =>
        form.querySelector("output")?.scrollIntoView({ block: "nearest" }),
      );
    }
  }

  return (
    <section className={css.contact} data-static aria-label="Contact">
      <div className={css.compose}>
        <div className={css.kicker}>Contact</div>
        <h1>
          {profile.contact.slice(0, split + 1)}
          <em>{profile.contact.slice(split + 1)}</em>
        </h1>
        <form
          className={css.message}
          onSubmit={send}
          aria-busy={sending}
          onChange={() => setReceipt(null)}
        >
          <div className={css.fields}>
            <label>
              Name
              <input
                required
                readOnly={sending}
                name="name"
                autoComplete="name"
                maxLength={80}
                pattern=".*\S.*"
              />
            </label>
            <label>
              Email
              <input
                required
                readOnly={sending}
                name="email"
                type="email"
                autoComplete="email"
                maxLength={180}
              />
            </label>
          </div>
          <label>
            Message
            <textarea
              required
              readOnly={sending}
              name="message"
              rows={3}
              maxLength={1400}
              onInput={(e) =>
                e.currentTarget.setCustomValidity(
                  e.currentTarget.value.trim() ? "" : "Enter a message.",
                )
              }
            />
          </label>
          <div className={css.actions}>
            <button type="submit" disabled={sending}>
              {sending ? "Sending…" : "Send message"}
              <svg
                aria-hidden="true"
                width="16"
                height="16"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
              >
                <path d="M3 13 13 3M3 3h10v10" />
              </svg>
            </button>
          </div>
          <output
            className={css.delivery}
            data-ok={receipt?.ok}
            aria-live="polite"
          >
            {receipt?.text}
          </output>
        </form>
        <button className={css.home} onClick={() => go("/")}>
          Return home ↗
        </button>
      </div>
      <div className={css.connect}>
        <div role="group" aria-label="Contact links" className={css.apps}>
          {[github, email, linkedin, instagram, x].map(
            ([name, url, , icon]) =>
              url && (
                <a
                  key={name}
                  aria-label={name}
                  href={url}
                  target={name === "Email" ? undefined : "_blank"}
                  rel="noreferrer"
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    aria-hidden="true"
                  >
                    {icon}
                  </svg>
                  <small>{name}</small>
                </a>
              ),
          )}
        </div>
        <div className={css.address}>
          <a href={"mailto:" + profile.email}>{profile.email}</a>
          <button
            type="button"
            aria-label="Copy email address"
            title="Copy email address"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(profile.email);
                set("Email copied");
              } catch {
                set("Select the address above to copy");
              }
              setTimeout(() => set(""), 2400);
            }}
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              aria-hidden="true"
            >
              <rect x="7" y="7" width="10" height="11" rx="2" />
              <path d="M4 13H3a1 1 0 0 1-1-1V3q0-1 1-1h8q1 0 1 1v1" />
            </svg>
          </button>
          <output aria-live="polite">{message}</output>
        </div>
      </div>
    </section>
  );
}
