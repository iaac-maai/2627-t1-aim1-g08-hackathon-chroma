# How users connect to each other · Chroma

Chroma is a social app: people find each other by username, become friends, chat, share music and **jam** (up to six
phones hear one camera's music on the same beat). The boxes are the D1 tables in
[`../../03_app/schema.sql`](../../03_app/schema.sql); the labels on the arrows are the actions that create the rows.

## The graph: who is linked to whom

```mermaid
flowchart TB
  T{{"Team password<br/>(Cloudflare secret)"}} -->|"needed on every device before sign-up or log-in<br/>(remembered 30 days)"| U

  U["users<br/>one account each<br/>(username, name, email, password hash)"]

  U -->|"asks to be friends<br/>POST /api/friends"| FR["friendships<br/>status: pending"]
  FR -->|"the other accepts<br/>POST /api/friends/:id"| FA["friendships<br/>status: accepted"]

  FA -->|"only friends can chat<br/>POST /api/messages"| M["messages<br/>from → to (+ a track)"]
  FA -->|"only friends can be invited<br/>POST /api/jams"| J["jams<br/>created_by, driver_id"]
  FA -->|"share with up to 10 friends<br/>POST /api/playlists/:id/share"| PS["playlist_shares"]

  J -->|"invited / joined / left<br/>up to 6 people"| JM["jam_members"]
  J -->|"the driver's views, tempo, hand-over<br/>POST /api/jams/:id/event"| JE["jam_events<br/>reach every member"]
  JM -->|"anyone who joined can<br/>take the camera"| J

  U -->|"photo mode"| S["scenes<br/>my places"]
  U -->|"walk mode"| LV["live_views<br/>my walks"]
  U -->|"♥ save"| TR["tracks<br/>recipe + small audio"]
  U -->|"make a playlist"| P["playlists"] --> PT["playlist_tracks"]
  PT --- TR
  PS --- P
  M -.->|"a track sent in chat"| TR
```

One jam, with its driver and up to five members:

```mermaid
flowchart TB
  D(("@driver<br/>camera on")) -->|"view every 3.5 s<br/>+ tempo, 2.5 s ahead"| SRV["Pages Functions<br/>(the conductor)"]
  SRV -->|"poll ~1 s<br/>same event, same moment"| A(("member 1"))
  SRV --> B(("member 2"))
  SRV --> C(("member 3"))
  SRV --> E(("member 4"))
  SRV --> F(("member 5"))
  A -.->|"take over the camera"| SRV
```

## Who can see what

| Data | Who sees it | Code |
|---|---|---|
| My places (`scenes`), my photos | only me | `functions/api/history.js`, `images/[id].js` (`WHERE user_id = ?`) |
| My walks (`live_views`) | only me, plus the views of jams I joined | `functions/api/live.js` |
| My account: email, password hash | nobody else (others see only username and name) | `publicUser` in `functions/_lib/auth.js` |
| A friend request | the two people | `functions/api/friends/` |
| Chat (`messages`) | the two friends in it | `functions/api/messages.js` (403 if not friends) |
| A jam and its events (`jam_events`) | every member of that jam; only the driver can send | `functions/api/jams/[id]/`, `_lib/jam.js` (409 for a listener) |
| A saved track (`tracks`) | the owner, a friend it was sent to, friends a playlist with it is shared with | `canHear` in `functions/_lib/tracks.js` |
| A playlist | the owner and the friends it is shared with (up to 10) | `canSeePlaylist` in `functions/_lib/tracks.js` |
| Everyone's numbers (team dashboard) | only the three team accounts in `ADMINS` | `functions/_lib/admins.js`, `_middleware.js` |
