import { Router } from "express";
import { authenticate } from "../middleware/authenticate.ts";
import { validate } from "../middleware/validate.ts";
import { create, getById, list, remove, update } from "./media.controller.ts";
import {
  createMediaSchema,
  listMediaQuerySchema,
  mediaIdParamsSchema,
  updateMediaSchema,
} from "./media.schema.ts";

export const mediaRouter = Router();

mediaRouter.use(authenticate);

mediaRouter.get(
  "/",
  validate({
    query: listMediaQuerySchema,
    readQuery: (req) => {
      // Express's default parser can discard type values after 1,000 query pairs.
      const start = req.originalUrl.indexOf("?");
      const query = start === -1 ? "" : req.originalUrl.slice(start);
      const types = new URLSearchParams(query).getAll("type");
      return { ...req.query, type: types.length > 1 ? types : types[0] };
    },
  }),
  list,
);
mediaRouter.post("/", validate({ body: createMediaSchema }), create);
mediaRouter.get("/:id", validate({ params: mediaIdParamsSchema }), getById);
mediaRouter.patch(
  "/:id",
  validate({ params: mediaIdParamsSchema, body: updateMediaSchema }),
  update,
);
mediaRouter.delete("/:id", validate({ params: mediaIdParamsSchema }), remove);
