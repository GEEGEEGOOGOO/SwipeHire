import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type" };

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  const authorization = request.headers.get("Authorization");
  if (!authorization) return Response.json({ error: "Missing authorization" }, { status: 401, headers: corsHeaders });
  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { data: { user } } = await admin.auth.getUser(authorization.replace("Bearer ", ""));
  if (!user) return Response.json({ error: "Invalid session" }, { status: 401, headers: corsHeaders });

  try {
    const { applicationId } = await request.json();
    const { data: application, error } = await admin.from("applications").select("candidate_id, job_id, candidate_snapshot").eq("id", applicationId).single();
    if (error || !application) return Response.json({ error: "Application not found" }, { status: 404, headers: corsHeaders });
    const { data: job } = await admin.from("jobs").select("employer_id").eq("id", application.job_id).single();
    if (application.candidate_id !== user.id && job?.employer_id !== user.id) return Response.json({ error: "Not authorised" }, { status: 403, headers: corsHeaders });
    const path = application.candidate_snapshot?.resume_path;
    if (!path) return Response.json({ error: "Resume unavailable" }, { status: 404, headers: corsHeaders });
    const { data: signed, error: signedError } = await admin.storage.from("resumes").createSignedUrl(path, 3600);
    if (signedError || !signed) throw signedError ?? new Error("Could not create resume URL");
    return Response.json({ url: signed.signedUrl }, { headers: corsHeaders });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Resume access failed" }, { status: 500, headers: corsHeaders });
  }
});
