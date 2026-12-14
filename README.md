# NecroMerger Level-up Guide

A phone-first web app that shows what unlocks next in NecroMerger, based on your
Devourer level, run max and craving bonus. Works offline once opened.

## Put it on GitHub Pages
1. Create a repository, for example `necromerger-level-up-guide`.
2. Upload every file in this folder to the root of the repository.
3. In **Settings → Pages**, choose **Deploy from a branch**, then `main` and `/ (root)`.
4. After a minute or two, open `https://<your-username>.github.io/<repository>/`.

## Install on a phone
- Android (Chrome): menu, then **Add to Home screen** or **Install app**.
- iPhone (Safari): Share, then **Add to Home Screen**.

## Files
| File | What it holds |
|---|---|
| `index.html`, `style.css`, `app.js` | The app |
| `data.js` | Level rewards, cravings, feats and Forgotten Minions |
| `sprites.js`, `art-*.png`, `*.woff2` | Game images, frames and fonts |
| `sw.js`, `manifest.webmanifest`, icons | Offline use and installing |

When you change a file, raise `VERSION` in `sw.js` so phones fetch the new copy.
Open the app twice to see an update.

## Credits
Fan-made and not affiliated with the makers of NecroMerger. Data, images, frame
artwork and the NecroText font come from the NecroMerger Wiki; the game and its
art belong to their owners. Nunito is used under the SIL Open Font License.
