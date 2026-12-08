# TabBar

The three sections of the app: "Bookcase", "Stats", "Sources".

**What the consumer passes:** the current route. It is a `nav` with links, the current one has `aria-current="page"`. It is not Radix Tabs: the tabs lead to different screens, they do not switch panels on one screen.

**Layout:** below 1200px the bar is at the bottom (`bs-tabs`), with space for the home indicator. From 1200px it is at the top (`bs-tabs--top`). "Account" is not a tab, it opens from the avatar in the header.

**Don't:** do not add a fourth tab. Do not put counters on the tabs, the banner above the bookcase shows source errors.
