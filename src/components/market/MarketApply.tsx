"use client";

import { useRef, useState } from "react";

type Status = "idle" | "sending" | "sent" | "error";

const field =
  "w-full border border-seam bg-transparent px-4 py-3 text-[15px] text-washi " +
  "placeholder:text-tatami/60 transition-colors focus:border-gold focus:outline-none";

/** Job application form on the coming-soon panel (anchor target of the
 * Now-Hiring banner). Submits multipart to /api/apply; the panel swaps to a
 * confirmation in place so the page never navigates away. */
export function MarketApply() {
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState("");
  const [fileName, setFileName] = useState("");
  const formRef = useRef<HTMLFormElement>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (status === "sending") return;
    setStatus("sending");
    setError("");
    try {
      const res = await fetch("/api/apply", {
        method: "POST",
        body: new FormData(e.currentTarget),
      });
      const data = (await res.json()) as { ok: boolean; error?: string };
      if (!data.ok) {
        setStatus("error");
        setError(data.error ?? "Something went wrong. Please try again.");
        return;
      }
      setStatus("sent");
    } catch {
      setStatus("error");
      setError("Something went wrong. Please check your connection and try again.");
    }
  }

  if (status === "sent") {
    return (
      <div
        role="status"
        className="flex flex-col items-center gap-4 border border-seam px-6 py-12 text-center"
      >
        <span aria-hidden className="h-10 w-px bg-gradient-to-b from-transparent to-gold" />
        <p className="m-eyebrow">
          Application received <span className="m-kanji font-normal">· 受付済</span>
        </p>
        <p className="m-serif max-w-md text-balance text-2xl leading-snug">
          Thank you — we have your application.
        </p>
        <p className="max-w-sm text-sm leading-relaxed text-tatami">
          We&apos;ll reach out as we build the opening team.
        </p>
      </div>
    );
  }

  return (
    <form ref={formRef} onSubmit={onSubmit} noValidate className="text-left">
      {/* honeypot — hidden from people, tempting to bots */}
      <div aria-hidden className="absolute -left-[9999px] top-auto h-px w-px overflow-hidden">
        <label>
          Company
          <input type="text" name="company" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block sm:col-span-2">
          <span className="m-caps mb-2 block text-[11px] text-tatami">Full name</span>
          <input
            name="name"
            required
            minLength={2}
            maxLength={120}
            autoComplete="name"
            placeholder="Your name"
            className={field}
          />
        </label>
        <label className="block">
          <span className="m-caps mb-2 block text-[11px] text-tatami">Email</span>
          <input
            type="email"
            name="email"
            required
            maxLength={254}
            autoComplete="email"
            placeholder="you@example.com"
            className={field}
          />
        </label>
        <label className="block">
          <span className="m-caps mb-2 block text-[11px] text-tatami">Phone</span>
          <input
            type="tel"
            name="phone"
            required
            maxLength={30}
            autoComplete="tel"
            placeholder="(423) 555-0100"
            className={field}
          />
        </label>
        <div className="sm:col-span-2">
          <span className="m-caps mb-2 block text-[11px] text-tatami">Résumé</span>
          <label className="group flex cursor-pointer items-center justify-between gap-4 border border-dashed border-seam px-4 py-3.5 transition-colors hover:border-gold">
            <span className="truncate text-[15px] text-washi">
              {fileName || <span className="text-tatami/70">Attach your résumé</span>}
            </span>
            <span className="m-caps shrink-0 text-[11px] text-gold-soft">
              {fileName ? "Change file" : "Choose file"}
            </span>
            <input
              type="file"
              name="resume"
              required
              accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              className="sr-only"
              onChange={(e) => setFileName(e.currentTarget.files?.[0]?.name ?? "")}
            />
          </label>
          <p className="mt-2 text-xs text-tatami/70">PDF or Word document, up to 5 MB.</p>
        </div>
      </div>

      {status === "error" && (
        <p role="alert" className="mt-5 border border-verm/60 px-4 py-3 text-sm text-washi">
          {error}
        </p>
      )}

      <div className="mt-7 flex flex-col items-center gap-4 sm:flex-row sm:justify-between">
        <p className="text-xs leading-relaxed text-tatami/70">
          Your details go straight to our hiring team — nowhere else.
        </p>
        <button
          type="submit"
          disabled={status === "sending"}
          className="m-caps group inline-flex shrink-0 items-center gap-3.5 bg-verm px-9 py-4 text-[13px] text-washi transition-colors hover:bg-price disabled:cursor-wait disabled:opacity-70"
        >
          {status === "sending" ? "Sending…" : "Submit application"}
          <span
            aria-hidden
            className="h-px w-6 bg-washi/70 transition-all duration-300 group-hover:w-10"
          />
        </button>
      </div>
    </form>
  );
}
