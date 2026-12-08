# SourceBanner

The only message slot above the bookcase: a source error or one event that waits for the person.

**What the consumer passes:** the text (what happened, briefly), one action (`bs-btn--quiet`), a "Dismiss" button for messages that can be closed. A source error does not close until it is fixed.

**Slot priority:** source error (`bs-banner--error`, `role="alert"`) > export ready > reminder to sign in to Litres > possible duplicates (all `bs-banner--notice`, `role="status"`). A dismissed message does not come back until the next event. Everything else lives in "Sources".

**Copy:** "Litres refused the sign in: wrong password." + "Sign in again". "Time to refresh the shelf: sign in to Litres." + "Sign in". "Possible duplicates found: 3." + "Review". "No network. The bookcase is shown from cache." with no action.

**Don't:** do not show two banners at once. Do not use the banner for a sync success, the "+12 books" result shows in place of the sync button.
