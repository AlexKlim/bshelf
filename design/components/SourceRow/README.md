# SourceRow

A source row on the "Sources" screen: the name, when the last sync was, one action.

**What the consumer passes:** the source name (Litres, Kindle, Amazon export), the meta line ("Last sync 12 days ago · 148 books"), the state and the action. An error from the last sync replaces the meta with text in `bs-source__meta--error`.

**Actions:** Litres "Sign in and refresh" (the password is not stored, the sync runs right after sign in), Kindle "Sync Kindle" (sign in in a remote browser with the "The password is not saved" disclosure), the export "Upload archive" or the inactive "Waiting for archive", Goodreads "Import CSV" (opens the import screen: how to export, a preview of the file, then one primary "Import N books"). During a sync the button gets `aria-busy`, after it the meta shows "+12 books, 40 highlights".

**Don't:** do not turn rows into cards. Do not hide the error in an icon with no text.
