# API documentation

## Goal

Give API users a browser reference for the personal media library API and let them try requests against the running application.

## Behavior

Done when all of the following are true.

- The application serves Swagger UI at `/docs` on the same server as the API in every environment, including production. Anyone can open the page without signing in.
- Swagger UI describes what each of the nine API operations accepts and returns. The operations cover registration, sign-in, checking the signed-in account, sign-out, and creating, listing, viewing, editing, and deleting media entries.
- Each operation lists its applicable errors. All operations list `400` for malformed JSON, `413` for oversized JSON bodies, and `415` for unsupported encoding. Protected operations list `401`. The reference describes the generic `500` response once for the whole API.
- The media reference describes the title, type, status, optional rating, and completion date. It covers books, movies, series, and games, and explains that different editions or remakes can have separate entries.
- The list reference describes pagination, newest-first order, and filtering by status. The media reference explains that only the owner can list, view, edit, or delete their entries.
- Swagger UI displays the demo credentials on `/docs`. With a prepared demo account, a user can call `POST /auth/login` from the page with those credentials and then send an authenticated request in the same tab.
- Swagger UI tells users to open the production page over HTTPS for demo sign-in.
- `docs/openapi.yaml` contains the API reference in OpenAPI format. Anyone can download the YAML from the running application at `/docs/openapi.yaml` without signing in. The `Docs` section in `AGENTS.md` tells contributors to update this file whenever an endpoint changes.

## Edge cases

- JSON parsing errors can occur before authentication or route handling, even on operations that do not use a request body.
- A protected request without a valid session returns `401`. The next protected request after signing out via `POST /auth/logout` also returns `401`.
- If the demo account is missing, `/docs` still opens and sign-in with the demo credentials returns `401`. The page explains that the demo account must be prepared before use.
- A request for an entry that does not exist or belongs to another account returns `404`.
- The `GET /media` reference shows both an empty list and a request for a page beyond the last page of a non-empty list. Both examples show the returned items and pagination totals.
- A new entry defaults to `planned`. An entry can move freely between `planned`, `in_progress`, and `completed`. The server sets the completion date on entry into `completed`, including on creation. The date stays the same while the entry remains completed. Leaving `completed` clears both the date and the rating.
- Only completed entries can have a rating, which is an integer from 1 to 5. A `PATCH` that keeps an entry completed and omits `rating` preserves the current rating. A `PATCH` with `rating: null` returns `400`.

## Out of scope

- Changing the behavior of existing API operations, including adding a way to clear only the rating of a completed entry.
- Adding sorting by rating or filtering by media type.
- Tracking repeat reads, watches, or playthroughs.

## Open questions

None.
