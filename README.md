# Chroma

### Take a photo of Barcelona. Hear what it sounds like.

**Group 08 · AI Methods hackathon · IAAC MaAI, Barcelona · 16–20 November 2026**

Chroma turns a photo of a place in Barcelona into a short piece of music made just for that photo.
A beach at sunrise sounds calm and airy, a busy market sounds warm and rhythmic, a club at
night sounds dark and driving. The same photo always gives the same piece; a different photo
gives a different one.

This project was made in one week for the **AI Methods hackathon** of the MaAI programme at
**IAAC** (Institute for Advanced Architecture of Catalonia).

---

> **Final version:** see [`04_final/README.md`](04_final/README.md): use case, live URLs, diagrams, statements and limitations.

---

## How it works

```
  📷 photo  ──▶  🔍 read the image  ──▶  🗂 scene card  ──▶  🎵 music generator  ──▶  🔊 ~10 s of music
                 what place is it?        a small JSON        picks a genre, key,
                 which colours?           with the results    chords and melody
                 how bright / warm?
```

1. **Read the image.** AI recognises what kind of place it is (park, street, station, market,
   beach, square, club). The photo's colours are measured: its main colours, and how bright,
   warm, colourful and contrasted it is.
2. **Scene card.** Everything is packed into one small JSON file: the agreed format between
   the image side, the app and the music
   ([format](music/scene-card/README.md)).
3. **Make the music.** The music is composed live in the browser (Tone.js), not taken from a library of songs.
   The place picks the genre family, the photo's feeling and your walking speed pick one of 38 styles, and the
   colours pick the key and chords. It plays on synths plus recorded drum kits and a real piano. Full
   explanation: [`music/ENGINE.md`](music/ENGINE.md).

### Place → genre

| The photo shows… | Genre |
|---|---|
| a park or garden | classical |
| a street | lo-fi hip-hop |
| a train or metro station | techno |
| a club or bar at night | acid techno |
| a market | rumba catalana |
| a beach or the sea | ambient |
| a square or the old town at night | night jazz |

### Colours → music

| In the photo | In the music |
|---|---|
| main colour | the key |
| warm and bright / cool and dark | happy, open scales / darker, minor scales |
| each main colour, top to bottom | one chord each, in that order |
| how much of the image a colour fills | how long its chord lasts |
| colourful / grey | a melody plays / no melody |
| hard contrast | stronger drums and faster tempo |
| brightness | brighter or more muffled sound |

---

## The model

Our own neural network is a **convolutional autoencoder**. It never saw a place label: it learned to squeeze a
photo into **64 numbers** and rebuild it. Photos that look alike get similar numbers, so for a new photo we find the
nearest scenes in a library of 731 labelled scenes, and they vote for the place, the time of day and the season.

```mermaid
flowchart LR
  A[Photo] --> B[64 x 64 RGB]
  B --> C[Conv encoder<br/>4 layers, stride 2]
  C --> D[64 numbers<br/>latent vector]
  D --> E[Cosine similarity with<br/>731 library scenes]
  E --> F[10 nearest scenes vote:<br/>place, time, season]
  A --> G[Colour statistics<br/>palette, gradient, warmth, brightness]
  F --> H[Scene card]
  G --> H
  H --> I[Music engine, Tone.js]
  classDef net fill:#EEEDFE,stroke:#534AB7,color:#26215C
  class C,D,E,F net
```

Purple = decided by the neural network. The colours, warmth and brightness are measured straight from the pixels.

**Three setups, same split (80/10/10, seed 8), same 12 epochs:**

![Three setups compared](01_autoencoder/figures/setups.png)

| Setup | Parameters | Test MSE | Place precision@5 |
|---|---|---|---|
| A · dense-64 | 12.7 M | 0.0193 | 0.319 |
| **B · conv-64 (used)** | **1.9 M** | 0.0127 | **0.352** |
| C · conv-256 | 3.5 M | **0.0078** | 0.349 |
| chance | | | 0.218 |

- **Convolutions win:** 7× fewer parameters than the dense model and a third less error.
- **A bigger code rebuilds better but does not search better:** conv-256 halves the error again, but finds the
  right place no more often. We use conv-64: the best search, a 7 MB ONNX file that fits Render's free plan.
- Its 5 nearest scenes share the place **1.6× more often than chance**, without ever seeing a place label.

![Training curves](01_autoencoder/figures/02_loss_curves.png)

**Where it fails.** 0.35 still means most neighbours are another place. The network groups photos by **light,
colour and layout**: a bright beach finds bright snowy mountains, and indoor and night scenes mix. That suits the
music, which follows light and colour, but makes the place guess the weakest part of the card. The time and season
labels of the library come from CLIP and lean towards "summer"; spring and autumn are rare (18 and 16 photos).

![Latent map: light and setting](01_autoencoder/figures/05_latent_map.png)

Details, reconstructions and the similarity search: [`01_autoencoder/README.md`](01_autoencoder/README.md) ·
Monday slides: [`01_autoencoder/slides/monday_autoencoder_slides.pdf`](01_autoencoder/slides/monday_autoencoder_slides.pdf) ·
model on [Hugging Face](https://huggingface.co/iaac-maai/hackathon-team8-chroma-ae).

---

## What's in this repository

| Folder | What it is |
|---|---|
| [`01_autoencoder/`](01_autoencoder/) | Image side: preparing the photo data (Places365, our own photos, Wikimedia Commons), recognising the place, measuring colours and gradient maps, plus a gradient map prototype |
| [`music/`](music/) | Music side: the scene card format, the music engine (feelings, 38 styles, composer, walk mode, listener personality) and its player, the source of `03_app/public/live`; see [`ENGINE.md`](music/ENGINE.md) |
| [`impulse/`](impulse/) | Our impulse talk |

## Try it

**Hear the music** (needs [Node.js](https://nodejs.org/)):

```bash
cd music
npm install
npm run dev
```

Open http://localhost:5173/chroma.html and click **play**.

**See a photo's gradient map:** open
[`01_autoencoder/prototype/gradient_map.html`](01_autoencoder/prototype/gradient_map.html)
in a browser and drop in a photo.

To rebuild the photo data, follow [`01_autoencoder/data_prep/README.md`](01_autoencoder/data_prep/README.md).

---

## The week

| Day | Folder | Status |
|---|---|---|
| Mon | [`01_autoencoder/`](01_autoencoder/) · [`music/`](music/) | done |
| Tue | model server: [`01_autoencoder/model_app/`](01_autoencoder/model_app/) | done, live on Render |
| Wed | [`03_app/`](03_app/) | done, live on Cloudflare Pages |
| Thu | [`04_final/`](04_final/): **final README, diagrams, proofs** | done |

## Team

| Name | Role |
|---|---|
| Akshat | image side: data, place recognition, colours, model server |
| Bhavini | app |
| Bo | music generator: Tone.js player, live walk, listener personality |

## Links

| Part | Link |
|---|---|
| Model (Hugging Face) | https://huggingface.co/iaac-maai/hackathon-team8-chroma-ae |
| Model server (Render) | https://team8-chroma-model.onrender.com |
| App (Cloudflare Pages) | https://chroma-jam.pages.dev (make an account; photo, walk, friends, chat, jams, saved tracks and playlists) |

## Data and licences

| Data / tool | Used for | Licence |
|---|---|---|
| Places365 (six scene categories) | testing the photo → place step | non-commercial research and teaching; images belong to their owners; not redistributed |
| Wikimedia Commons (Barcelona) | Barcelona test photos and demo images | per file (CC0 / CC BY / CC BY-SA); credits in `credits.csv` |
| Barcelona open data (noise map, trees, parks) | gradient map of the city | CC BY 4.0 |
| OpenStreetMap coastline | distance to the sea | ODbL |
| Audio Spectrogram Transformer (MIT) | recognising the genre of reference songs | BSD-3-Clause |
| Tone.js | making the sound in the browser | MIT |
| Tone.js audio: drum samples, Salamander grand piano | the recorded drums and piano | piano: CC BY 3.0 |

Photos and reference songs are **not** stored in this repository. The music rule book keeps only
statistics, such as "kick on step 1 in 92 % of bars", never audio.

## AI usage disclosure

The AI was our tool. The ideas, decisions and direction were ours; it wrote code to our instructions, one step
at a time, and we tested each step before it went live.

| | |
|---|---|
| **Tools** | Claude Code (agent) |
| **Why** | To build a full product in one week (data pipeline, neural network, model server, app, music engine) and spend our time on decisions and testing instead of typing boilerplate. |
| **Where (Akshat)** | **Monday:** the data pipeline (Places365 and Wikimedia Barcelona, close-up filter, CLIP labels in Colab, palettes and gradient maps), the autoencoder notebook with three setups compared, the ONNX export and the Hugging Face model card. **Tuesday:** the model server (Gradio + ONNX Runtime, the scene card), the Render deploy, pinned versions, the `/embed` endpoint, a load test (p99 latency). **Wed/Thu:** the first Cloudflare app (chroma-team8) and bringing Bo's live walk inside it. |
| **Where (Bhavini)** | _to add_ |
| **Where (Bo)** | _to add_ |
| **How (Akshat)** | I directed it step by step and checked every result. I told it, for example, to "compare a dense and a conv autoencoder with the same split and seed", to "run a load test on our app for p99 latency and connection waits", and that "the real application is a live video feed with a changing music track", not photo upload. **Changed:** I made `/embed` required, moved the product from single photos to the live walk, and stored photos in D1 instead of R2. **Rejected:** an R2 bucket (it needs a payment card), a class hand-in it built for the wrong project, and photos or secrets in git. |
| **How (Bhavini)** | _to add_ |
| **How (Bo)** | _to add_ |

**Lessons learned (Akshat):** the AI writes code fast, but every number and every diagram has to be checked
against the real code; the course review found exactly that kind of drift. One clear step at a time, tested
before it goes live, works far better than a big request.

## Licence

Code: [MIT](LICENSE) © 2026 Group 08 (IAAC MaAI hackathon).
