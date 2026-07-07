import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, paymentsTable, patientsTable } from "@workspace/db";
import {
  ListPaymentsResponse,
  CreatePaymentBody,
  CreatePaymentResponse,
  GetPaymentParams,
  GetPaymentResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

const paymentWithNames = {
  id: paymentsTable.id,
  patientId: paymentsTable.patientId,
  patientName: patientsTable.fullName,
  appointmentId: paymentsTable.appointmentId,
  amount: paymentsTable.amount,
  method: paymentsTable.method,
  notes: paymentsTable.notes,
  paidAt: paymentsTable.paidAt,
};

function serializePayment(r: {
  id: number;
  patientId: number;
  patientName: string | null;
  appointmentId: number | null;
  amount: string;
  method: string;
  notes: string | null;
  paidAt: Date;
}) {
  return {
    ...r,
    amount: Number(r.amount),
    paidAt: r.paidAt.toISOString(),
  };
}

router.get("/payments", async (_req, res): Promise<void> => {
  const rows = await db
    .select(paymentWithNames)
    .from(paymentsTable)
    .leftJoin(patientsTable, eq(paymentsTable.patientId, patientsTable.id))
    .orderBy(paymentsTable.paidAt);

  res.json(ListPaymentsResponse.parse(rows.map(serializePayment)));
});

router.post("/payments", async (req, res): Promise<void> => {
  const parsed = CreatePaymentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [payment] = await db
    .insert(paymentsTable)
    .values({ ...parsed.data, amount: String(parsed.data.amount) })
    .returning();

  const [row] = await db
    .select(paymentWithNames)
    .from(paymentsTable)
    .leftJoin(patientsTable, eq(paymentsTable.patientId, patientsTable.id))
    .where(eq(paymentsTable.id, payment.id));

  res.status(201).json(CreatePaymentResponse.parse(serializePayment(row)));
});

router.get("/payments/:id", async (req, res): Promise<void> => {
  const params = GetPaymentParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [row] = await db
    .select(paymentWithNames)
    .from(paymentsTable)
    .leftJoin(patientsTable, eq(paymentsTable.patientId, patientsTable.id))
    .where(eq(paymentsTable.id, params.data.id));

  if (!row) {
    res.status(404).json({ error: "Payment not found" });
    return;
  }

  res.json(GetPaymentResponse.parse(serializePayment(row)));
});

export default router;
