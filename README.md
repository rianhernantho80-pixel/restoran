# Pengemis dan Restoran Mewah — video kartun 1080x1920, 30 fps

Render lewat GitHub Actions: tab **Actions** → **Render video kartun** → **Run workflow**.
Sekitar 12 job berjalan paralel (±285 frame per job), lalu satu job menggabungkan frame + audio.
Hasil: artifact **video-final** (file .mp4) di halaman run yang sudah selesai.

File penting: `web/story.js` (adegan, kamera, aktor), `web/main.js` (dunia 3D), `audio.py` (musik + efek),
`voice.mp3` (voiceover), `.github/workflows/render.yml`.
