# EntryForm

Adding a book by hand, styled as an entry on a page: the person writes the title in by hand, picks the format and status, and "Write it in" puts the book on the right shelf.

**What the consumer passes:** the fields "Title", "Author", "When" (optional), the format choice (Audio, E-book) and the status choice (Want, Owned, Reading or Listening, Read or Listened). The status label changes with the chosen format. Duplicate errors come from the server and show by the title field.

**When to use:** the "Add book" button is always on the bookcase, not only in the empty state. The "Not on the shelf" answer from search and from the shortcut opens this same form with the title filled in.

**Do:** written-in text only in the `hand` font in the `pen` color. Field labels in the `ui` font. Write the error by its field with `aria-describedby`. Chips are real radio inputs inside a `fieldset` with a `legend`.

**Don't:** do not build the form from boxed fields. Do not hide the duplicate error in a toast. Do not add a second primary button.
