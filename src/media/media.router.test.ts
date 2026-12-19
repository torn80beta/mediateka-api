import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { app } from "../app.ts";
import { prisma } from "../db/prisma.ts";

// An agent keeps the session cookie between requests, like a browser.
let agent = request.agent(app);

beforeEach(async () => {
  // Sessions and media items are deleted together with their user.
  await prisma.user.deleteMany();

  agent = request.agent(app);
  await agent
    .post("/auth/register")
    .send({ email: "user@example.com", password: "password123" });
});

describe("POST /media", () => {
  it("creates an item with the planned status by default", async () => {
    const res = await agent
      .post("/media")
      .send({ title: "Dune", type: "book" });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      title: "Dune",
      type: "book",
      status: "planned",
      rating: null,
      completedAt: null,
    });
  });

  it("sets the completion date when creating a completed item", async () => {
    await agent
      .post("/media")
      .send({ title: "Dune", type: "book", status: "completed", rating: 5 });

    const item = await prisma.mediaItem.findFirstOrThrow();
    expect(item.completedAt).toBeInstanceOf(Date);
  });

  it("rejects an item without a title", async () => {
    const res = await agent.post("/media").send({ type: "book" });

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("errors.title");
  });
});

describe("GET /media/:id", () => {
  it("returns an item by id", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.get(`/media/${item.id}`);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: item.id, title: "Dune" });
  });

  it("returns 404 for an item that does not exist", async () => {
    const res = await agent.get("/media/999999");

    expect(res.status).toBe(404);
  });
});

describe("PATCH /media/:id", () => {
  it("updates the title of an item", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent
      .patch(`/media/${item.id}`)
      .send({ title: "Dune Messiah" });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ title: "Dune Messiah", type: "book" });
  });

  it("rejects an empty update", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.patch(`/media/${item.id}`).send({});

    expect(res.status).toBe(400);
  });
});

describe("DELETE /media/:id", () => {
  it("deletes an item", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.delete(`/media/${item.id}`);

    expect(res.status).toBe(204);
    expect(await prisma.mediaItem.count()).toBe(0);
  });
});

describe("GET /media", () => {
  it("returns 401 without a session", async () => {
    const res = await request(app).get("/media");

    expect(res.status).toBe(401);
  });

  it("lists the newest items first by default", async () => {
    await agent.post("/media").send({ title: "First", type: "book" });
    await agent.post("/media").send({ title: "Second", type: "book" });
    await agent.post("/media").send({ title: "Third", type: "book" });

    const res = await agent.get("/media");

    expect(res.body).toMatchObject({
      items: [{ title: "Third" }, { title: "Second" }, { title: "First" }],
    });
  });

  it("filters items by status", async () => {
    await agent
      .post("/media")
      .send({ title: "Dune", type: "book", status: "completed" });
    await agent
      .post("/media")
      .send({ title: "Hades", type: "game", status: "planned" });

    const res = await agent.get("/media?status=completed");

    expect(res.body).toMatchObject({
      items: [{ title: "Dune" }],
      totalItems: 1,
    });
  });

  it("returns the requested page with the totals", async () => {
    await agent.post("/media").send({ title: "First", type: "book" });
    await agent.post("/media").send({ title: "Second", type: "book" });
    await agent.post("/media").send({ title: "Third", type: "book" });

    const res = await agent.get("/media?page=2&perPage=2");

    expect(res.body).toMatchObject({
      items: [{ title: "First" }],
      page: 2,
      perPage: 2,
      totalItems: 3,
      totalPages: 2,
    });
  });

  it("rejects an invalid page number", async () => {
    const res = await agent.get("/media?page=0");

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("errors.page");
  });

  it.each(["sort=unknown", "sort=", "sort=rating_asc&sort=rating_desc"])(
    "rejects an invalid sort query (%s)",
    async (query) => {
      const res = await agent.get(`/media?${query}`);

      expect(res.status).toBe(400);
      expect(res.body).toHaveProperty("errors.sort");
    },
  );

  it.each([
    "type=",
    "type=unknown",
    "type=book&type=movie",
    "type=book&type=book",
  ])("rejects an invalid type query (%s)", async (query) => {
    const res = await agent.get(`/media?${query}`);

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("errors.type", [expect.any(String)]);
  });

  it("rejects a repeated type after the first 1,000 query parameters", async () => {
    const res = await agent.get(
      `/media?type=book&${"x&".repeat(999)}type=book`,
    );

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("errors.type", [expect.any(String)]);
  });

  describe("type filter", () => {
    beforeEach(async () => {
      const entries = [
        { title: "Book A", type: "book", status: "completed", rating: 3 },
        { title: "Book B", type: "book", status: "completed", rating: 5 },
        { title: "Book C", type: "book", status: "completed", rating: 1 },
        { title: "Planned book", type: "book" },
        { title: "Movie", type: "movie", status: "completed" },
        { title: "Series", type: "series" },
        { title: "Game", type: "game" },
      ];
      for (const entry of entries) {
        await agent.post("/media").send(entry).expect(201);
      }

      const other = request.agent(app);
      await other
        .post("/auth/register")
        .send({ email: "other@example.com", password: "password123" })
        .expect(201);
      await other
        .post("/media")
        .send({
          title: "Other book",
          type: "book",
          status: "completed",
          rating: 2,
        })
        .expect(201);
    });

    it.each([
      ["book", ["Planned book", "Book C", "Book B", "Book A"]],
      ["movie", ["Movie"]],
      ["series", ["Series"]],
      ["game", ["Game"]],
    ])("lists only the owner's %s entries", async (type, titles) => {
      const res = await agent.get(`/media?type=${type}`).expect(200);

      expect(res.body).toMatchObject({
        items: titles.map((title) => ({ title, type })),
        totalItems: titles.length,
        totalPages: 1,
      });
    });

    it("filters by a type after the first 1,000 query parameters", async () => {
      const res = await agent
        .get(`/media?${"x&".repeat(1000)}type=movie`)
        .expect(200);

      expect(res.body).toMatchObject({
        items: [{ title: "Movie", type: "movie" }],
        totalItems: 1,
      });
    });

    it("lists all the owner's entries when type is omitted", async () => {
      const res = await agent.get("/media").expect(200);

      expect(res.body).toMatchObject({
        items: [
          "Game",
          "Series",
          "Movie",
          "Planned book",
          "Book C",
          "Book B",
          "Book A",
        ].map((title) => ({ title })),
        totalItems: 7,
        totalPages: 1,
      });
    });

    it("applies both filters and defaults to newest first", async () => {
      const res = await agent
        .get("/media?type=book&status=completed")
        .expect(200);

      expect(res.body).toMatchObject({
        items: ["Book C", "Book B", "Book A"].map((title) => ({
          title,
          type: "book",
          status: "completed",
        })),
        totalItems: 3,
        totalPages: 1,
      });
    });

    it.each([
      ["rating_asc", 1, ["Book C", "Book A"]],
      ["rating_asc", 2, ["Book B"]],
      ["rating_desc", 1, ["Book B", "Book A"]],
      ["rating_asc", 3, []],
    ])(
      "sorts matches with %s before selecting page %i",
      async (sort, page, titles) => {
        const res = await agent
          .get(
            `/media?type=book&status=completed&sort=${sort}&page=${page}&perPage=2`,
          )
          .expect(200);

        expect(res.body).toMatchObject({
          items: titles.map((title) => ({ title })),
          page,
          perPage: 2,
          totalItems: 3,
          totalPages: 2,
        });
      },
    );

    it("returns zero totals when no entries match both filters", async () => {
      const res = await agent
        .get("/media?type=book&status=in_progress")
        .expect(200);

      expect(res.body).toEqual({
        items: [],
        page: 1,
        perPage: 20,
        totalItems: 0,
        totalPages: 0,
      });
    });
  });

  describe("rating order", () => {
    beforeEach(async () => {
      const owner = await prisma.user.findUniqueOrThrow({
        where: { email: "user@example.com" },
      });
      const older = new Date("2026-01-01T00:00:00Z");
      const newer = new Date("2026-01-02T00:00:00Z");
      // Give older entries higher IDs so both parts of the order are tested.
      await prisma.mediaItem.create({
        data: {
          userId: owner.id,
          title: "Planned unrated",
          type: "book",
          createdAt: newer,
        },
      });
      const entries = [
        { title: "Five", rating: 5, createdAt: older },
        { title: "One new", rating: 1, createdAt: newer },
        { title: "One same time", rating: 1, createdAt: newer },
        { title: "One old", rating: 1, createdAt: older },
        { title: "Completed unrated", rating: null, createdAt: older },
      ];
      for (const entry of entries) {
        await prisma.mediaItem.create({
          data: {
            ...entry,
            userId: owner.id,
            type: "book",
            status: "completed",
            completedAt: entry.createdAt,
          },
        });
      }
    });

    it.each([
      {
        sort: "rating_asc",
        titles: ["One same time", "One new", "One old", "Five"],
      },
      {
        sort: "rating_desc",
        titles: ["Five", "One same time", "One new", "One old"],
      },
    ])(
      "orders entries with $sort and puts unrated entries last",
      async ({ sort, titles }) => {
        const res = await agent.get(`/media?sort=${sort}`);

        expect(res.status).toBe(200);
        expect(res.body).toMatchObject({
          items: [...titles, "Planned unrated", "Completed unrated"].map(
            (title) => ({ title }),
          ),
          totalItems: 6,
        });
      },
    );

    it("sorts matching entries before paging and excludes another account", async () => {
      const other = request.agent(app);
      await other
        .post("/auth/register")
        .send({ email: "other@example.com", password: "password123" })
        .expect(201);
      await other
        .post("/media")
        .send({
          title: "Other account",
          type: "book",
          status: "completed",
          rating: 2,
        })
        .expect(201);

      const res = await agent.get(
        "/media?status=completed&sort=rating_asc&perPage=2&page=2",
      );

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({
        items: [{ title: "One old" }, { title: "Five" }],
        page: 2,
        perPage: 2,
        totalItems: 5,
        totalPages: 3,
      });
    });
  });
});

describe("another user's items", () => {
  beforeEach(async () => {
    const otherAgent = request.agent(app);
    await otherAgent
      .post("/auth/register")
      .send({ email: "other@example.com", password: "password123" });
    await otherAgent.post("/media").send({ title: "Hades", type: "game" });
  });

  it("returns 404 when reading another user's item", async () => {
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.get(`/media/${item.id}`);

    expect(res.status).toBe(404);
  });

  it("returns 404 and changes nothing when updating another user's item", async () => {
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.patch(`/media/${item.id}`).send({ title: "Mine" });

    expect(res.status).toBe(404);
    expect(await prisma.mediaItem.findFirstOrThrow()).toEqual(item);
  });

  it("returns 404 and keeps the item when deleting another user's item", async () => {
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.delete(`/media/${item.id}`);

    expect(res.status).toBe(404);
    expect(await prisma.mediaItem.count()).toBe(1);
  });

  it("lists only the user's own items", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });

    const res = await agent.get("/media");

    expect(res.body).toMatchObject({
      items: [{ title: "Dune" }],
      totalItems: 1,
    });
  });
});
