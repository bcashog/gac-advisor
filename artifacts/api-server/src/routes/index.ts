import { Router, type IRouter } from "express";
import healthRouter from "./health";
import gacRouter from "./gac";
import statusRouter from "./status";

const router: IRouter = Router();

router.use(healthRouter);
router.use(statusRouter);
router.use(gacRouter);

export default router;
