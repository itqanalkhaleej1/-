// بتعمل حساب جديد للفريق. المفتاح السري بيفضل هنا على السيرفر
import { createClient } from "npm:@supabase/supabase-js@2";
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type",
};
const reply = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: cors });
const ALLOWED = [
  "requests",
  "decide",
  "texts",
  "services",
  "gallery",
  "beforeAfter",
  "faq",
  "stats",
  "settings",
];

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const url = Deno.env.get("SUPABASE_URL")!;
  const caller = createClient(url, req.headers.get("apikey")!, {
    global: { headers: { Authorization: req.headers.get("Authorization")! } },
  });
  const { data: isOwner } = await caller.rpc("is_admin");
  if (isOwner !== true) return reply({ error: "forbidden" }, 403);
  const { email, password, perms } = await req.json();
  if (!email || String(password).length < 8 || !Array.isArray(perms))
    return reply({ error: "bad_input" }, 400);
  const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (error) return reply({ error: error.message }, 400);
  const { error: e2 } = await caller.rpc("set_perms", {
    p_email: email,
    p_perms: perms.filter((p: string) => ALLOWED.includes(p)),
  });
  if (e2) {
    await admin.auth.admin.deleteUser(data.user.id);
    return reply({ error: e2.message }, 400);
  }
  return reply({ ok: true });
});
