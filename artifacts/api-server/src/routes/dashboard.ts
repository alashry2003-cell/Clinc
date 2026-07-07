import { Router, type IRouter } from "express";
import { eq, gte, lt, sql, and, count } from "drizzle-orm";
import { db, patientsTable, appointmentsTable, paymentsTable, treatmentsTable } from "@workspace/db";
import {
  GetDashboardStatsResponse,
  GetTodayAppointmentsResponse,
  GetRecentPatientsResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/dashboard/stats", async (_req, res): Promise<void> => {
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const todayEnd = new Date(todayStart.getTime() + 24 * 60 * 60 * 1000);
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const nextMonthStart = new Date(now.getFullYear(), now.getMonth() + 1, 1);

  const [totalPatientsResult] = await db
    .select({ count: count() })
    .from(patientsTable);

  const [todayAppointmentsResult] = await db
    .select({ count: count() })
    .from(appointmentsTable)
    .where(
      and(
        gte(appointmentsTable.appointmentDate, todayStart),
        lt(appointmentsTable.appointmentDate, todayEnd)
      )
    );

  const [monthlyRevenueResult] = await db
    .select({ total: sql<string>`COALESCE(SUM(amount), 0)` })
    .from(paymentsTable)
    .where(
      and(
        gte(paymentsTable.paidAt, monthStart),
        lt(paymentsTable.paidAt, nextMonthStart)
      )
    );

  const [completedThisMonthResult] = await db
    .select({ count: count() })
    .from(appointmentsTable)
    .where(
      and(
        eq(appointmentsTable.status, "completed"),
        gte(appointmentsTable.appointmentDate, monthStart),
        lt(appointmentsTable.appointmentDate, nextMonthStart)
      )
    );

  const [pendingResult] = await db
    .select({ count: count() })
    .from(appointmentsTable)
    .where(eq(appointmentsTable.status, "scheduled"));

  const [cancelledResult] = await db
    .select({ count: count() })
    .from(appointmentsTable)
    .where(
      and(
        eq(appointmentsTable.status, "cancelled"),
        gte(appointmentsTable.appointmentDate, monthStart),
        lt(appointmentsTable.appointmentDate, nextMonthStart)
      )
    );

  res.json(
    GetDashboardStatsResponse.parse({
      totalPatients: totalPatientsResult.count,
      todayAppointments: todayAppointmentsResult.count,
      monthlyRevenue: Number(monthlyRevenueResult.total),
      completedThisMonth: completedThisMonthResult.count,
      pendingAppointments: pendingResult.count,
      cancelledThisMonth: cancelledResult.count,
    })
  );
});

router.get("/dashboard/today", async (_req, res): Promise<void> => {
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const todayEnd = new Date(todayStart.getTime() + 24 * 60 * 60 * 1000);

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
    .where(
      and(
        gte(appointmentsTable.appointmentDate, todayStart),
        lt(appointmentsTable.appointmentDate, todayEnd)
      )
    )
    .orderBy(appointmentsTable.appointmentDate);

  res.json(
    GetTodayAppointmentsResponse.parse(
      rows.map((r) => ({
        ...r,
        appointmentDate: r.appointmentDate.toISOString(),
        createdAt: r.createdAt.toISOString(),
        cost: r.cost ? Number(r.cost) : null,
      }))
    )
  );
});

router.get("/dashboard/recent-patients", async (_req, res): Promise<void> => {
  const patients = await db
    .select()
    .from(patientsTable)
    .orderBy(patientsTable.createdAt)
    .limit(10);

  res.json(
    GetRecentPatientsResponse.parse(
      patients.map((p) => ({ ...p, createdAt: p.createdAt.toISOString() }))
    )
  );
});

export default router;
