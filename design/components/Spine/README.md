# Spine

A book spine on the shelf: cloth, a vertical title and author, a format icon at the bottom.

**What the consumer passes:** the title, the author, the book language (`lang`), the cloth (`bs-cloth--<name>` per the rule in README), width and height through `--spine-w` and `--spine-h`, the formats (one or two icons), an `aria-label` like "Title, author. Status, date".

**States:**
- rest - no modifiers
- pulled out - `is-pulled` or `aria-expanded="true"` (first tap on a phone, hover on desktop)
- found by search - `is-match`
- narrow - `bs-spine--narrow`, the author is hidden
- loading - `is-loading` on `bs-cloth--blank`, no text, `aria-hidden`

**Do:** the spine is a `button`. A second press on a pulled-out spine opens the book. Set the language from the book: Russian text turns to read bottom to top.

**Don't:** do not set the cover color directly, use only the eight cloths. Do not write the status and date on the spine, they are in the caption above the shelf. Do not make the spine smaller than `touch-min`.
