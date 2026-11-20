# 03 · Diagrams (Wednesday design, also on Miro)

Drawn before building. Miro: https://miro.com/app/board/uXjVENa00Hk=/ (section "Hand-in · Chroma (team 8)").
Pictures: [`user_story.png`](user_story.png), [`system.png`](system.png), [`sequence_photo.png`](sequence_photo.png). The comparison with the built app is in [`../README.md`](../README.md#compare-diagrams-vs-the-app-we-built).

## 1. User stories

1. **Hear a place.** As a visitor, I want to take a photo of a place and hear it as 10 seconds of music,
   so that I feel the place through its light and colours.
2. **Keep my places.** As a visitor, I want to save my place and its music and find it again after a reload,
   so that I build a sound diary of the city.

## 2. System diagram

```mermaid
flowchart LR
  V((visitor)) -->|photo| P[Page<br/>Cloudflare Pages<br/>Tone.js plays music]
  P <-->|photo / scene card| W[Worker<br/>API · workers.dev]
  W <-->|photo / card| M[Render model<br/>POST /predict]
  W <-->|save / list| D[(D1<br/>scenes table)]
  W <-->|photo| R[(R2<br/>photos)]
```

Model asleep (Render free plan sleeps after 15 min): the page shows "model is waking up, ~1 min"
and the Worker retries every 10 s.


## 3. Sequence diagrams

### Story 1 · hear a place

```mermaid
sequenceDiagram
  actor Person
  participant Page
  participant Worker
  participant Model as Render model
  Person->>Page: types the shared password
  Person->>Page: photo of Plaça Reial
  Page->>Worker: POST /scenes + photo
  Worker->>Model: POST /predict photo
  Note over Page: asleep? "waking up, ~1 min"
  Model-->>Worker: scene card: square, golden hour
  Worker-->>Page: scene card
  Note over Page: Tone.js: place → genre, colours → key
  Page-->>Person: 10 s of music + gradient
```

### Story 2 · keep my places

```mermaid
sequenceDiagram
  actor Person
  participant Page
  participant Worker
  participant R2
  participant D1
  Person->>Page: taps save
  Page->>Worker: POST /scenes (card + photo)
  Worker->>R2: save photos/42.jpg
  Worker->>D1: INSERT scene card
  D1-->>Worker: id 42
  Worker-->>Page: saved
  Person->>Page: reloads, opens "my places"
  Page->>Worker: GET /scenes
  Worker->>D1: SELECT scenes
  D1-->>Worker: rows
  Worker-->>Page: list + photo links
  Page-->>Person: plays Plaça Reial again
```
