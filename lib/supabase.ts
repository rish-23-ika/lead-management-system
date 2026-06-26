import { createClient, SupabaseClient } from "@supabase/supabase-js";
import type { Lead } from "./types";

let supabaseAdmin: SupabaseClient | null = null;

export function getSupabaseAdmin(): SupabaseClient {
  if (supabaseAdmin) {
    return supabaseAdmin;
  }

  const url = process.env.SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceRoleKey) {
    throw new Error(
      "Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY environment variables"
    );
  }

  supabaseAdmin = createClient(url, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });

  return supabaseAdmin;
}

export async function insertLead(
  lead: Omit<
    Lead,
    | "id"
    | "created_at"
    | "email_sent"
    | "opened"
    | "opened_at"
    | "clicked"
    | "clicked_at"
    | "ai_category"
    | "ai_priority"
  >
): Promise<Lead> {
  const supabase = getSupabaseAdmin();

  const { data, error } = await supabase
    .from("leads")
    .insert(lead)
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to insert lead: ${error.message}`);
  }

  return data as Lead;
}

export async function updateLead(
  id: string,
  updates: Partial<Lead>
): Promise<void> {
  const supabase = getSupabaseAdmin();

  const { error } = await supabase.from("leads").update(updates).eq("id", id);

  if (error) {
    throw new Error(`Failed to update lead: ${error.message}`);
  }
}

export async function markLeadOpened(id: string): Promise<void> {
  const supabase = getSupabaseAdmin();

  const { data: existing, error: fetchError } = await supabase
    .from("leads")
    .select("opened")
    .eq("id", id)
    .single();

  if (fetchError || !existing) {
    return;
  }

  if (existing.opened) {
    return;
  }

  await supabase
    .from("leads")
    .update({ opened: true, opened_at: new Date().toISOString() })
    .eq("id", id);
}

export async function markLeadClicked(id: string): Promise<void> {
  const supabase = getSupabaseAdmin();

  await supabase
    .from("leads")
    .update({
      clicked: true,
      clicked_at: new Date().toISOString(),
    })
    .eq("id", id);
}

export async function getDashboardStats() {
  const supabase = getSupabaseAdmin();

  const { data: leads, error } = await supabase
    .from("leads")
    .select(
      "id, name, email, phone, company, requirement, created_at, email_sent, opened, opened_at, clicked, clicked_at, ai_category, ai_priority"
    )
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(`Failed to fetch leads: ${error.message}`);
  }

  const allLeads = (leads ?? []) as Lead[];
  const totalLeads = allLeads.length;
  const emailsSent = allLeads.filter((l) => l.email_sent).length;
  const emailsOpened = allLeads.filter((l) => l.opened).length;
  const linksClicked = allLeads.filter((l) => l.clicked).length;

  const openRate =
    emailsSent > 0 ? Math.round((emailsOpened / emailsSent) * 100) : 0;
  const clickRate =
    emailsSent > 0 ? Math.round((linksClicked / emailsSent) * 100) : 0;

  return {
    stats: {
      totalLeads,
      emailsSent,
      emailsOpened,
      openRate,
      linksClicked,
      clickRate,
    },
    recentLeads: allLeads.slice(0, 20),
  };
}
