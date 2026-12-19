# Sort the media list by rating

## Goal

Let account owners browse their media list by rating in either direction.

## Behavior

Done when all of the following are true.

- `GET /media` accepts `sort=rating_asc` for ratings from 1 to 5 and `sort=rating_desc` for ratings from 5 to 1. If the client omits `sort`, the list shows the newest entries first.
- The list includes only the signed-in account's entries and honors any status filter. The requested order applies to all matching entries before pagination.
- In both directions, unrated entries stay in the list and follow all rated entries. This includes completed entries without a rating.

## Edge cases

- Entries with the same rating are ordered by creation time, newest first. The same rule applies within the group of unrated entries. When creation times match, the entry with the higher ID comes first.
- An unsupported or empty `sort` value or a repeated `sort` parameter returns `400` with a field-level error for `sort`.

## Out of scope

- Filtering by media type.
- Filtering the list to rated entries only.
- Changing the rating rules.

## Open questions

None.
