// Shared definitions for access requests: tracks, statuses and their labels.
// Mirrors supabase/migrations/20261203000000_access_requests.sql.

export type UserRole = "regular" | "admin";
export type Track = "report_access" | "report_maintenance";
export type RequestStatus =
  | "submitted"
  | "needs_info"
  | "approved"
  | "completed"
  | "rejected"
  | "cancelled";
export type StatusAction =
  | "approve"
  | "request_info"
  | "reject"
  | "complete"
  | "confirm"
  | "cancel";

export type Profile = {
  id: string;
  email: string;
  full_name: string | null;
  role: UserRole;
};

export type AccessRequest = {
  id: number;
  requester_id: string;
  track: Track;
  resource_type: string;
  resource_name: string;
  access_level: string;
  justification: string;
  needed_by: string | null;
  status: RequestStatus;
  created_at: string;
  updated_at: string;
};

export type RequestMessage = {
  id: number;
  request_id: number;
  author_id: string;
  kind: "comment" | "status_change";
  body: string | null;
  from_status: RequestStatus | null;
  to_status: RequestStatus | null;
  created_at: string;
  author: { email: string; role: UserRole } | null;
};

type Step = { actor: string; text: string };

export const TRACKS: Record<
  Track,
  { label: string; summary: string; steps: [Step, Step, Step] }
> = {
  report_access: {
    label: "Report access",
    summary: "View an existing report.",
    steps: [
      { actor: "Report user", text: "Submits and tracks a request." },
      { actor: "Line manager", text: "Checks business need and entitlement." },
      { actor: "Operations", text: "Sets up approved report access." },
    ],
  },
  report_maintenance: {
    label: "Report maintenance",
    summary: "Role or schema access to query or maintain tables.",
    steps: [
      { actor: "Reporting analyst", text: "Requests the role or schema access needed." },
      { actor: "Operations", text: "Grants approved access and logs the grant." },
      {
        actor: "Reporting analyst",
        text: "Verifies figures with read-only queries or maintains designated tables.",
      },
    ],
  },
};

export const RESOURCE_TYPES: Record<string, string> = {
  report: "Report",
  role: "Role",
  schema: "Schema",
  table: "Table",
};

export const ACCESS_LEVELS: Record<string, string> = {
  view: "View report",
  read_only: "Read-only queries",
  maintain: "Maintain designated tables",
};

export const ACTIVE_STATUSES: RequestStatus[] = ["submitted", "needs_info", "approved"];

export function isActive(status: RequestStatus) {
  return ACTIVE_STATUSES.includes(status);
}

export function statusLabel(status: RequestStatus, track: Track) {
  switch (status) {
    case "submitted":
      return "Awaiting review";
    case "needs_info":
      return "Info requested";
    case "approved":
      return track === "report_access" ? "Approved, awaiting setup" : "Granted, awaiting verification";
    case "completed":
      return "Complete";
    case "rejected":
      return "Rejected";
    case "cancelled":
      return "Cancelled";
  }
}

export const STATUS_TONE: Record<RequestStatus, string> = {
  submitted: "bg-coral/10 text-coral-dark ring-coral/40",
  needs_info: "bg-amber-100 text-amber-900 ring-amber-400/60",
  approved: "bg-crimson/10 text-crimson ring-crimson/40",
  completed: "bg-ink text-paper ring-ink",
  rejected: "bg-stone-200 text-stone-700 ring-stone-400 line-through decoration-1",
  cancelled: "bg-stone-100 text-stone-500 ring-stone-300",
};

export type StepState = "done" | "current" | "upcoming" | "stopped";

// Where a request sits on its track's three steps.
// `previous` is the status before a rejection/cancellation, to show where it stopped.
export function stepStates(
  status: RequestStatus,
  previous: RequestStatus | null,
): [StepState, StepState, StepState] {
  switch (status) {
    case "submitted":
    case "needs_info":
      return ["done", "current", "upcoming"];
    case "approved":
      return ["done", "done", "current"];
    case "completed":
      return ["done", "done", "done"];
    case "rejected":
    case "cancelled":
      return previous === "approved"
        ? ["done", "done", "stopped"]
        : ["done", "stopped", "upcoming"];
  }
}

export const ACTION_LABELS: Record<StatusAction, string> = {
  approve: "Approve",
  request_info: "Ask for more info",
  reject: "Reject",
  complete: "Mark access set up",
  confirm: "Confirm access verified",
  cancel: "Cancel request",
};

// Which buttons to show; the database enforces the same rules.
export function availableActions(
  req: Pick<AccessRequest, "status" | "track" | "requester_id">,
  viewer: Pick<Profile, "id" | "role">,
): StatusAction[] {
  const admin = viewer.role === "admin";
  const owner = req.requester_id === viewer.id;
  const out: StatusAction[] = [];
  if (admin && (req.status === "submitted" || req.status === "needs_info")) out.push("approve");
  if (admin && req.status === "submitted") out.push("request_info");
  if (admin && req.track === "report_access" && req.status === "approved") out.push("complete");
  if (owner && req.track === "report_maintenance" && req.status === "approved") out.push("confirm");
  if (admin && isActive(req.status)) out.push("reject");
  if (owner && (req.status === "submitted" || req.status === "needs_info")) out.push("cancel");
  return out;
}

export function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "America/Chicago",
  });
}

export function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "America/Chicago",
  });
}
