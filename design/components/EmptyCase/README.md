# EmptyCase

The first screen after sign up: empty shelves and a sheet with three ways to fill the bookcase.

**Structure:** `div.bs-empty` stacks an empty `bs-case` (two shelves with no spines, `aria-hidden`) and the sheet `section.bs-onboard` on `page-paper` with `bs-path` paths.

**Paths, in order:**
1. "Sign in to Litres" - the primary button, the shelf fills at once. Caption "The password is not stored".
2. "Request Kindle history" - opens the instructions for requesting an export from Amazon. After the request the button is inactive and the caption shows the wait: "Requested October 25. Amazon is preparing the archive, usually 1-3 days." When the archive is ready, a banner above the bookcase says so.
3. "Add book" - a quiet button, opens `EntryForm`.

**When to remove:** the sheet goes away as soon as the first book is on the shelf. The "Add book" button always stays on the bookcase.

**Don't:** do not turn the paths into three identical cards. Do not add a second primary button. Do not write "Welcome".
