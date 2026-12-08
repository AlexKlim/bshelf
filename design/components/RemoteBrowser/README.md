# RemoteBrowser

Sign-in screens through a browser on the server: "Sync Kindle" with 2FA and the Litres captcha. The person sees a live stream of the browser and enters the data themselves, the password is not saved.

**Steps in order:**
1. **Disclosure.** "You sign in to Amazon in a browser on our server." and three facts (`bs-facts`): the password is not saved, the session is deleted after the sync, you can leave for the 2FA code. "Continue" and "Cancel".
2. **Queue** (if the browsers are busy). The same sheet: "The browser is busy, you are next" and the place in the queue.
3. **Connecting.** A browser skeleton in `bs-session__view`.
4. **Sign in.** A 390px stream on the full screen, the system keyboard. At the top a 5:00 timer (`bs-session__timer`, `role="timer"`) with a bar of the time left: set `--left` in percent on `bs-session__bar`. The last minute is `bs-session__timer--low`. "Cancel" is always visible. If the person leaves for another app to get the code, on return we reconnect to the same session and the timer keeps running.
5. **Collecting data.** Steps with `done` and `progress` icons (`is-pending`), `aria-live`. The person can leave, the result comes as a banner.
6. **Result.** "+12 books, 40 highlights" or the reason: "The session was interrupted, sign in again", "Time is up", "Amazon did not let you in".

**What the consumer passes:** the stream, the time left, the collection steps, the outcome.

**Don't:** do not draw your own Amazon interface over the stream. Do not hide "Cancel". Do not ask for the password in your own field.
