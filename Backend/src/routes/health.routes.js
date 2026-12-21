import { Router } from "express";

const router = Router();

router.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "To-Do List API is running",
    data: {
      status: "healthy",
      timestamp: new Date().toISOString(),
      uptime: Math.floor(process.uptime())
    }
  });
});

export default router;
