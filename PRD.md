# Personal Media Library API

## Product

The API is for people who keep a private list of books, movies, series, and games. Each account belongs to one person. People use an HTTP client to manage their own list.

## Features

- Register, sign in, check the signed-in account, and sign out.
- Add, view, edit, and delete media entries. Each entry has a title, a type, a status, and optional rating and completion date fields.
- Browse a paginated list, newest entries first, and filter it by status.

## Business rules

- Only the owner can list, view, edit, or delete their entries. Requests for another person's entry return `404`.
- Supported media types are books, movies, series, and games. Different editions or remakes can have separate entries. Repeat reads, watches, and playthroughs are outside the tracking scope.
- Entries start as planned unless another status is supplied. An entry can move freely between `planned`, `in_progress`, and `completed`.
- A completed entry can have an optional integer rating from 1 to 5. Only completed entries can have a rating.
- The server sets the completion date whenever an entry enters `completed`, including entries created in that status. The date stays the same while the entry remains completed. Leaving that status clears the date and rating.

## Open questions

None from the product interview.

## Code references

- Owner-only access and `404` for missing or foreign entries. [media.service.ts](src/media/media.service.ts#L42) · [media.router.test.ts](src/media/media.router.test.ts#L164)
- Supported types, statuses, and the default status. [schema.prisma](prisma/schema.prisma#L11) · [media.schema.ts](src/media/media.schema.ts#L11)
- Entries have their own IDs, and the schema allows matching titles and types in one list. [schema.prisma](prisma/schema.prisma#L42)
- Status transitions, optional integer ratings from 1 to 5, and completion date handling. [media.schema.ts](src/media/media.schema.ts#L9) · [completion-rule.ts](src/media/completion-rule.ts#L15)
