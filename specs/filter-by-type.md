# Filter the media list by type

## Goal

Let account owners browse entries of a selected media type in their private list.

## Behavior

Done when all of the following are true.

- `GET /media` accepts one optional `type` value from `book`, `movie`, `series`, and `game`. For example, `?type=book` returns only books. Omitting `type` keeps the current list behavior.
- The list includes only entries owned by the signed-in account. When both `type` and `status` are present, each returned entry matches both filters.
- The requested sort order applies to the matching entries before pagination. The default order is newest first.
- `totalItems` counts all matching entries across pages. `totalPages` is the number of pages for those entries at the requested page size.

## Edge cases

- An empty or unsupported `type` value returns `400` with a field error in `errors.type`. Validate all `type` occurrences in the full query string. A repeated `type` parameter returns the same error, including when the values are identical.
- If no entries match the filters, `GET /media` returns `200` with an empty `items` array and `0` for both `totalItems` and `totalPages`.
- If entries match the filters and the requested page is beyond the last matching page, `GET /media` returns `200` with an empty `items` array. The response includes the requested page number and the totals for all matching entries.

## Out of scope

- Selecting multiple media types in one request.
- Adding media types, other filters, or sort options.
- Changing other API operations.

## Open questions

None.
