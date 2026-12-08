# StatusMark

A book's status line: a status or format icon and the text "Status · date" from the shared vocabulary.

**What the consumer passes:** the status (Want, Owned, Reading or Listening, Read or Listened), the edition format (the verb form depends on it), the date already formatted with `Intl`. The status icon is `bs-ico-want|owned|progress|done`. When the format matters more (the caption above the shelf, the search answer), put `bs-status__formats` with one or two format icons in place of the status icon.

**Variants:** the regular `bs-status` (`ink-muted`) and `bs-status--strong` (`ink`) for the current book and the editions on the spread.

**Don't:** do not color statuses, the shelf, the icon and the word carry the status. Do not invent synonyms outside the vocabulary in README.
