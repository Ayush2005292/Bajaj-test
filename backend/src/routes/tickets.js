import express from "express";
import Ticket, { PRIORITIES, STATUSES } from "../models/Ticket.js";
import {
  computeDerivedFields,
  isCurrentlyOpen,
  SLA_TARGET_MINUTES,
  validateStatusTransition,
} from "../utils/ticketRules.js";

const router = express.Router();

function badRequest(res, message) {
  return res.status(400).json({ error: message });
}

router.post("/", async (req, res, next) => {
  try {
    const { subject, description, customerEmail, priority } = req.body;

    if (!subject || !description || !customerEmail || !priority) {
      return badRequest(res, "subject, description, customerEmail, and priority are required");
    }

    const ticket = await Ticket.create({
      subject,
      description,
      customerEmail,
      priority,
    });

    return res.status(201).json(computeDerivedFields(ticket));
  } catch (error) {
    return next(error);
  }
});

router.get("/", async (req, res, next) => {
  try {
    const { status, priority, breached } = req.query;
    const query = {};

    if (status) {
      if (!STATUSES.includes(status)) {
        return badRequest(res, "Unknown status filter");
      }
      query.status = status;
    }

    if (priority) {
      if (!PRIORITIES.includes(priority)) {
        return badRequest(res, "Unknown priority filter");
      }
      query.priority = priority;
    }

    const tickets = await Ticket.find(query).sort({ createdAt: -1 });
    let response = tickets.map(computeDerivedFields);

    if (breached === "true") {
      response = response.filter((t) => t.slaBreached === true);
    }

    return res.json(response);
  } catch (error) {
    return next(error);
  }
});

router.get("/stats", async (_req, res, next) => {
  try {
    const tickets = await Ticket.find({});

    const perStatus = {
      open: 0,
      in_progress: 0,
      resolved: 0,
      closed: 0,
    };

    const perPriority = {
      low: 0,
      medium: 0,
      high: 0,
      urgent: 0,
    };

    let currentlyBreachedOpen = 0;

    tickets.forEach((ticket) => {
      perStatus[ticket.status] += 1;
      perPriority[ticket.priority] += 1;

      const withDerived = computeDerivedFields(ticket);
      if (withDerived.slaBreached && isCurrentlyOpen(ticket.status)) {
        currentlyBreachedOpen += 1;
      }
    });

    return res.json({
      perStatus,
      perPriority,
      currentlyBreachedOpen,
      slaTargetsMinutes: SLA_TARGET_MINUTES,
      total: tickets.length,
    });
  } catch (error) {
    return next(error);
  }
});

router.patch("/:id", async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!status) {
      return badRequest(res, "status is required");
    }

    if (!STATUSES.includes(status)) {
      return badRequest(res, "Unknown status value");
    }

    const ticket = await Ticket.findById(id);
    if (!ticket) {
      return res.status(404).json({ error: "Ticket not found" });
    }

    const result = validateStatusTransition(ticket.status, status);
    if (!result.allowed) {
      return badRequest(res, result.message);
    }

    const previousStatus = ticket.status;
    ticket.status = status;

    if (status === "resolved" && previousStatus !== "resolved") {
      ticket.resolvedAt = new Date();
    } else if (previousStatus === "resolved" && status !== "resolved") {
      ticket.resolvedAt = null;
    }

    await ticket.save();

    return res.json(computeDerivedFields(ticket));
  } catch (error) {
    return next(error);
  }
});

router.delete("/:id", async (req, res, next) => {
  try {
    const { id } = req.params;
    const deleted = await Ticket.findByIdAndDelete(id);

    if (!deleted) {
      return res.status(404).json({ error: "Ticket not found" });
    }

    return res.status(204).send();
  } catch (error) {
    return next(error);
  }
});

export default router;
