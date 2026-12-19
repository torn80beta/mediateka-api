import request from "supertest";
import { expect, it } from "vitest";
import { app } from "../app.ts";

it("documents the JSON parser errors returned by sign-out", async () => {
  const client = request(app);
  const reference = await client.get("/docs/openapi.yaml");
  expect(reference.status).toBe(200);
  const logout = reference.text
    .split(/^ {2}\/auth\/logout:\r?$/m)[1]
    ?.split(/^ {2}\/.+:\r?$/m)[0];

  const rejected = await Promise.all([
    client.post("/auth/logout").type("json").send("{"),
    client
      .post("/auth/logout")
      .type("json")
      .send({ data: "a".repeat(105_000) }),
    client
      .post("/auth/logout")
      .set("Content-Type", "application/json; charset=iso-8859-1")
      .send("{}"),
  ]);

  expect(rejected.map((response) => response.status)).toEqual([400, 413, 415]);
  expect(logout).toContain('"400":');
  expect(logout).toContain('"413":');
  expect(logout).toContain('"415":');
});
