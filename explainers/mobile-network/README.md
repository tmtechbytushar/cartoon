# How a mobile network works (3D explainer)

Source for a 2:19 narrated 3D video, 1920x1080 at 30 fps. Everything on screen is
built in code with three.js and rendered frame by frame in headless Chromium.

- `src/world.js`: two cities, towers, countryside, core building, people, traffic
- `src/sets.js`: phone interior, underground fibre, core network hall
- `src/main.js`: shots, cameras, labels, captions
- `src/timeline.json`: start and end of every narration line; shots follow it
- `voice/script.json`: narration text
- `subtitles.srt`: matching subtitles

## Render

```sh
npm install && mkdir -p build
npm run still -- 9,45,130          # check single frames (seconds), written to st/
npm run frames                     # all frames, resumes if interrupted
ffmpeg -framerate 30 -i build/frames/%05d.jpg -i build/final.wav \
  -c:v libx264 -crf 18 -pix_fmt yuv420p -c:a aac -movflags +faststart build/video.mp4
```

Captions use the Inter font if it is installed.

## Change the narration

`voice/tts.py` speaks `script.json` with the Supertonic 3 model (OpenRAIL-M licence)
through `sherpa-onnx`; put the model files in `voice/model/` and create `voice/out/`.
From this folder run:

```sh
python voice/tts.py all 1 1.02
python voice/timeline.py           # rewrites src/timeline.json
python voice/soundtrack.py         # voice + generated music and effects
ffmpeg -i build/mix.wav -af loudnorm=I=-15:TP=-1.2:LRA=9 -ar 48000 build/final.wav
```
