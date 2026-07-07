import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, treatmentsTable } from "@workspace/db";
import {
  ListTreatmentsResponse,
  CreateTreatmentBody,
  CreateTreatmentResponse,
  UpdateTreatmentParams,
  UpdateTreatmentBody,
  UpdateTreatmentResponse,
  DeleteTreatmentParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/treatments", async (_req, res): Promise<void> => {
  const treatments = await db.select().from(treatmentsTable).orderBy(treatmentsTable.name);
  res.json(
    ListTreatmentsResponse.parse(
      treatments.map((t) => ({
        ...t,
        cost: Number(t.cost),
      }))
    )
  );
});

router.post("/treatments", async (req, res): Promise<void> => {
  const parsed = CreateTreatmentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [treatment] = await db
    .insert(treatmentsTable)
    .values({ ...parsed.data, cost: String(parsed.data.cost) })
    .returning();

  res.status(201).json(CreateTreatmentResponse.parse({ ...treatment, cost: Number(treatment.cost) }));
});

router.patch("/treatments/:id", async (req, res): Promise<void> => {
  const params = UpdateTreatmentParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateTreatmentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const updateData: Record<string, unknown> = { ...parsed.data };
  if (parsed.data.cost !== undefined) {
    updateData.cost = String(parsed.data.cost);
  }

  const [treatment] = await db
    .update(treatmentsTable)
    .set(updateData)
    .where(eq(treatmentsTable.id, params.data.id))
    .returning();

  if (!treatment) {
    res.status(404).json({ error: "Treatment not found" });
    return;
  }

  res.json(UpdateTreatmentResponse.parse({ ...treatment, cost: Number(treatment.cost) }));
});

router.delete("/treatments/:id", async (req, res): Promise<void> => {
  const params = DeleteTreatmentParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [deleted] = await db
    .delete(treatmentsTable)
    .where(eq(treatmentsTable.id, params.data.id))
    .returning();

  if (!deleted) {
    res.status(404).json({ error: "Treatment not found" });
    return;
  }

  res.sendStatus(204);
});

export default router;
