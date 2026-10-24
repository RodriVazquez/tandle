import { Router } from "express";
import { requireOnboarded } from "../auth/guards.js";
import { db } from "../db.js";
import { AppError } from "../lib/http.js";
import { createIceProvider } from "./ice.js";

export function createCallsRouter(deps = {}) {
  const router = Router();
  // Uno por router: la caché de credenciales TURN se comparte entre requests.
  const ice = createIceProvider({ fetchImpl: deps.fetchImpl });

  // Sólo para participantes de una sesión tándem abierta: la llamada vive dentro de la sesión.
  router.get("/calls/ice-servers", requireOnboarded, async (req, res) => {
    const me = req.user.id;
    const open = await db("tandem_sessions")
      .whereNull("ended_at")
      .where((pair) => pair.where("inviter_id", me).orWhere("invitee_id", me))
      .first("id");
    if (!open) {
      throw new AppError(403, "FORBIDDEN", "Necesitás una sesión abierta para hacer una llamada");
    }
    res.json({ data: { iceServers: await ice.getIceServers() } });
  });

  return router;
}
