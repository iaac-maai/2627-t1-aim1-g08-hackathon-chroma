# Chroma

### Take a photo of Barcelona. Hear what it sounds like.

**Group 08 · AI Methods hackathon · IAAC MaAI, Barcelona · 16–20 November 2026**

![A street in El Raval, Barcelona → its gradient map → the scene card and the music Chroma made: flamenco, C phrygian, 127 bpm](04_final/screenshots/hero_barcelona.png)

**▶ [Hear it: the 10 seconds of music Chroma made for this street](04_final/screenshots/chroma_raval.mp4)** (recorded in the app, with its video recorder).
The network reads the place, time and season (purple); the colours are measured from the pixels (grey).

![Chroma on a phone: the home page, a photo read by the model and saved in My places, a jam invite from a friend, and listening in a jam](04_final/screenshots/app_overview.png)

*Home (the page's colours are the live sky where you are) · a photo read by the model, with its gradient map, labels and
**My places** · a friend invites you to a jam · listening in a jam: @ana_demo has the camera, everyone hears the same
music on the same beat. Live at **https://chroma-jam.pages.dev**.*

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
   ([format](03_app/music/scene-card/README.md)).
3. **Make the music.** The music is composed live in the browser (Tone.js), not taken from a library of songs.
   The place picks the genre family, the photo's feeling and your walking speed pick one of 38 styles, and the
   colours pick the key and chords. It plays on synths plus recorded drum kits and a real piano. Full
   explanation: [`03_app/music/ENGINE.md`](03_app/music/ENGINE.md).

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

A small **convolutional autoencoder** learns to squeeze a photo into **64 numbers** and rebuild it. We never tell it
what a place is: it learns how places *look*. For a new photo the model server compares its 64 numbers with a library
of labelled scenes and lets the 10 nearest vote on the place, time of day and season. The ONNX model (7 MB) gives the same numbers as PyTorch (max difference 7 × 10⁻⁷). Notebook, data and every result:
[`01_autoencoder/README.md`](01_autoencoder/README.md). The model is on Hugging Face:
[iaac-maai/hackathon-team8-chroma-ae](https://huggingface.co/iaac-maai/hackathon-team8-chroma-ae).

```mermaid
flowchart LR
  P["📷 photo<br/>64 × 64 RGB"] --> E["encoder<br/>4 conv layers, stride 2"] --> Z["64 numbers<br/>(the code)"]
  Z --> D["decoder<br/>(training only)"] --> R["rebuilt photo<br/>loss: MSE"]
  Z --> N["10 nearest scenes in the library<br/>(cosine similarity)"] --> V["vote → place, time, season<br/>+ confidence"]
  V --> C["scene card → music"]
```

**Three setups compared** (same split, same seed): convolutions beat a dense network with 7 × fewer parameters, and a
bigger code rebuilds better but does not find places better. We use **B · conv-64**.

![Three setups: test MSE and place precision@5](01_autoencoder/figures/06_setups.svg)

**Training** (split 80/10/10, seed 8, 64 × 64 RGB, 12 epochs, Adam 1e-3, batch 128): train and validation loss fall together and stay close; validation flattens after about 6 epochs (with small bumps), so the models do not overfit in 12 epochs.

![Loss curves](01_autoencoder/figures/02_loss_curves.png)

**What the 64 numbers keep:** light and setting. Bright outdoor scenes sit together, indoor and night scenes together.

| Reconstructions | Latent map |
|---|---|
| ![Reconstructions](01_autoencoder/figures/03_reconstructions.png) | ![Latent map](01_autoencoder/figures/05_latent_map.png) |

**How well it recognises place, time and season**

| | Result | Note |
|---|---|---|
| Place, library test set (79 photos, six places) | **precision@5 = 0.352** (chance 0.218) | of the 5 nearest scenes, 35 % are the same place: 1.6 × chance, without ever seeing a label |
| Place, 27 real Barcelona photos | **9 of 27 right** | Bo's test on our own photos |
| Time of day, season | **not measured yet** | the library labels come from CLIP (zero-shot); the true time and season of our own photos (from the capture date) are stored to measure it, but we have not run that test. Season labels lean to "summer"; spring and autumn are rare (18 and 16 photos). The app ignores a time or season under 50 % confidence |

**Where it fails:** it groups photos by light and colour more than by kind of place: a bright beach finds bright
snowy mountains, a dark metro finds a night market. The library has no club or square photos, so it never answers
them. That is fine for the music, which runs on light and colour; for the genre it means a wrong place is common.
How each field becomes sound: [`04_final/diagrams/model_to_music.md`](04_final/diagrams/model_to_music.md).

![Similarity search: a query photo and its nearest scenes](01_autoencoder/figures/04_similarity.png)

---

## What's in this repository

| Folder | What it is |
|---|---|
| [`01_autoencoder/`](01_autoencoder/) | Image side: preparing the photo data (Places365, our own photos, Wikimedia Commons), recognising the place, measuring colours and gradient maps, plus a gradient map prototype |
| [`02_model_server/`](02_model_server/) | The model server (Gradio + ONNX on Render): `app.py`, `render.yaml`, `call_api.ipynb` |
| [`03_app/`](03_app/) | The app on Cloudflare Pages (live at chroma-jam.pages.dev), its diagrams, and the music engine source in [`03_app/music/`](03_app/music/) (see [`ENGINE.md`](03_app/music/ENGINE.md)) |
| [`04_final/`](04_final/) | Final README, five diagrams (system, user flow, sequence, how users connect, network → tune), three statements, `PROOFS.md` |
| [`impulse/`](impulse/) | Our impulse talk |

## Try it

**Hear the music** (needs [Node.js](https://nodejs.org/)):

```bash
cd 03_app/music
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
| Mon | [`01_autoencoder/`](01_autoencoder/) | done |
| Tue | [`02_model_server/`](02_model_server/) | done, live on Render |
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
| ["Barcelona Raval"](https://commons.wikimedia.org/wiki/File:Barcelona_Raval_(25239745600).jpg) by Jorge Franganillo | the photo at the top of this README (cropped; its gradient map is made by Chroma) | CC BY 2.0 |
| Barcelona open data (noise map, trees, parks) | gradient map of the city | CC BY 4.0 |
| OpenStreetMap coastline | distance to the sea | ODbL |
| Audio Spectrogram Transformer (MIT) | recognising the genre of reference songs | BSD-3-Clause |
| Tone.js | making the sound in the browser | MIT |
| Tone.js audio: drum samples, Salamander grand piano | the recorded drums and piano | piano: CC BY 3.0 |

Photos and reference songs are **not** stored in this repository. The music rule book keeps only
statistics, such as "kick on step 1 in 92 % of bars", never audio.

## AI usage disclosure

<!-- DRAFT: Bhavini and Akshat's parts are in; Bo's part is still to come. Each of us checks our own lines, then delete this note. -->

| | |
|---|---|
| **Tools** | Claude Code (an AI coding agent), used by each of us in our own sessions, as a tool for writing and checking code. Inside the product (not as helpers): CLIP ViT-B/32 for zero-shot labels, our own autoencoder, the Audio Spectrogram Transformer for genre statistics |
| **Why** | To build what we had designed, quickly: three people, five days, a full chain (data → model → server → app → music). The idea of Chroma, the use case, the features, the design and every decision came from us; the tool turned our instructions into code and explained unfamiliar tools (Gradio, Render, Cloudflare Pages Functions, D1, Tone.js) |
| **Where** | **Akshat** · *Monday:* the data pipeline (Places365 + Wikimedia Barcelona, close-up filter, CLIP labels in Colab, palettes and gradient maps), the autoencoder notebook (three setups compared), ONNX export, the Hugging Face model card. *Tuesday:* the model server (Gradio + ONNX, the scene card), the Render deploy, pinned versions, the `/embed` endpoint, the load test (p99 latency). *Wednesday–Thursday:* the first Cloudflare app (chroma-team8) and putting Bo's live walk inside it.<br>**Bhavini** · *Wednesday–Friday:* the final Cloudflare app: accounts, friends, chat, jams, saving and sharing tracks, the video recorder, the redesign and the proofs. *After the review:* the fixes the reviewers listed.<br>**Bo** · *to come* |
| **How** | **We directed it step by step** and checked each result before the next. Examples of what we asked: *Akshat:* "compare a dense and a conv autoencoder with the same split and seed", "run a load test on our app for p99 latency and connection waits", "the real application is a live video feed with a changing music track, not photo upload". *Bhavini:* "phones in a jam should not talk to each other; the server is the conductor", "the dashboard only for the three of us", "keep our design, only fix the alignment", "the jam isn't syncing on our phones: find out why". Each step was tested (local server, 90 scripted checks, two browser windows, our own phones) before it went live.<br>**Changed:** *Akshat:* made `/embed` required when the tool treated it as optional; moved the product from single photos to the live walk; had photos stored in D1 instead of R2. *Bhavini:* who sees the dashboard, required names, the team password only for the three team accounts, the layout for phone and computer.<br>**Rejected:** *Akshat:* an R2 bucket (it needs a payment card); a class hand-in it built for the wrong project (redone for Chroma); photos or secrets in git, and AI co-author lines on commits. *Bhavini:* a redesign that changed our look; putting all our files on Hugging Face; claims our tests disproved. The three statements are our own |

**Lessons learned:**

- **A tool needs a clear driver.** It worked best when we said exactly what we wanted, one step at a time, and checked each result before the next.
- **Every number and diagram must be checked against the real code.** The AI writes code fast, but our code, diagrams and READMEs drifted apart several times (retries, file paths, which app is deployed); the course review found exactly that.
- **Test on the real thing.** Jams worked in two browser windows and failed on phones (tempo flip-flops, missing beats, a phone in silent mode); only real devices showed it.
- **A secret written once stays in the history.** An early password ended up in a committed file. We moved to Cloudflare secrets and checks before every push.

## Licence

Code: [MIT](LICENSE) © 2026 Group 08 (IAAC MaAI hackathon).
