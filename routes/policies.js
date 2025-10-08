import express from "express";
import {
  getPolicyByType,
  saveOrUpdatePolicy,
} from "../controllers/policyController.js";

const router = express.Router();

router.get("/:type", getPolicyByType);
router.post("/:type", saveOrUpdatePolicy);

export default router;
