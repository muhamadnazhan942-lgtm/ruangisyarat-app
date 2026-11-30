export const supabaseUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").trim();
export const supabaseAnonKey = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "").trim();

export const isSupabaseConfigured = supabaseUrl.length > 0 && supabaseAnonKey.length > 0;

const configuredSiteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? "").trim().replace(/\/+$/, "");
const vercelUrl = (process.env.VERCEL_URL ?? "").trim();

export const siteUrl =
  configuredSiteUrl || (vercelUrl ? `https://${vercelUrl}` : "http://localhost:3000");

export function resolveSiteUrl(requestHeaders?: Pick<Headers, "get">): string {
  if (configuredSiteUrl && !configuredSiteUrl.includes("localhost")) {
    return configuredSiteUrl;
  }

  const forwardedHost = requestHeaders?.get("x-forwarded-host")?.split(",")[0]?.trim();
  const host = forwardedHost || requestHeaders?.get("host")?.trim();
  if (host && !host.startsWith("localhost") && !host.startsWith("127.0.0.1")) {
    const proto = requestHeaders?.get("x-forwarded-proto")?.split(",")[0]?.trim() || "https";
    return `${proto}://${host}`;
  }

  return siteUrl;
}
