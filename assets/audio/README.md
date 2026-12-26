# Audio assets

## SFX: ✅ already added (Kenney "Interface Sounds", CC0)

These 6 files are committed and working. Source pack:
https://kenney.nl/assets/interface-sounds

| File | Kenney source |
|------|---------------|
| `sfx-task-start.ogg`         | `select_001.ogg`       |
| `sfx-question.ogg`           | `question_001.ogg`     |
| `sfx-done.ogg`               | `confirmation_001.ogg` |
| `sfx-error.ogg`              | `error_001.ogg`        |
| `sfx-permission.ogg`         | `bong_001.ogg`         |
| `sfx-permission-resolve.ogg` | `click_001.ogg`        |

To swap any for a different taste, copy another file from the Kenney pack over it (keep the name).

## Ambient loops: ✅ already added (Pixabay, free for commercial use)

- `ambient-farm.m4a`: tropical jungle birds, by Iris/Helen/silvy (`placidplace` on Pixabay)
- `ambient-office.mp3`: office ambience, by `freesound_community` on Pixabay

The player in `packages/web/src/game/SoundSystem.ts` selects the ambient track and task effects. Audio starts muted and loads on demand in the web build.

The single-file demo uses short versions of these recordings in `packages/web/portable/`. When replacing a track, update its offline version too. Each clip uses 24 seconds starting 9 seconds into the recording, a brief fade at each end, and mono AAC at 24 kHz and 40 kbps. The exporter maps the original filenames to those clips and keeps all sound effects intact.
