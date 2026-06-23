import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type" };
const allowedStatuses = new Set(["NEW", "VIEWED", "SHORTLISTED", "REJECTED", "CONTACTED"]);

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  const authorization = request.headers.get("Authorization");
  if (!authorization) return Response.json({ error: "Missing authorization" }, { status: 401, headers: corsHeaders });
  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { data: { user } } = await admin.auth.getUser(authorization.replace("Bearer ", ""));
  if (!user) return Response.json({ error: "Invalid session" }, { status: 401, headers: corsHeaders });

  try {
    const { applicationId, employerStatus } = await request.json();
    if (!applicationId || !allowedStatuses.has(employerStatus)) return Response.json({ error: "Invalid request" }, { status: 400, headers: corsHeaders });
    const { data: application, error: applicationError } = await admin.from("applications").select("job_id").eq("id", applicationId).single();
    if (applicationError || !application) return Response.json({ error: "Application not found" }, { status: 404, headers: corsHeaders });
    const { data: job } = await admin.from("jobs").select("employer_id").eq("id", application.job_id).single();
    if (!job || job.employer_id !== user.id) return Response.json({ error: "Not authorised" }, { status: 403, headers: corsHeaders });
    const { error } = await admin.from("applications").update({ employer_status: employerStatus, employer_updated_at: new Date().toISOString() }).eq("id", applicationId);
    if (error) throw error;
    return Response.json({ employerStatus }, { headers: corsHeaders });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Update failed" }, { status: 500, headers: corsHeaders });
  }
});
