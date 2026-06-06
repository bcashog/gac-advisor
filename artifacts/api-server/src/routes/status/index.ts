import { Router } from "express";
import { getComlinkStatus } from "../../comlink/manager";

const router = Router();

router.get("/status", (_req, res) => {
  const comlink = getComlinkStatus();
  res.json({
    server: "ready",
    comlink,
  });
});

export default router;
