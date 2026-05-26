export const SLA_TARGET_MINUTES = {
  urgent: 60,
  high: 240,
  medium: 1440,
  low: 4320,
};

const STATUS_ORDER = ["open", "in_progress", "resolved", "closed"];

export function validateStatusTransition(currentStatus, nextStatus) {
  if (currentStatus === nextStatus) {
    return { allowed: true };
  }

  const currentIndex = STATUS_ORDER.indexOf(currentStatus);
  const nextIndex = STATUS_ORDER.indexOf(nextStatus);

  if (currentIndex === -1 || nextIndex === -1) {
    return { allowed: false, message: "Unknown status value" };
  }

  if (nextIndex === currentIndex + 1) {
    return { allowed: true };
  }

  if (nextIndex === currentIndex - 1) {
    return { allowed: true };
  }

  return {
    allowed: false,
    message:
      "Invalid status transition. Allowed transitions are one step forward (open -> in_progress -> resolved -> closed) or one step backward.",
  };
}

export function computeDerivedFields(ticketDoc) {
  const ticket = ticketDoc.toObject ? ticketDoc.toObject() : { ...ticketDoc };
  const endDate = ticket.resolvedAt ? new Date(ticket.resolvedAt) : new Date();
  const createdAt = new Date(ticket.createdAt);
  const ageMinutes = Math.max(0, Math.floor((endDate - createdAt) / 60000));

  const targetMinutes = SLA_TARGET_MINUTES[ticket.priority];
  const resolvedDuration = ticket.resolvedAt
    ? Math.floor((new Date(ticket.resolvedAt) - createdAt) / 60000)
    : null;

  const slaBreached = ticket.resolvedAt
    ? resolvedDuration > targetMinutes
    : ageMinutes > targetMinutes;

  return {
    ...ticket,
    ageMinutes,
    slaBreached,
  };
}

export function isCurrentlyOpen(status) {
  return status === "open" || status === "in_progress";
}
