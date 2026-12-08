# Button

An action button in three weights: `bs-btn--primary`, `bs-btn--secondary`, `bs-btn--quiet`, plus the small size `bs-btn--sm`.

**What the consumer passes:** the action as a verb ("Sign in to Litres", "Write it in", "Sync"), optionally a `bs-ico` icon before the text.

**Rules:** one `primary` per screen. `secondary` for actions in the "Sources" rows. `quiet` for link-like actions and for actions inside a banner and the spread. During a request set `aria-busy="true"` and change the text to the process ("Syncing..."). The height is never less than `touch-min`, even for `sm`.

**Don't:** do not add shadows or gradients to buttons. Do not write "OK" or "Yes", name the action.
