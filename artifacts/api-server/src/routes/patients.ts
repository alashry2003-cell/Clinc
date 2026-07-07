import { Router, type IRouter } from "express";
import { eq, ilike, or } from "drizzle-orm";
import { db, patientsTable } from "@workspace/db";
import {
  ListPatientsQueryParams,
  ListPatientsResponse,
  CreatePatientBody,
  CreatePatientResponse,
  GetPatientParams,
  GetPatientResponse,
  UpdatePatientParams,
  UpdatePatientBody,
  UpdatePatientResponse,
  DeletePatientParams,
  GetPatientAppointmentsParams,
  GetPatientAppointmentsResponse,
} from "@workspace/api-zod";
import { appointmentsTable, treatmentsTable } from "@workspace/db";

const router: IRouter = Router();

router.get("/patients", async (req, res): Promise<void> => {
  const query = ListPatientsQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }

  let patients;
  if (query.data.search) {
    const term = `%${query.data.search}%`;
    patients = await db
      .select()
      .from(patientsTable)
      .where(or(ilike(patientsTable.fullName, term), ilike(patientsTable.phone, term)))
      .orderBy(patientsTable.createdAt);
  } else {
    patients = await db
      .select()
      .from(patientsTable)
      .orderBy(patientsTable.createdAt);
  }

  res.json(
    ListPatientsResponse.parse(
      patients.map((p) => ({ ...p, createdAt: p.createdAt.toISOString() }))
    )
  );
});

router.post("/patients", async (req, res): Promise<void> => {
  const parsed = CreatePatientBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [patient] = await db.insert(patientsTable).values(parsed.data).returning();
  res.status(201).json(CreatePatientResponse.parse({ ...patient, createdAt: patient.createdAt.toISOString() }));
});

router.get("/patients/:id", async (req, res): Promise<void> => {
  const params = GetPatientParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [patient] = await db
    .select()
    .from(patientsTable)
    .where(eq(patientsTable.id, params.data.id));

  if (!patient) {
    res.status(404).json({ error: "Patient not found" });
    return;
  }

  res.json(GetPatientResponse.parse({ ...patient, createdAt: patient.createdAt.toISOString() }));
});

router.patch("/patients/:id", async (req, res): Promise<void> => {
  const params = UpdatePatientParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdatePatientBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [patient] = await db
    .update(patientsTable)
    .set(parsed.data)
    .where(eq(patientsTable.id, params.data.id))
    .returning();

  if (!patient) {
    res.status(404).json({ error: "Patient not found" });
    return;
  }

  res.json(UpdatePatientResponse.parse({ ...patient, createdAt: patient.createdAt.toISOString() }));
});

router.delete("/patients/:id", async (req, res): Promise<void> => {
  const params = DeletePatientParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [deleted] = await db
    .delete(patientsTable)
    .where(eq(patientsTable.id, params.data.id))
    .returning();

  if (!deleted) {
    res.status(404).json({ error: "Patient not found" });
    return;
  }

  res.sendStatus(204);
});

router.get("/patients/:id/appointments", async (req, res): Promise<void> => {
  const params = GetPatientAppointmentsParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const rows = await db
    .select({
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
    })
    .from(appointmentsTable)
    .leftJoin(patientsTable, eq(appointmentsTable.patientId, patientsTable.id))
    .leftJoin(treatmentsTable, eq(appointmentsTable.treatmentId, treatmentsTable.id))
    .where(eq(appointmentsTable.patientId, params.data.id))
    .orderBy(appointmentsTable.appointmentDate);

  res.json(
    GetPatientAppointmentsResponse.parse(
      rows.map((r) => ({
        ...r,
        appointmentDate: r.appointmentDate.toISOString(),
        createdAt: r.createdAt.toISOString(),
        cost: r.cost ? Number(r.cost) : null,
      }))
    )
  );
});

export default router;
