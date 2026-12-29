# Vidéo démo CuniGest

Vidéo de présentation verticale (portrait), en français, générée entièrement en local.

- **Fichier final** : `video-demo/cunigest-demo.mp4`
- **Format** : MP4 H.264 High, `yuv420p`, 1080×1920, 30 i/s, 39,2 s, `faststart` (moov avant mdat), sans piste audio — compatible WhatsApp, TikTok, etc.
- **Ressources** : uniquement les captures de `docs/screenshots/`, les polices système Windows (`segoeui.ttf`, `segoeuib.ttf`) et des formes dessinées par code. Aucun téléchargement.

## Régénérer la vidéo

Prérequis : Python 3 avec Pillow (`C:\Python314\python.exe`) et `ffmpeg` dans le `PATH`.

Depuis la racine du dépôt :

```powershell
C:\Python314\python.exe video-demo\generate_video.py
```

Le script écrit `video-demo/cunigest-demo.mp4` (environ 2 à 3 minutes de rendu : chaque image est dessinée avec Pillow puis envoyée à ffmpeg via un tube `rawvideo`).

Pour un aperçu rapide sans encoder la vidéo (une image PNG par scène, à 62 % de chaque scène) :

```powershell
C:\Python314\python.exe video-demo\generate_video.py --preview
# images écrites dans %TEMP%\cunigest_preview\scene_XX.png
```

## Vérifier le résultat

```powershell
ffprobe -v error -show_entries format=duration,size:stream=codec_name,profile,width,height,pix_fmt,r_frame_rate,nb_frames -of default=nw=1 video-demo\cunigest-demo.mp4
```

## Scènes (39,2 s au total, fondus enchaînés de 0,4 s)

| # | Début | Durée | Contenu |
| - | ----- | ----- | ------- |
| 1 | 0,0 s | 3,6 s | Intro : logo lapin dessiné par code, « CuniGest », « L’app de gestion de votre élevage de lapins », URL `boguimaurice-dev.github.io/cunigest` |
| 2 | 3,2 s | 5,4 s | Tableau de bord — capture `05-dashboard-mobile.png` dans un cadre de téléphone ; « Effectif, alertes, revenus : tout en un coup d’œil » |
| 3 | 8,2 s | 5,4 s | Élevage — capture `06-animals-mobile.png` ; « Fiches animales : matricule, sexe, race, poids, clapier » |
| 4 | 13,2 s | 4,2 s | Reproduction — capture floutée + carte (cœur) ; « Saillies, gestation, mises bas, sevrages » |
| 5 | 17,0 s | 4,2 s | Santé — capture floutée + carte (croix) ; « Traitements, vaccinations, coûts, délais d’attente » |
| 6 | 20,8 s | 4,2 s | Alimentation — capture floutée + carte (auge) ; « Stocks d’aliments, seuils d’alerte, ration quotidienne » |
| 7 | 24,6 s | 4,2 s | Économie — capture floutée + carte (histogramme et pièce F) ; « Recettes, dépenses, résultat net, trésorerie » |
| 8 | 28,4 s | 5,8 s | Assistant vocal — capture `07-assistant-mobile.png` ; « Un conseiller vocal qui répond avec vos chiffres, même hors ligne » |
| 9 | 33,8 s | 5,4 s | Fin : « Installez CuniGest sur votre téléphone », URL, « Gratuit au départ — vos données restent sur votre appareil » |

## Personnaliser

Tout est dans `video-demo/generate_video.py` :

- `build_scenes()` : ordre, durées, textes et captures de chaque scène ;
- constantes en tête de fichier : palette (`CREAM`, `GREEN`, `DARK`…), `FPS`, `TRANS` (durée des fondus), `URL` ;
- `IntroScene`, `PhoneScene`, `FeatureScene`, `OutroScene` : mise en page et animations ;
- `icon_rabbit`, `icon_heart`, `icon_cross`, `icon_bowl`, `icon_economy`, `icon_check` : icônes vectorielles dessinées avec Pillow.

Le code de l’application n’est pas touché : ce dossier est autonome.
