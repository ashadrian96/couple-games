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
