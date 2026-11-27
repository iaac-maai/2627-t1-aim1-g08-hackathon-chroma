# Example inputs

Six small test photos from the Barcelona area (330 px wide JPEG, metadata removed) to try the model server. Send one to `/predict`
(see [`02_model_server/README.md`](../../../02_model_server/README.md)) and compare with the table: the answers below are what the live server
(https://team8-chroma-model.onrender.com) returned on 27 Nov 2026.

```bash
# from this folder
B64=$(base64 -w0 metro_l10.jpg)
curl -X POST https://team8-chroma-model.onrender.com/gradio_api/call/predict \
     -H "Content-Type: application/json" -d "{\"data\": [\"$B64\", \"metro_l10\"]}"
curl -N https://team8-chroma-model.onrender.com/gradio_api/call/predict/<event_id>
```

| Photo | Expected place | Model: place (confidence) | Time | Season | Warmth | Brightness |
|---|---|---|---|---|---|---|
| <img src="beach_barceloneta.jpg" width="140"> `beach_barceloneta.jpg` | waterfront | green (0.68) ✗ | day | winter | -0.543 | 0.496 |
| <img src="market_encants.jpg" width="140"> `market_encants.jpg` | market | green (0.58) ✗ | day | winter | 0.085 | 0.575 |
| <img src="metro_l10.jpg" width="140"> `metro_l10.jpg` | transit | transit (0.6) ✓ | day | summer | 0.055 | 0.439 |
| <img src="park_night.jpg" width="140"> `park_night.jpg` | green | transit (0.51) ✗ | night | winter | 0.472 | 0.323 |
| <img src="street_avenue.jpg" width="140"> `street_avenue.jpg` | street | green (0.5) ✗ | day | summer | 0.13 | 0.542 |
| <img src="street_old_town.jpg" width="140"> `street_old_town.jpg` | street | transit (0.7) ✗ | night | winter | 0.674 | 0.4 |

**1 of 6 places right.** This is the known weak point (see *Where it fails* in the root README): the
autoencoder groups photos by light and colour, so a sunny beach or avenue lands near bright green scenes, and
dark scenes near transit. Season leans to the library's labels ("winter" for bare trees and cool light). The
colours, warmth and brightness are measured from the pixels and are always right for the photo; they drive most
of the music.

## Credits (Wikimedia Commons)

| File | Original | Author | Licence |
|---|---|---|---|
| `beach_barceloneta.jpg` | [Barcelona Platja de Sant Sebastià (19634539490).jpg](https://commons.wikimedia.org/wiki/File:Barcelona_Platja_de_Sant_Sebasti%C3%A0_(19634539490).jpg) | Jorge Franganillo from Barcelona, Spain | CC BY 2.0 |
| `market_encants.jpg` | [Barcelona - Mercat Fira de Bellcaire (2).jpg](https://commons.wikimedia.org/wiki/File:Barcelona_-_Mercat_Fira_de_Bellcaire_(2).jpg) | Fred Romero | CC BY 2.0 |
| `metro_l10.jpg` | [Barcelona L10S metro (interior).jpg](https://commons.wikimedia.org/wiki/File:Barcelona_L10S_metro_(interior).jpg) | Haobo12 | CC0 |
| `park_night.jpg` | [Parc de Can Mercader - panoramio.jpg](https://commons.wikimedia.org/wiki/File:Parc_de_Can_Mercader_-_panoramio.jpg) | Jorge Franganillo | CC BY 3.0 |
| `street_avenue.jpg` | [Calle 2 - panoramio.jpg](https://commons.wikimedia.org/wiki/File:Calle_2_-_panoramio.jpg) | Jorge Franganillo | CC BY 3.0 |
| `street_old_town.jpg` | [L'Hospitalet de Llobregat Carrer del Xipreret (48280168406).jpg](https://commons.wikimedia.org/wiki/File:L%27Hospitalet_de_Llobregat_Carrer_del_Xipreret_(48280168406).jpg) | Jorge Franganillo | CC BY 2.0 |

Resized to 330 px wide and re-saved as JPEG; otherwise unchanged. `park_night.jpg` (Cornellà) and `street_old_town.jpg` (L'Hospitalet) are just outside Barcelona city.
