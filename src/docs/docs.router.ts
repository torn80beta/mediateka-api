import { fileURLToPath } from "node:url";
import { Router } from "express";

const page = fileURLToPath(
  new URL("../../docs/swagger-ui.html", import.meta.url),
);
const openApi = fileURLToPath(
  new URL("../../docs/openapi.yaml", import.meta.url),
);
const stylesheet = fileURLToPath(
  import.meta.resolve("swagger-ui-dist/swagger-ui.css"),
);
const bundle = fileURLToPath(
  import.meta.resolve("swagger-ui-dist/swagger-ui-bundle.js"),
);

export const docsRouter = Router();

docsRouter.get("/", (_req, res) => {
  res.sendFile(page);
});

docsRouter.get("/openapi.yaml", (_req, res) => {
  res.type("application/yaml").sendFile(openApi);
});

docsRouter.get("/assets/swagger-ui.css", (_req, res) => {
  res.sendFile(stylesheet);
});

docsRouter.get("/assets/swagger-ui-bundle.js", (_req, res) => {
  res.sendFile(bundle);
});
