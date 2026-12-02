const ALLOWED_ORIGINS = new Set([
  "https://www.jukeboxd.ca",
  "https://jukeboxd.ca",
  "capacitor://localhost",
  "https://localhost",
  "http://localhost",
  "http://localhost:3000",
  "http://localhost:5173",
]);

// This project's Vercel deployments only: juke-<hash or git-branch>-<team>.vercel.app. CORS is not the security boundary (the user's token is); it only decides which pages may call the function from a browser.
const PREVIEW_ORIGIN = /^https:\/\/juke-[a-z0-9-]+-finleys-projects-4cc24f75\.vercel\.app$/;

export function isAllowedOrigin(origin: string | null, extraOrigins: string[] = []): boolean {
  if (!origin) return false;
  return ALLOWED_ORIGINS.has(origin) || PREVIEW_ORIGIN.test(origin) || extraOrigins.includes(origin);
}

// EXTRA_ALLOWED_ORIGINS is a comma-separated secret for one-off origins, so they never need a code change.
export function parseExtraOrigins(value: string | undefined): string[] {
  return (value ?? "").split(",").map((origin) => origin.trim()).filter(Boolean);
}

export function corsHeaders(origin: string | null, extraOrigins: string[] = []): Record<string, string> {
  const headers: Record<string, string> = { "Content-Type": "application/json", Vary: "Origin" };
  if (origin && isAllowedOrigin(origin, extraOrigins)) {
    headers["Access-Control-Allow-Origin"] = origin;
    headers["Access-Control-Allow-Methods"] = "POST,OPTIONS";
    headers["Access-Control-Allow-Headers"] = "authorization, apikey, content-type, x-client-info";
  }
  return headers;
}
