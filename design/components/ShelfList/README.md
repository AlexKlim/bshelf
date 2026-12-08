# ShelfList

The "List" view: the same shelves and books, as rows. It is the accessible alternative to the bookcase for people who find spines hard to use.

**Structure:** the "Bookcase / List" switch from `bs-choices` above the bookcase, the choice is remembered. Each shelf is a `section.bs-list` with a sticky heading `h2.bs-list__head` ("2025 · 18") and a list of `bs-row` buttons. A row has a small spine `bs-row__spine` in the book's cloth, the title, the author and `StatusMark`.

**What the consumer passes:** the same data as for the bookcase: shelves in order, books with cloth, status, format and date.

**Do:** a tap on a row opens the same `BookSpread`. Inside a shelf the status can be shortened to the month ("Listened · Mar"), the year is already in the heading. Up and down arrows move focus through the rows.

**Don't:** do not change the shelf order relative to the bookcase. Do not turn rows into cards.
