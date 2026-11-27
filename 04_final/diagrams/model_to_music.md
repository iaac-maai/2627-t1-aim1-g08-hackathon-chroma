# From the network to the tune · Chroma

How one photo becomes a sound, and **what the neural network actually decides**. Purple boxes come from the
autoencoder (the network); grey boxes are simple colour statistics measured from the pixels; green boxes are the
music engine ([`../../03_app/music/src/chroma-map.js`](../../03_app/music/src/chroma-map.js) `buildScore`, played by
Tone.js in the browser).

```mermaid
flowchart LR
  PH["📷 photo<br/>(512 px)"] --> AE
  PH --> PIX

  subgraph NET["The network (02_model_server/app.py)"]
    AE["Conv autoencoder<br/>encoder → 64 numbers<br/>(chroma_ae.onnx)"] --> KNN["10 nearest scenes<br/>in the library<br/>(library_latent.npy, cosine)"]
    KNN --> VOTE["they vote,<br/>weighted by similarity"]
  end
  VOTE --> PLACE["place + confidence<br/>green · street · transit · market · waterfront"]
  VOTE --> TIME["time of day + confidence"]
  VOTE --> SEASON["season + confidence"]

  subgraph STATS["Colour statistics (no network)"]
    PIX["pixels"] --> MOOD["mood: brightness, warmth,<br/>saturation, contrast, n_colours"]
    PIX --> STOPS["stops: palette colours<br/>k-means in Lab, weight, height"]
    PIX --> GRAD["gradient: 8 colours<br/>shadows → highlights"]
    PIX --> LAY["layers, scan, detail"]
  end

  PLACE --> CARD["🗂 scene card (JSON)"]
  TIME --> CARD
  SEASON --> CARD
  MOOD --> CARD
  STOPS --> CARD
  GRAD --> CARD
  LAY --> CARD

  CARD --> GEN["GENRE + sound<br/>from place"]
  CARD --> FEEL["feeling: pleasant ↔ unpleasant,<br/>calm ↔ energetic<br/>(mood + place)"]
  FEEL --> SUB["SUB-GENRE inside the genre<br/>(+ listener type, + walking speed)"]
  FEEL --> MODE["MODE: major … minor"]
  CARD --> KEY["KEY: hue of the most<br/>colourful area (12 hues → 12 keys)"]
  CARD --> BPM["TEMPO (bpm): contrast + feeling,<br/>inside the genre's range"]
  CARD --> CH["CHORDS: one per palette colour,<br/>top → bottom, length ∝ weight"]
  CARD --> EXTRA["LAYERS: season (bells, pads),<br/>night = darker tone, more echo"]
  GEN --> TONE["🔊 Tone.js<br/>about 10 s, or live"]
  SUB --> TONE
  MODE --> TONE
  KEY --> TONE
  BPM --> TONE
  CH --> TONE
  EXTRA --> TONE

  classDef net fill:#e9e0ff,stroke:#7c5cff,color:#1d1240
  classDef stat fill:#eeeeee,stroke:#888,color:#222
  classDef music fill:#dff5e3,stroke:#2f9e57,color:#0f3a1d
  class AE,KNN,VOTE,PLACE,TIME,SEASON net
  class PIX,MOOD,STOPS,GRAD,LAY stat
  class GEN,FEEL,SUB,MODE,KEY,BPM,CH,EXTRA,TONE music
```

## Field by field

| Scene card field | Made by | What the music engine does with it |
|---|---|---|
| `place` (+ confidence) | **network**: the 10 nearest library scenes of the photo's 64 numbers vote | picks the **genre** and its instruments, tempo range and room: green → classical, street → lo-fi hip-hop, transit → techno, market → rumba catalana, waterfront → ambient (club → acid techno and square → night jazz exist, but the library has no club or square photos, so the network never answers them). Low confidence → more reverb, and the colours weigh more than the place in the feeling |
| `time` (+ confidence) | **network** (same vote) | night → darker tone and more echo; golden hour → warmer mode. Ignored below 50 % confidence |
| `season` (+ confidence) | **network** (same vote) | an extra layer: spring bells, summer bells + shaker, autumn warm pad, winter soft pad and gentler drums. Ignored below 50 % |
| `mood.brightness`, `mood.saturation` | colour statistics | the **feeling** (Valdez & Mehrabian 1994): pleasant → major / lydian, unpleasant → minor; brightness opens the tone filter and lifts the melody; saturation adds a melody and chorus |
| `mood.warmth` | colour statistics | warm, yellow light → happier mode (Palmer et al. 2013) |
| `mood.contrast` | colour statistics | **energy**: drum strength and where the **bpm** sits in the genre's range |
| `mood.n_colours` | colour statistics | 5+ colours add a 7th to every chord |
| `stops` (palette) | colour statistics | the **key** (hue of the most colourful area) and the **chords** (one per colour, read top to bottom, longer for bigger areas) |
| `gradient` (8 colours) | colour statistics | dark colours shape the bass, light colours the melody notes; also the page's gradient map |
| `name` | the photo | seeds the melody, so the same photo always gives the same piece |

**What the network decides:** only `place`, `time` and `season`, so the **genre** and two of the layers. Everything else
(key, mode, chords, tempo inside the genre, melody) comes from simple colour statistics. In a live walk your steps and
speed (phone sensors, `03_app/music/src/walk.js`) also move the tempo and the sub-genre; the listener type
(`personality.js`) shifts the style inside the genre.

**Where it fails:** the network learned light and colour more than kind of place (place precision@5 0.35, chance 0.22;
9 of 27 real Barcelona photos right). A wrong place means a wrong genre; the key and chords still follow the photo's
own colours, so the piece still matches the light. See [`../../01_autoencoder/README.md`](../../01_autoencoder/README.md).
