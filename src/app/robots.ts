import type { MetadataRoute } from "next";
import { getCurrentLocation, siteUrl } from "@/lib/location";

/* Domain comes from the locations table; revalidate like the site pages so a
 * domain change doesn't require a redeploy. */
export const revalidate = 300;

export default async function robots(): Promise<MetadataRoute.Robots> {
  const location = await getCurrentLocation();
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: "/admin" }],
    sitemap: `${siteUrl(location)}/sitemap.xml`,
  };
}
