# YearShelf

"Year shelf" on the stats screen: the total in one line and twelve stacks of spines by month, in place of charts and number tiles.

**What the consumer passes:** the year and switching to the neighboring years, the total ("2025: 18 books · 11 listened · 7 read"), the books by month with cloth and format, the number of books with no date, the top authors.

**Rules:** the stack height is the number of books, each book lies on its spine (`bs-stack__book` with a cloth from the same rule as on the shelf) with a format icon. A stack is not pressable, it is a `span role="img"` with the `aria-label` "March: 3 books". The shelf scroll area (`bs-year__scroll`) takes keyboard focus and shows a focus ring. Books with no date do not go into months, they are in a "No date" line under the shelf.

**States:** a year with no books - an empty shelf and "Nothing finished in 2026 yet". Loading - `spine-blank` stacks.

**Don't:** do not add pie charts, graphs or tiles with big numbers. The only chart on the screen is the genre star under the shelf.
