import { formatAge, nextStatuses } from "../api";

const LABELS = {
  open: "Open",
  in_progress: "In Progress",
  resolved: "Resolved",
  closed: "Closed",
};

export default function TicketCard({ ticket, onMove, movingId }) {
  const transitions = nextStatuses(ticket.status);

  return (
    <article className="card">
      <header className="cardHeader">
        <h4>{ticket.subject}</h4>
        <span className={`badge ${ticket.priority}`}>{ticket.priority}</span>
      </header>
      <p className="muted">Age: {formatAge(ticket.ageMinutes)}</p>
      {ticket.slaBreached && <p className="breached">SLA breached</p>}

      <div className="actions">
        {transitions.map((to) => (
          <button
            key={to}
            type="button"
            onClick={() => onMove(ticket._id, to)}
            disabled={movingId === ticket._id}
          >
            Move to {LABELS[to]}
          </button>
        ))}
      </div>
    </article>
  );
}
