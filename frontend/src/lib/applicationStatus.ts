export const APPLICATION_STATUSES = [
  "Saved",
  "Applied",
  "Assessment",
  "Interview",
  "Final interview",
  "Offer",
  "Rejected",
  "Withdrawn",
] as const;

export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

/** Stages drawn on the career track, in order. Closed outcomes end the track. */
export const TRACK_STAGES: ApplicationStatus[] = [
  "Saved",
  "Applied",
  "Assessment",
  "Interview",
  "Final interview",
  "Offer",
];

const CLOSED_STATUSES: ApplicationStatus[] = ["Rejected", "Withdrawn"];

const BACKEND_BY_STATUS: Record<ApplicationStatus, string> = {
  Saved: "SAVED",
  Applied: "APPLIED",
  Assessment: "ASSESSMENT",
  Interview: "INTERVIEW",
  "Final interview": "FINAL_INTERVIEW",
  Offer: "OFFER",
  Rejected: "REJECTED",
  Withdrawn: "WITHDRAWN",
};

const STATUS_BY_BACKEND = Object.fromEntries(
  Object.entries(BACKEND_BY_STATUS).map(([status, backend]) => [backend, status]),
) as Record<string, ApplicationStatus>;

export function toBackendStatus(status: ApplicationStatus) {
  return BACKEND_BY_STATUS[status];
}

export function fromBackendStatus(status: string): ApplicationStatus {
  return STATUS_BY_BACKEND[status] ?? "Saved";
}

export function isClosedStatus(status: ApplicationStatus) {
  return CLOSED_STATUSES.includes(status);
}

export function isInterviewStage(status: ApplicationStatus) {
  return status === "Interview" || status === "Final interview";
}

