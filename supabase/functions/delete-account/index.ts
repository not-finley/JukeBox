import { createClient } from "npm:@supabase/supabase-js@2";
import { deleteUserData } from "./delete-user-data.ts";

const ALLOWED_ORIGINS = new Set([
  "https://www.jukeboxd.ca",
  "https://jukeboxd.ca",
  "capacitor://localhost",
  "https://localhost",
  "http://localhost",
  "http://localhost:3000",
  "http://localhost:5173",
]);

Deno.serve(async (req) => {
  const origin = req.headers.get("origin");
  const headers: Record<string, string> = { "Content-Type": "application/json", Vary: "Origin" };
  if (origin && ALLOWED_ORIGINS.has(origin)) {
    headers["Access-Control-Allow-Origin"] = origin;
    headers["Access-Control-Allow-Methods"] = "POST,OPTIONS";
    headers["Access-Control-Allow-Headers"] = "authorization, apikey, content-type, x-client-info";
  }
  const reply = (status: number, body?: unknown) => new Response(body === undefined ? null : JSON.stringify(body), { status, headers });

  if (req.method === "OPTIONS") return reply(204);
  if (req.method !== "POST") return reply(405, { error: "Method not allowed" });

  const token = req.headers.get("Authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return reply(401, { error: "Not signed in" });

  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // The user id comes only from the verified token, never from the request body.
  const { data, error: authError } = await admin.auth.getUser(token);
  if (authError || !data.user) return reply(401, { error: "Not signed in" });

  try {
    await deleteUserData(admin, data.user.id);
    const { error } = await admin.auth.admin.deleteUser(data.user.id);
    if (error) throw new Error(`auth user: ${error.message}`);
    return reply(200, { ok: true });
  } catch (err) {
    console.error("delete-account failed", data.user.id, err);
    return reply(500, { error: "Could not delete the account. Please try again." });
  }
});
