import { Router, type IRouter } from "express";
import healthRouter from "./health";
import patientsRouter from "./patients";
import treatmentsRouter from "./treatments";
import appointmentsRouter from "./appointments";
import paymentsRouter from "./payments";
import dashboardRouter from "./dashboard";

const router: IRouter = Router();

router.use(healthRouter);
router.use(patientsRouter);
router.use(treatmentsRouter);
router.use(appointmentsRouter);
router.use(paymentsRouter);
router.use(dashboardRouter);

export default router;
