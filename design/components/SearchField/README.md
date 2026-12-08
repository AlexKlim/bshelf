# SearchField

The "Have I read..." search above the bookcase, which answers in one line right under the field.

**What the consumer passes:** the query, the search result and the handlers for the "Want", "Read it" and "Listened to it" buttons for the "Not on the shelf" case.

**Behavior:** the field is the first thing on the bookcase screen, under the thumb. While the person types, matching spines get `is-match` on their shelves. Under the field is the `bs-answer` line with the answer per the table in README ("Listened · Mar 2024", "Similar: 2 books", "Not on the shelf"). From "Not on the shelf" to a written-in book takes no more than two taps: "Want" writes it in at once, "Read it" and "Listened to it" open `EntryForm` with the title filled in.

**Do:** `type="search"`, 17px font (`search-input`). The answer goes in `role="status"` so a screen reader reads it.

**Don't:** do not send the person to a separate results page. Do not show the answer as a card.
