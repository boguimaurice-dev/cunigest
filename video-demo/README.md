# Vidéo démo CuniGest

Vidéo de présentation verticale (portrait), en français, générée entièrement en local.

- **Fichier final** : `video-demo/cunigest-demo.mp4`
- **Format** : MP4 H.264 High, `yuv420p`, 1080×1920, 30 i/s, 39,2 s, `faststart` (moov avant mdat), **voix off française + musique de fond** (AAC 48 kHz stéréo, −15 LUFS) — compatible WhatsApp, TikTok, etc.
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

## Voix off et musique (ajoutées le 29/12/2026)

Le générateur `generate_video.py` produit une vidéo muette. La bande-son est ajoutée en une
passe ffmpeg par-dessus le MP4 (copie de flux vidéo) :

1. **Voix off** : Kokoro-82M local (`tools/kokoro`, voix `ff_siwis`, 24 kHz mono), une phrase
   par scène, calée sur le début de la scène (+0,15 s), vitesse ajustée pour tenir dans le
   créneau de la scène.
2. **Musique** : `music_bed.py` de la compétence `narrated-video` (marimba + basse + shaker),
   39,2 s, volume 0,20, fondu de sortie 1,6 s.
3. **Mix** : `adelay` par piste → `amix` voix → `amix` musique →
   `loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000,aformat=channel_layouts=stereo`,
   sortie AAC 160 kbit/s 48 kHz stéréo, `-c:v copy`.

| Scène | Texte de la voix off |
| ----- | -------------------- |
| 1 | « CuniGest : l’app de votre élevage de lapins. » |
| 2 | « Le tableau de bord résume l’effectif, les alertes et les revenus. » |
| 3 | « Chaque animal a sa fiche : race, âge, poids, clapier. » |
| 4 | « Saillies, gestation, mises bas et sevrages. » |
| 5 | « Traitements, vaccinations, coûts et délais d’attente. » |
| 6 | « Stocks d’aliments, seuils d’alerte et ration quotidienne. » |
| 7 | « Recettes, dépenses, résultat net et trésorerie. » |
| 8 | « Et un assistant vocal qui répond avec vos chiffres, même hors ligne. » |
| 9 | « Installez CuniGest sur votre téléphone. Gratuit au départ, vos données restent chez vous. » |

Contrôle : `ffprobe` (aac, 48000 Hz, 2 canaux, durée 39,2 s), `volumedetect`
(mean −18 dB, max −4 dB), aucun silence > 0,8 s, `ebur128` ≈ −15 LUFS.
La version muette d’origine est conservée hors dépôt dans
`%LOCALAPPDATA%\hermes\cache\scratch\cuni_vo\cunigest-demo-muet.mp4`.
