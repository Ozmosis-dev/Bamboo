import { createAdminClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const LOCATION_LABEL: Record<string, string> = {
  chattanooga: "Chattanooga",
  birmingham: "Birmingham",
};

export default async function ApplicationsPage() {
  const supabase = await createAdminClient();
  const { data: applications } = await supabase
    .from("job_applications")
    .select("id, location_slug, name, email, phone, resume_path, created_at")
    .order("created_at", { ascending: false });

  /* Résumés live in a private bucket — hand the admin hour-long signed links. */
  const resumeLinks = new Map<string, string>();
  for (const app of applications ?? []) {
    if (!app.resume_path) continue;
    const { data } = await supabase.storage
      .from("resumes")
      .createSignedUrl(app.resume_path, 3600);
    if (data?.signedUrl) resumeLinks.set(app.id, data.signedUrl);
  }

  return (
    <>
      <h1 className="text-2xl font-semibold">Job applications</h1>
      <p className="mt-1 text-sm text-ink-soft">
        Everyone who has applied through the website, newest first. Résumé
        links are private and expire after an hour — refresh the page for
        fresh ones.
      </p>

      {(applications ?? []).length === 0 ? (
        <div className="a-card mt-8 p-10 text-center text-sm text-ink-soft">
          No applications yet. They&apos;ll appear here as soon as someone
          applies through the site.
        </div>
      ) : (
        <div className="a-card mt-8 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-line text-left text-xs uppercase tracking-wide text-ink-soft">
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Contact</th>
                <th className="px-4 py-3">Location</th>
                <th className="px-4 py-3">Applied</th>
                <th className="px-4 py-3">Résumé</th>
              </tr>
            </thead>
            <tbody>
              {(applications ?? []).map((app) => (
                <tr key={app.id} className="border-b border-line last:border-0">
                  <td className="px-4 py-3 font-medium">{app.name}</td>
                  <td className="px-4 py-3">
                    <a
                      href={`mailto:${app.email}`}
                      className="block text-bamboo-700 underline"
                    >
                      {app.email}
                    </a>
                    <a href={`tel:${app.phone}`} className="text-ink-soft">
                      {app.phone}
                    </a>
                  </td>
                  <td className="px-4 py-3">
                    {LOCATION_LABEL[app.location_slug] ?? app.location_slug}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-ink-soft">
                    {new Date(app.created_at).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </td>
                  <td className="px-4 py-3">
                    {resumeLinks.has(app.id) ? (
                      <a
                        href={resumeLinks.get(app.id)}
                        target="_blank"
                        rel="noreferrer"
                        className="text-bamboo-700 underline"
                      >
                        Download
                      </a>
                    ) : (
                      <span className="text-ink-soft">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
