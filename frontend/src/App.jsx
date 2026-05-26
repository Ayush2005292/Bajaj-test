import { useEffect, useMemo, useState } from "react";
import { api, statuses } from "./api";
import TicketCard from "./components/TicketCard";

const STATUS_LABELS = {
  open: "Open",
  in_progress: "In Progress",
  resolved: "Resolved",
  closed: "Closed",
};

const PRIORITIES = ["low", "medium", "high", "urgent"];

export default function App() {
  const [tickets, setTickets] = useState([]);
  const [stats, setStats] = useState(null);
  const [priorityFilter, setPriorityFilter] = useState("");
  const [breachedOnly, setBreachedOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [movingId, setMovingId] = useState("");
  const [formData, setFormData] = useState({
    subject: "",
    description: "",
    customerEmail: "",
    priority: "medium",
  });
  const [formErrors, setFormErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  async function loadData() {
    setLoading(true);
    setError("");
    try {
      const [ticketsData, statsData] = await Promise.all([
        api.listTickets({ priority: priorityFilter, breached: breachedOnly }),
        api.getStats(),
      ]);
      setTickets(ticketsData);
      setStats(statsData);
    } catch (err) {
      setError(err.message || "Failed to load tickets");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, [priorityFilter, breachedOnly]);

  const groupedTickets = useMemo(() => {
    const grouped = {
      open: [],
      in_progress: [],
      resolved: [],
      closed: [],
    };
    tickets.forEach((ticket) => {
      grouped[ticket.status].push(ticket);
    });
    return grouped;
  }, [tickets]);

  async function moveTicket(id, status) {
    setMovingId(id);
    setError("");
    try {
      await api.moveTicket(id, status);
      await loadData();
    } catch (err) {
      setError(err.message || "Failed to update ticket");
    } finally {
      setMovingId("");
    }
  }

  function validateForm() {
    const nextErrors = {};
    if (!formData.subject.trim()) nextErrors.subject = "Subject is required";
    if (!formData.description.trim()) nextErrors.description = "Description is required";
    if (!formData.customerEmail.trim()) nextErrors.customerEmail = "Customer email is required";
    const emailRegex = /^\S+@\S+\.\S+$/;
    if (formData.customerEmail && !emailRegex.test(formData.customerEmail)) {
      nextErrors.customerEmail = "Enter a valid email address";
    }
    if (!PRIORITIES.includes(formData.priority)) nextErrors.priority = "Select a valid priority";

    setFormErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  async function submitForm(e) {
    e.preventDefault();
    if (!validateForm()) return;
    setSubmitting(true);
    setError("");
    try {
      await api.createTicket(formData);
      setFormData({
        subject: "",
        description: "",
        customerEmail: "",
        priority: "medium",
      });
      setFormErrors({});
      await loadData();
    } catch (err) {
      setError(err.message || "Failed to create ticket");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="page">
      <h1>DeskFlow Ticket Triage Board</h1>

      {stats && (
        <section className="statsStrip">
          <p>Open: {stats.perStatus.open}</p>
          <p>In Progress: {stats.perStatus.in_progress}</p>
          <p>Resolved: {stats.perStatus.resolved}</p>
          <p>Closed: {stats.perStatus.closed}</p>
          <p>Currently Breached: {stats.currentlyBreachedOpen}</p>
        </section>
      )}

      <section className="filters">
        <label>
          Priority
          <select value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)}>
            <option value="">All priorities</option>
            {PRIORITIES.map((priority) => (
              <option key={priority} value={priority}>
                {priority}
              </option>
            ))}
          </select>
        </label>

        <label className="checkboxLabel">
          <input
            type="checkbox"
            checked={breachedOnly}
            onChange={(e) => setBreachedOnly(e.target.checked)}
          />
          Show only SLA-breached
        </label>
      </section>

      {error && <p className="globalError">{error}</p>}
      {loading ? (
        <p>Loading tickets...</p>
      ) : (
        <section className="board">
          {statuses.map((status) => (
            <div key={status} className="column">
              <h2>{STATUS_LABELS[status]}</h2>
              <div className="columnBody">
                {groupedTickets[status].length === 0 ? (
                  <p className="muted">No tickets</p>
                ) : (
                  groupedTickets[status].map((ticket) => (
                    <TicketCard key={ticket._id} ticket={ticket} onMove={moveTicket} movingId={movingId} />
                  ))
                )}
              </div>
            </div>
          ))}
        </section>
      )}

      <section className="formSection">
        <h3>Create Ticket</h3>
        <form onSubmit={submitForm} noValidate>
          <label>
            Subject
            <input
              value={formData.subject}
              onChange={(e) => setFormData((prev) => ({ ...prev, subject: e.target.value }))}
            />
            {formErrors.subject && <span className="fieldError">{formErrors.subject}</span>}
          </label>

          <label>
            Description
            <textarea
              rows={4}
              value={formData.description}
              onChange={(e) => setFormData((prev) => ({ ...prev, description: e.target.value }))}
            />
            {formErrors.description && <span className="fieldError">{formErrors.description}</span>}
          </label>

          <label>
            Customer Email
            <input
              value={formData.customerEmail}
              onChange={(e) => setFormData((prev) => ({ ...prev, customerEmail: e.target.value }))}
            />
            {formErrors.customerEmail && <span className="fieldError">{formErrors.customerEmail}</span>}
          </label>

          <label>
            Priority
            <select
              value={formData.priority}
              onChange={(e) => setFormData((prev) => ({ ...prev, priority: e.target.value }))}
            >
              {PRIORITIES.map((priority) => (
                <option key={priority} value={priority}>
                  {priority}
                </option>
              ))}
            </select>
            {formErrors.priority && <span className="fieldError">{formErrors.priority}</span>}
          </label>

          <button disabled={submitting} type="submit">
            {submitting ? "Creating..." : "Create Ticket"}
          </button>
        </form>
      </section>
    </div>
  );
}
