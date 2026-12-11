# Adrian & 冉冉's Game Room 💌

Cute 2-player games for a long-distance couple. Pure HTML/CSS/JS — no server, no accounts, no CDN
(everything is bundled, so it works anywhere GitHub Pages loads, including China).

Games
- **Kitty Four** (`connect4.html`) — Connect Four. Make a move → send the QR/link → partner opens it and replies.
- **Heart Catcher** (`hearts.html`) — 30s arcade. The link carries a seed so both of you get the same falling pattern. Beat my score!
- **Daily Pairs** (`memory.html`) — same memory board for both of you each day (UTC+8). Fewer moves wins.

Everything (moves, scores) lives in the link. Name, avatar, bests and streaks are saved in each phone's browser.

Deploy: push to GitHub → Settings → Pages → Deploy from branch `main` / root.

QR library: qrcode-generator by Kazuhiko Arase (MIT), `js/qrcode.js`.

## Live mode (home page)
Tap **Create room & show QR** on one phone; the other scans it. Once connected, tap a game to vote —
it starts when you both pick the same one, and both screens stay in sync (live Kitty Four, Heart Catcher race,
Pairs battle on one shared board). Same approach as the SRSC phone remote: PeerJS (WebRTC), bundled in `js/peerjs.min.js`.
The room is remembered, so a reload or dropped signal reconnects by itself. If live mode can't connect,
the link/QR take-turns versions still work.

## 10 more live games (connect first)
Heart XO · Dots & Boxes · Paw Rock-Paper-Scissors · Reaction Race · Doodle Guess (team) · Tug of War ·
Hidden Hearts · Rainbow Dice Race · Odd One Out · Number Bomb 数字炸弹. Code: `js/live-games.js`.

Sound effects are synthesized with Web Audio (`js/sfx.js`), no audio files. 🔔 button toggles them.

## 15 more live games (`js/live-games2.js`)
Five in a Row 五子棋 · Flip Hearts (Reversi) · Copy Cat · Quick Maths · Pixel Together (team) · Whack-a-Bunny ·
Cake Tower · Higher or Lower · Last Candy · Fruit Sudoku · Color Trick · Slide Puzzle · Emoji Flash ·
Love Lock (code-breaking) · Count the Sheep.

## Raket Juara 3.0 🏸 (`raket.html`)
3D badminton for two phones in two places — 🐅 Tiger (room host) vs 🐘 Elephant (guest).
Connect on the home page first, then vote for Raket Juara (or tap "Bring … here" inside the game); both tap Ready.
Tap HIT / the court when the shuttle reaches the rings, Soft = drop shot, yellow wobbling shuttle + good timing = smash.
Each phone judges its own hits against a shared clock, and only the player who had to return the shuttle says it landed,
so normal Malaysia–China lag stays fair. Three.js and all sounds are bundled in `raket/` (no CDN).
Practice vs computer works without a connection.
