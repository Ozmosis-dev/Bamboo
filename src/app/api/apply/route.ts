import { NextResponse } from "next/server";
import { createPublicClient } from "@/lib/supabase/public";
import { currentLocationSlug } from "@/lib/location";
import { sendApplicationEmail } from "@/lib/email";

export const dynamic = "force-dynamic";

const MAX_RESUME_BYTES = 5 * 1024 * 1024;
const RESUME_TYPES: Record<string, string> = {
  "application/pdf": ".pdf",
  "application/msword": ".doc",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
    ".docx",
};

const bad = (message: string) =>
  NextResponse.json({ ok: false, error: message }, { status: 400 });

export async function POST(request: Request) {
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return bad("Could not read the form.");
  }

  /* Honeypot: real visitors never see this field. Pretend success so bots
   * learn nothing. */
  if (String(form.get("company") ?? "") !== "") {
    return NextResponse.json({ ok: true });
  }

  const name = String(form.get("name") ?? "").trim();
  const email = String(form.get("email") ?? "").trim();
  const phone = String(form.get("phone") ?? "").trim();
  const resume = form.get("resume");

  if (name.length < 2 || name.length > 120) return bad("Please enter your name.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 254)
    return bad("Please enter a valid email address.");
  if (phone.replace(/\D/g, "").length < 7 || phone.length > 30)
    return bad("Please enter a valid phone number.");
  if (!(resume instanceof File) || resume.size === 0)
    return bad("Please attach your résumé.");
  const ext = RESUME_TYPES[resume.type];
  if (!ext) return bad("Résumés must be a PDF or Word document.");
  if (resume.size > MAX_RESUME_BYTES)
    return bad("Résumés must be 5 MB or smaller.");

  const locationSlug = currentLocationSlug();
  const supabase = createPublicClient();
  const resumeBuffer = Buffer.from(await resume.arrayBuffer());

  /* Keep the applicant's filename for the admin, but store under a random
   * path so uploads can't collide or be guessed. */
  const safeName =
    resume.name
      .replace(/[^a-zA-Z0-9._-]+/g, "-")
      .replace(/^[-.]+|[-.]+$/g, "")
      .slice(0, 80) || `resume${ext}`;
  const path = `${locationSlug}/${crypto.randomUUID()}/${safeName}`;

  const { error: uploadError } = await supabase.storage
    .from("resumes")
    .upload(path, resumeBuffer, { contentType: resume.type });
  if (uploadError) {
    return NextResponse.json(
      { ok: false, error: "We couldn't save your résumé. Please try again." },
      { status: 500 }
    );
  }

  const { error: insertError } = await supabase.from("job_applications").insert({
    location_slug: locationSlug,
    name,
    email,
    phone,
    resume_path: path,
  });
  if (insertError) {
    return NextResponse.json(
      { ok: false, error: "Something went wrong. Please try again." },
      { status: 500 }
    );
  }

  /* Best-effort notification; the application is already saved. */
  await sendApplicationEmail({
    name,
    email,
    phone,
    locationSlug,
    resume: { filename: safeName, content: resumeBuffer },
  });

  return NextResponse.json({ ok: true });
}
