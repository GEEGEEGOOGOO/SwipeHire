import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const fieldMap: Record<string, string> = {
  fullName: "full_name",
  email: "email",
  phone: "phone",
  location: "location",
  resumePath: "resume_path",
  workAuthorization: "work_authorization",
  expectedSalary: "expected_salary",
};

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (request.method !== "POST") return Response.json({ error: "Method not allowed" }, { status: 405, headers: corsHeaders });

  const authorization = request.headers.get("Authorization");
  if (!authorization) return Response.json({ error: "Missing authorization" }, { status: 401, headers: corsHeaders });

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const admin = createClient(supabaseUrl, serviceRoleKey);
  const token = authorization.replace("Bearer ", "");
  const { data: { user }, error: authError } = await admin.auth.getUser(token);
  if (authError || !user) return Response.json({ error: "Invalid session" }, { status: 401, headers: corsHeaders });

  try {
    const { jobId } = await request.json();
    if (!jobId) return Response.json({ error: "jobId is required" }, { status: 400, headers: corsHeaders });

    const [{ data: profile, error: profileError }, { data: job, error: jobError }] = await Promise.all([
      admin.from("profiles").select("*").eq("id", user.id).single(),
      admin.from("jobs").select("*").eq("id", jobId).eq("is_active", true).single(),
    ]);
    if (profileError || !profile) throw new Error("Candidate profile not found");
    if (jobError || !job) return Response.json({ error: "Job not found" }, { status: 404, headers: corsHeaders });

    const missingFields = (job.required_fields ?? []).filter((field: string) => {
      const value = profile[fieldMap[field] ?? field];
      return value === undefined || value === null || value === "" || (Array.isArray(value) && value.length === 0);
    });

    const snapshot = {
      full_name: profile.full_name,
      email: profile.email,
      phone: profile.phone,
      skills: profile.skills,
      experience: profile.experience,
      portfolio_url: profile.portfolio_url,
      linkedin_url: profile.linkedin_url,
      github_url: profile.github_url,
      resume_path: profile.resume_path,
    };

    if (missingFields.length > 0) {
      const { data, error } = await admin.from("applications").upsert({
        candidate_id: user.id, job_id: job.id, apply_channel: job.apply_channel,
        status: "NEEDS_INFO", missing_fields: missingFields, candidate_snapshot: snapshot,
      }, { onConflict: "candidate_id,job_id" }).select("id, status, missing_fields").single();
      if (error) throw error;
      return Response.json({ status: data.status, receiptId: data.id, missingFields: data.missing_fields }, { headers: corsHeaders });
    }

    if (job.apply_channel === "SWIPEHIRE_DIRECT") {
      const { data, error } = await admin.from("applications").upsert({
        candidate_id: user.id, job_id: job.id, apply_channel: job.apply_channel,
        status: "SUBMITTED", employer_status: "NEW", candidate_snapshot: snapshot,
        missing_fields: [], submitted_at: new Date().toISOString(), error_message: null,
      }, { onConflict: "candidate_id,job_id" }).select("id, status").single();
      if (error) throw error;
      return Response.json({ status: data.status, receiptId: data.id }, { headers: corsHeaders });
    }

    if (job.apply_channel === "EXTERNAL_LINK") {
      const { data, error } = await admin.from("applications").upsert({
        candidate_id: user.id, job_id: job.id, apply_channel: job.apply_channel,
        status: "NEEDS_EXTERNAL_APPLY", candidate_snapshot: snapshot, missing_fields: [],
      }, { onConflict: "candidate_id,job_id" }).select("id, status").single();
      if (error) throw error;
      return Response.json({ status: data.status, receiptId: data.id, applyUrl: job.apply_url }, { headers: corsHeaders });
    }

    const message = job.apply_channel === "EMAIL"
      ? "Email delivery is not configured yet."
      : "No safe application route is available for this job.";
    const finalStatus = job.apply_channel === "EMAIL" ? "FAILED" : "UNSUPPORTED";
    const { data, error } = await admin.from("applications").upsert({
      candidate_id: user.id, job_id: job.id, apply_channel: job.apply_channel,
      status: finalStatus, candidate_snapshot: snapshot, error_message: message,
    }, { onConflict: "candidate_id,job_id" }).select("id, status, error_message").single();
    if (error) throw error;
    return Response.json({ status: data.status, receiptId: data.id, errorMessage: data.error_message }, { headers: corsHeaders });
  } catch (error) {
    console.error(error);
    return Response.json({ status: "FAILED", errorMessage: error instanceof Error ? error.message : "Application could not be processed." }, { status: 500, headers: corsHeaders });
  }
});
