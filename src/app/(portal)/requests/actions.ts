"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { StatusAction, Track } from "@/lib/requests";

function text(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

function withMessage(path: string, params: Record<string, string>): never {
  redirect(`${path}?${new URLSearchParams(params).toString()}`);
}

export async function createRequest(formData: FormData) {
  const track = text(formData, "track") as Track;
  const back = `/requests/new?track=${track}`;
  const resourceName = text(formData, "resource_name");
  const justification = text(formData, "justification");
  const neededBy = text(formData, "needed_by") || null;

  let resourceType: string;
  let accessLevel: string;
  if (track === "report_access") {
    resourceType = "report";
    accessLevel = "view";
  } else if (track === "report_maintenance") {
    resourceType = text(formData, "resource_type");
    accessLevel = text(formData, "access_level");
  } else {
    withMessage("/requests/new", { error: "Choose a track." });
  }

  if (!resourceName || !justification) {
    redirect(`${back}&error=${encodeURIComponent("Fill in the name and the business need.")}`);
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("access_requests")
    .insert({
      track,
      resource_type: resourceType,
      resource_name: resourceName,
      access_level: accessLevel,
      justification,
      needed_by: neededBy,
    })
    .select("id")
    .single();

  if (error) redirect(`${back}&error=${encodeURIComponent(error.message)}`);

  revalidatePath("/", "layout");
  withMessage(`/requests/${data.id}`, { message: "Request submitted." });
}

export async function addComment(requestId: number, formData: FormData) {
  const body = text(formData, "body");
  const path = `/requests/${requestId}`;
  if (!body) withMessage(path, { error: "Write a reply first." });

  const supabase = await createClient();
  const { error } = await supabase
    .from("request_messages")
    .insert({ request_id: requestId, body });
  if (error) withMessage(path, { error: error.message });

  revalidatePath("/", "layout");
  redirect(path);
}

export async function changeStatus(
  requestId: number,
  action: StatusAction,
  formData: FormData,
) {
  const note = text(formData, "note") || null;
  const path = `/requests/${requestId}`;

  const supabase = await createClient();
  const { error } = await supabase.rpc("change_request_status", {
    p_request_id: requestId,
    p_action: action,
    p_note: note,
  });
  if (error) withMessage(path, { error: error.message });

  revalidatePath("/", "layout");
  redirect(path);
}
