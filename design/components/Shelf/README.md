# Shelf

A bookcase shelf: the back wall, a row of spines, a shelf plank with a brass plaque, plus a caption above the shelf for the pulled-out book.

**What the consumer passes:** the shelf name and book count for the plaque ("Now · 3", "2025 · 18"), the list of spines (`Spine`) in shelf order. Shelves stack in `bs-case` from top to bottom: "Now", "Want", years in descending order, "No date".

**Markup:** `section.bs-shelf` with `h2.bs-shelf__plaque`, `ul.bs-shelf__row` and `div.bs-shelf__plank`. The heading comes first in the DOM, CSS puts the plaque on the plank.

**Caption above the shelf** (`bs-caption`): on a phone, after the first tap on a spine, it shows above the shelf next to the book. Inside are the title, author and `StatusMark`. A tap on the caption opens the book the same way as a second tap on the spine. On desktop there is no caption: hover pulls the book out, a click opens it.

**Do:** a long shelf scrolls sideways and its right edge fades. An empty "Want" shelf shows `bs-shelf__empty` "Nothing here yet". Arrow keys move focus along the shelf, and up and down between shelves.

**Don't:** do not wrap spines onto a second line. Do not hide the plaque on scroll. Do not show more than one caption above the bookcase.
