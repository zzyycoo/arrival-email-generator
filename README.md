# Arrival Email Generator

*Known as the **agent project**.*

Web tool for travel agents to prepare the new-member arrival email for The Grand Ho Tram.

- Fill in guest name, date of birth and arrival date/time (multiple guests supported)
- Guests arriving together share one group, so the arrival date and time are entered once
- Chinese, English and Vietnamese, switchable in the top right corner
- Preview the table, then send (opens the default mail app, table copied to clipboard)
- Download the table as a PNG image
- Representative Code is saved in the browser after first use

Current version: v1.34

Four static files, no build step. Host with GitHub Pages.

| File | What it is |
|---|---|
| `index.html` | Arrival Email Generator |
| `library.html` | AI Side Project Library |
| `stats.html` | Usage Stats (password protected) |
| `theme.css` | The look the three pages share |

## Changelog

### v1.34

- **The library page shows its stats.** A bar under the header carries the
  total number of projects, the last update time, and how many entries the
  collector has added. The deleted count is shown when the API provides it.

### v1.33

- **The hidden buttons stay hidden.** `.hide` was `display:none` without
  `!important`, so `.actions{display:flex}` in the page style overrode it
  and the generate/send bar appeared on the settings page. On a phone it
  was a fixed bottom bar covering the whole settings panel, and pressing
  "generate preview" used the hidden form's default code. `.hide` now
  carries `!important`.
- **The language pills no longer overlap the title on a phone.** At 390px
  the pills sat on the top-right and covered the title from 267 to 310px.
  On narrow screens they move above the title as a centred row.
- **Dark mode colours are readable.** `stats.html` hardcoded
  `code{background:#f1f3f5}` with dark text, and `library.html` hardcoded
  `.proj p{color:#4a5158}`. Both are now theme variables.
- **The preview card stays white in dark mode on a phone.** The card
  background used `var(--surface)`, which turns dark, while the date text
  stayed `#111`. The card is now fixed to `#fff`.
- **The trend chart bars have height.** `.d` had no height, so
  `height:60%` on the bars had no reference and every bar was 2px. `.d`
  now fills the chart height.
- **The recent-records table scrolls on a phone.** Seven columns crushed
  each cell to 1–2 characters and Chinese text stacked vertically. The
  table now scrolls sideways on narrow screens.
- **The admin panel is no longer public.** The password box sat at the
  bottom of every library page. It is now behind a "管理 Admin" link in
  the top bar, revealed on click.
- **Inline errors are separated.** Multiple errors on one row were joined
  with a bare space. They are now joined with `；`.
- **Focus rings and spinner use the accent colour.** `#2f6feb` (blue) is
  replaced with `var(--accent)` (green) on `.proj:focus-visible` and
  `.spinner`.
- **Category chips scroll horizontally on a phone.** Seven chips wrapped
  into four rows and pushed the content down. They now scroll in one row.
- **KPI tiles fill the last row.** Nine tiles in a two-column grid left
  one orphan. On narrow screens the grid is three columns.

### v1.32

- **The email body keeps its paragraph breaks in the Gmail app on a
  phone.** The body was sent with bare line feeds. Apple Mail and Outlook
  keep the paragraphs either way, but Gmail on iPhone reads a body with
  only line feeds as one soft-wrapped run and joins the greeting, the
  line about the details and the sign-off into a single line. The body now
  uses the standard line ending, so every mail app keeps the breaks.

### v1.31

- **The public tool no longer points at the private ones.** The arrival
  email generator is open to everybody, so the bar at the top of that page
  no longer offers the project library or the statistics. Those two belong
  to the owner, and they are reached by typing the path. The two of them
  still carry a bar between each other, so the owner can move between
  them.

### v1.30

- **The three pages look like one product.** They used to be three
  different tools: one was dark green with Segoe UI and 10px corners, the
  other two were blue with system fonts and 12px corners. A shared
  `theme.css` now holds the colour, the font and the corners, and all
  three pages use it.
- **You can move between the tools.** A bar at the top of every page
  carries the name of the project and the three links, and marks the page
  you are on. The bar stays in place while you scroll.
- **The project library and the statistics page have a dark mode.** Only
  the arrival tool had one. The pale backgrounds that were written into
  those pages were turned into colours that follow the theme, so nothing
  looks like a white block in the dark.
- **The selected item is readable in the dark.** The chosen language and
  the chosen category were white on a light green, which is about 2 to 1
  against the 4.5 that is needed. The text is now the dark counterpart of
  the accent colour and reads at 7.8 to 1.
- **The two buttons stay in reach on a phone.** The form is longer than
  the screen, and the button that finishes the job used to sit at the
  bottom of it. It is now pinned to the bottom of the screen, with a
  soft background, and the page keeps room for it so nothing is hidden
  underneath.
- **The three pages have a favicon.** The tab and the bookmark showed a
  blank sheet. They show the same envelope now, so the pages are tellable
  apart at a glance.

### v1.29

- **The message about a wrong field sits under that field.** The complaint
  about the month used to be written into the box labelled "day", so it
  appeared under the wrong box, and a long English or Vietnamese sentence
  was squeezed into a narrow column. Each guest row now has its own error
  line under it.
- **A field that is missing is marked.** Only the date of birth was marked
  before. Now the name, the date and the birthday all get a red border, and
  the message names the field.
- **The page takes you to the first mistake.** Pressing generate scrolls to
  the first field that is wrong and puts the cursor in it, so the message
  on screen is the one under your eyes.
- **A success is not shown in red.** "Copied" used to be written into the
  same red box as the warnings. It now appears in a short green bar at the
  bottom that fades away by itself, and the red box keeps its meaning.
- **The preview says when it is out of date.** Editing the form used to
  leave the old table on screen looking current, while the send button was
  greyed out. A note now appears over the table with a button to build it
  again, and the table is dimmed.
- **The project library says what is happening.** Loading showed nothing
  and a failed request left a blank area or the cards from last time. It
  now says it is loading, says when there is nothing to show, and offers a
  retry button when the request fails.
- **A project card can be reached with the keyboard.** The cards were
  plain boxes that only reacted to a mouse. They are links now, so the tab
  key reaches them and a focus ring shows where you are.
- **The back button works.** Opening a project pushed a history entry, so
  the browser's back button returns to the list, the forward button works
  again, and a link to a project can be shared and reloaded.

### v1.28

- **The statistics page no longer shows the dashboard before the password is
  entered.** The dashboard carried a `hide` class, but no stylesheet ever
  defined it, so the whole board — an empty trend card, empty tables — sat
  under the login box. The rule is there now, and the board appears when the
  password is accepted.
- **The language switcher has a background.** It asked for a colour the page
  never defined, so the three buttons were transparent and the form showed
  through them while scrolling.
- **Secondary text on the project library is dimmed.** The class that marks
  it existed on four elements but was never styled, so the English name
  next to the title read like the second half of the title.
- **Only one button is solid.** "Generate preview" was the single next step,
  but "Send email" looked exactly the same, so there were two equal
  choices. The send button is now an outline and lights up once there is
  something to send.
- **The delete buttons are easier to hit.** The one in the group header was
  about 24 by 22 pixels. Both are now 40 by 40, which is the size a finger
  can find without aiming.
- **The arrival date starts on today.** The field was always empty, so every
  use began with the same extra click, and the empty box showed a date
  placeholder in whatever language the browser used. A new group still
  inherits the date from the group above it, and a date you set yourself is
  never overwritten.
- **The 30 day trend labels every fifth day.** Thirty rotated labels in a
  narrow card left about seven pixels for each one, so they piled up on top
  of each other and became unreadable on a phone. Every bar still carries
  the full date in its tooltip.

### v1.27

- **An accidental refresh no longer throws the work away.** Filling in a few
  guests takes a while. The form is now kept in `sessionStorage` and restored
  when the page comes back, so a refresh keeps the names, the dates of birth
  and the arrival date. It goes when the tab closes and never leaves the
  browser.
- **The preview table fits a phone.** The table had a fixed minimum width, so
  on a narrow screen it could only be read by scrolling sideways. Below
  640px each guest becomes a card with the column name next to the value.
- **The guest row uses the width it needs.** The layout asked for four
  columns but the row only had three children, so the birthday field was
  squeezed. The extra column is gone and the name, the birthday and the
  delete button now line up.
- **The language is applied to one place.** Adding a group used to repeat the
  label code. It is now a single function that can fill any part of the
  page, which is what makes the draft restore work.
- **The safe-area padding is on the body.** On a phone with a notch the top
  of the page was hidden, because the padding was set on a selector that
  cannot carry it.

### v1.26

- **The admin panel on the library page opens now.** It was hidden with an
  inline `display:none` while the script tried to reveal it by removing a
  class, so the two fought each other and the panel never appeared. The
  queue, the source status and the collector log are reachable again.
- **The admin password is checked for real.** The "Enter" button used to
  call the public project list, which answers to everybody, so any password
  looked correct. It now asks an endpoint that does require the password
  and refuses the wrong one.
- **Links from the collector can no longer carry a `javascript:` url.** Only
  `http` and `https` are turned into a link; anything else is not shown.
- **The date of birth check is right.** Filling in today was accepted while
  a later date in the same month was rejected with the wrong message. The
  whole date is now compared, and "today" and "in the future" are reported
  separately.
- **The PNG table sizes its columns to the content.** The widths were fixed,
  so a long Vietnamese name ran into the next column. Every column is now
  measured and long values are cut with an ellipsis.
- **The PNG button shows up at once.** The page waited for an asynchronous
  block that only existed inside one particular host, so the button stayed
  hidden in every other browser.
- **Switching the language no longer counts as a new preview.** Changing the
  language rebuilt the table through the generate button, which reported the
  usage a second time. The rebuild and the report are separate now.
- **Sending the email says what happened.** A desktop without a default mail
  client opened nothing at all while the page claimed it had copied the
  table. The manual panel now appears and the reason is shown.
- **The page language and the window title follow the chosen language.**
  Screen readers read the page in the right language now.
- **The copy messages are translated.** Two of them were always in Chinese.

### v1.25

- **An AI side project library** was added. It lists projects that can earn
  money, with the region, the effort, the tools and the time to the first
  order for each one. The curated entries were checked by hand. A collector
  watches a set of feeds and puts new leads in a queue that waits for a
  review, and it runs on its own once a day.

### v1.24

- **The usage reporting is protected.** The server now checks a token before
  it accepts a report, and it allows at most thirty reports a minute from
  one address. A report over the limit is removed again straight away, so a
  flood cannot fill the database.

### v1.23

- **The recent records are paged.** The list shows ten rows at a time with
  previous and next buttons, and the row range and the total count sit
  between them. The paging happens on the server, so every row stays
  reachable no matter how many there are.

### v1.22

- **The refresh button on the dashboard works now.** The request asks for a
  fresh answer instead of reusing a cached one, the server sends a
  no-store header, and the button shows that it is working while it runs.

### v1.21

- The "统计已上报" note and the "诊断" button were removed from the page.
  The reporting itself is unchanged, and the dashboard still shows the cross
  check between the client side and the server side counts.

### v1.20

- **A second, independent counter.** The page reports the view to a separate
  endpoint that counts on the server, so the numbers do not depend on the
  page script at all.
- **The dashboard cross checks the two counts.** The client side figure and
  the server side figure sit next to each other with the gap between them
  and a coverage percentage. Any gap is usage the client side reporting
  missed.
- The server side count also gives the country and the referrer.

### v1.19

- **An action is no longer counted twice.** The report is sent with a plain
  fetch only, and the server ignores a repeat of the same device, event and
  guest count inside the same minute.
- **Every page open is counted as a visit**, not just the first one in a
  browser session.

### v1.18

- **Reports now go to every known address at once**, so one blocked host
  cannot swallow the statistics.
- **A "诊断" button in the footer** checks which reporting address answers
  and shows the result and the response time for each one.

### v1.17

- **The page now shows whether the usage report was delivered.** A small
  line in the footer reads "统计已上报" when the report reached the server,
  or "统计未送达" with the reason when it did not, so a broken report is
  visible instead of silent.

### v1.16

- **Fixed the usage reporting.** A dead host in the address list swallowed
  every report: a beacon sent to a name that does not resolve is dropped
  without an error. Only reachable addresses are listed now, and a plain
  fetch follows the beacon so a report is never lost silently.

### v1.15

- **Page visits are counted.** A visit is recorded once per browser session,
  separately from the generate and send actions.
- **The dashboard shows the total visit count** and the number of devices that
  have visited.
- **Week and month summaries** are shown as cards, with the start date, the
  action count, the people count, the device count and the number of devices
  that actually sent an email.
- Weekly and monthly history tables were added next to the daily trend.

### v1.14

- **Usage statistics.** Every preview and every send is reported to a small
  Cloudflare Worker backed by a D1 database. The record holds the device
  model plus a short random id kept in the browser, the interface language,
  the representative code, and the number of guests and groups. Reporting is
  fire-and-forget and never affects the tool.
- **The dashboard is a separate page**, `stats.html`. It asks for the admin
  password and then shows the totals, a 30 day trend, the split by interface
  language, the split by event, a row per device and the recent log.
- The reporting host is probed at load time, so the page keeps working if one
  of the two addresses is unreachable.

### v1.13

- The usage report is sent as a simple request, so no CORS preflight is
  needed and the report is not dropped by networks that block preflights.

### v1.12

- The reporting endpoint and the statistics dashboard were first added.

### v1.11

- **The generated email keeps its original English format** whichever
  interface language is selected. The subject still reads
  `VIE1040 Nguyen Van A new member on 13-Nov` and the body still opens with
  `Dear HTR team,`.
- The table header is fixed as well: English on top, Vietnamese underneath.
- Only the interface is translated.

### v1.10

- **Three languages.** Chinese (default), English and Vietnamese, with a
  switch in the top right corner. The choice is remembered in the browser.
- The whole interface is translated: labels, buttons, notes, group numbers,
  the day/month/year units and every validation message.
- **The generated email follows the language too**: the greeting, the subject
  wording and the table headers. The guest details the user types are not
  translated.
- The table header shows the second language on a second line only when it
  differs, so the Vietnamese version does not repeat the same words twice.

### v1.09

- The project is referred to as the **agent project** from now on.

### v1.08

- Name capitalisation simplified: guest names are typed in pinyin, so plain
  upper casing is enough.

### v1.07

- **The subject now carries the first guest's name**, e.g.
  `VIE1040 Nguyen Van A new member on 13-Nov`.
- **Guest names are capitalised as you type**, so a name entered as
  `nguyen van a` becomes `NGUYEN VAN A` straight away. The caret stays where
  it was.

### v1.06

- **Dates now use English month names.** In the table and the clipboard the
  date of birth and the arrival date read `02-Nov-2026`; the subject uses the
  short form `13-Nov`.
- When several arrival dates are involved the subject lists them all, e.g.
  `VIE1040 new member on 13-Nov, 25-Dec`.

### v1.05

- **The mail body no longer repeats the guest details.** Opening the mail client
  now carries only a short greeting; the table is pasted from the clipboard
  instead, so it is not duplicated as plain text.
- The clipboard still holds the table twice: HTML for rich mail clients and a
  plain-text rendering as a fallback for clients that ignore HTML.
- The manual send panel shows the guest rows so they can be copied into
  WeChat or any other app.

### v1.04

- **Guests are now grouped.** Each arriving party gets its own boxed section
  with a numbered header (客人 1, 客人 2, ...).
- **The arrival date and time belong to the group**, so they are entered once
  and every guest in that group shares them.
- Adding a group creates a new box that **inherits the arrival date and time
  from the group above it**.
- "+ 再加一位客人" adds another guest inside the current group, for parties
  that arrive together.
- Validation messages now name the group (第 2 组) and, when a group has more
  than one guest, the guest within it.

### v1.03

- **Arrival date goes back to the native date picker.** The day / month / year
  boxes are now used for the date of birth only; the arrival date uses the
  browser's calendar control again.
- The arrival date picker is limited to today through one year from now.

### v1.02

- **Date inputs rebuilt**: day / month / year are three separate boxes instead of a
  native date picker. Digits only (typing and pasting), auto-advance to the next
  box, Enter moves on as well.
- **Real calendar validation**: month must be 1-12, the day must exist in that
  month for that year (leap years included), the year must be between 1900 and
  the current year + 10, and a date of birth cannot be today or in the future.
  Invalid fields turn red and show the reason underneath.
- **Preview lists every problem** instead of one generic message, and each guest
  is identified by position.
- **Fixed "send email" doing nothing**: the mailto: link no longer opens in a
  new tab (in-app browsers and mobile Chrome silently discarded it). Browsers
  without mailto: support (WeChat, DingTalk, QQ, Android without a mail app)
  now get a manual send panel with the text selected and a copy button.

### v1.01

- First release: guest rows, table preview, mailto: send with clipboard copy,
  PNG table download, representative code stored in the browser.
