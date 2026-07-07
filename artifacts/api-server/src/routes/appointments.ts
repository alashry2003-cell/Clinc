import { Router, type IRouter } from "express";
import { eq, and, gte, lt, sql } from "drizzle-orm";
import { db, appointmentsTable, patientsTable, treatmentsTable } from "@workspace/db";
import {
  ListAppointmentsQueryParams,
  ListAppointmentsResponse,
  CreateAppointmentBody,
  CreateAppointmentResponse,
  GetAppointmentParams,
  GetAppointmentResponse,
  UpdateAppointmentParams,
  UpdateAppointmentBody,
  UpdateAppointmentResponse,
  DeleteAppointmentParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

const appointmentWithNames = {
  id: appointmentsTable.id,
  patientId: appointmentsTable.patientId,
  patientName: patientsTable.fullName,
  treatmentId: appointmentsTable.treatmentId,
  treatmentName: treatmentsTable.name,
  appointmentDate: appointmentsTable.appointmentDate,
  status: appointmentsTable.status,
  notes: appointmentsTable.notes,
  cost: appointmentsTable.cost,
  createdAt: appointmentsTable.createdAt,
};

function serializeAppointment(r: {
  id: number;
  patientId: number;
  patientName: string | null;
  treatmentId: number | null;
  treatmentName: string | null;
  appointmentDate: Date;
  status: string;
  notes: string | null;
  cost: string | null;
  createdAt: Date;
}) {
  return {
    ...r,
    appointmentDate: r.appointmentDate.toISOString(),
    createdAt: r.createdAt.toISOString(),
    cost: r.cost ? Number(r.cost) : null,
  };
}

router.get("/appointments", async (req, res): Promise<void> => {
  const query = ListAppointmentsQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }

  let conditions = [];
  if (query.data.date) {
    const dayStart = new Date(`${query.data.date}T00:00:00.000Z`);
    const dayEnd = new Date(`${query.data.date}T23:59:59.999Z`);
    conditions.push(gte(appointmentsTable.appointmentDate, dayStart));
    conditions.push(lt(appointmentsTable.appointmentDate, dayEnd));
  }
  if (query.data.status) {
    conditions.push(eq(appointmentsTable.status, query.data.status));
  }

  const rows = await db
    .select(appointmentWithNames)
    .from(appointmentsTable)
    .leftJoin(patientsTable, eq(appointmentsTable.patientId, patientsTable.id))
    .leftJoin(treatmentsTable, eq(appointmentsTable.treatmentId, treatmentsTable.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(appointmentsTable.appointmentDate);

  res.json(ListAppointmentsResponse.parse(rows.map(serializeAppointment)));
});

router.post("/appointments", async (req, res): Promise<void> => {
  const parsed = CreateAppointmentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const insertData = {
    patientId: parsed.data.patientId,
    treatmentId: parsed.data.treatmentId,
    appointmentDate: new Date(parsed.data.appointmentDate),
    status: parsed.data.status ?? "scheduled",
    notes: parsed.data.notes,
    cost: parsed.data.cost !== undefined ? String(parsed.data.cost) : undefined,
  };

  const [appointment] = await db.insert(appointmentsTable).values(insertData).returning();

  const [row] = await db
    .select(appointmentWithNames)
    .from(appointmentsTable)
    .leftJoin(patientsTable, eq(appointmentsTable.patientId, patientsTable.id))
    .leftJoin(treatmentsTable, eq(appointmentsTable.treatmentId, treatmentsTable.id))
    .where(eq(appointmentsTable.id, appointment.id));

  res.status(201).json(CreateAppointmentResponse.parse(serializeAppointment(row)));
});

router.get("/appointments/:id", async (req, res): Promise<void> => {
  const params = GetAppointmentParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [row] = await db
    .select(appointmentWithNames)
    .from(appointmentsTable)
    .leftJoin(patientsTable, eq(appointmentsTable.patientId, patientsTable.id))
    .leftJoin(treatmentsTable, eq(appointmentsTable.treatmentId, treatmentsTable.id))
    .where(eq(appointmentsTable.id, params.data.id));

  if (!row) {
    res.status(404).json({ error: "Appointment not found" });
    return;
  }

  res.json(GetAppointmentResponse.parse(serializeAppointment(row)));
});

router.patch("/appointments/:id", async (req, res): Promise<void> => {
  const params = UpdateAppointmentParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateAppointmentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const updateData: Record<string, unknown> = { ...parsed.data };
  if (parsed.data.appointmentDate) {
    updateData.appointmentDate = new Date(parsed.data.appointmentDate);
  }
  if (parsed.data.cost !== undefined) {
    updateData.cost = String(parsed.data.cost);
  }

  const [updated] = await db
    .update(appointmentsTable)
    .set(updateData)
    .where(eq(appointmentsTable.id, params.data.id))
    .returning();

  if (!updated) {
    res.status(404).json({ error: "Appointment not found" });
    return;
  }

  const [row] = await db
    .select(appointmentWithNames)
    .from(appointmentsTable)
    .leftJoin(patientsTable, eq(appointmentsTable.patientId, patientsTable.id))
    .leftJoin(treatmentsTable, eq(appointmentsTable.treatmentId, treatmentsTable.id))
    .where(eq(appointmentsTable.id, updated.id));

  res.json(UpdateAppointmentResponse.parse(serializeAppointment(row)));
});

/**
 * POST /appointments/:id/arrive
 * Atomic "patient arrived" transition:
 *   - If the exam room is currently empty (no in_examination today) → sets status to in_examination
 *   - Otherwise → sets status to waiting
 * Returns { status, autoAdvanced }
 */
router.post("/appointments/:id/arrive", async (req, res): Promise<void> => {
  const params = GetAppointmentParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const appointmentId = params.data.id;

  // Fetch the appointment first to verify it exists and is schedulable
  const [existing] = await db
    .select({ id: appointmentsTable.id, status: appointmentsTable.status, appointmentDate: appointmentsTable.appointmentDate })
    .from(appointmentsTable)
    .where(eq(appointmentsTable.id, appointmentId));

  if (!existing) {
    res.status(404).json({ error: "Appointment not found" });
    return;
  }

  // Check if any appointment is currently in_examination today
  const apptDay = existing.appointmentDate;
  const dayStart = new Date(apptDay);
  dayStart.setUTCHours(0, 0, 0, 0);
  const dayEnd = new Date(apptDay);
  dayEnd.setUTCHours(23, 59, 59, 999);

  const [inExam] = await db
    .select({ id: appointmentsTable.id })
    .from(appointmentsTable)
    .where(
      and(
        eq(appointmentsTable.status, "in_examination"),
        gte(appointmentsTable.appointmentDate, dayStart),
        lt(appointmentsTable.appointmentDate, dayEnd)
      )
    )
    .limit(1);

  const targetStatus = inExam ? "waiting" : "in_examination";

  const [updated] = await db
    .update(appointmentsTable)
    .set({ status: targetStatus })
    .where(eq(appointmentsTable.id, appointmentId))
    .returning();

  if (!updated) {
    res.status(404).json({ error: "Appointment not found" });
    return;
  }

  const [row] = await db
    .select(appointmentWithNames)
    .from(appointmentsTable)
    .leftJoin(patientsTable, eq(appointmentsTable.patientId, patientsTable.id))
    .leftJoin(treatmentsTable, eq(appointmentsTable.treatmentId, treatmentsTable.id))
    .where(eq(appointmentsTable.id, updated.id));

  res.json({
    appointment: serializeAppointment(row),
    autoAdvanced: targetStatus === "in_examination",
  });
});

router.delete("/appointments/:id", async (req, res): Promise<void> => {
  const params = DeleteAppointmentParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [deleted] = await db
    .delete(appointmentsTable)
    .where(eq(appointmentsTable.id, params.data.id))
    .returning();

  if (!deleted) {
    res.status(404).json({ error: "Appointment not found" });
    return;
  }

  res.sendStatus(204);
});

export default router;
