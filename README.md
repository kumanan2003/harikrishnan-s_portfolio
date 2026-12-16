# Hari Krishna S — BIM Architect

A static portfolio with a cinematic opening sequence, an interactive villa model, project credits and a professional profile. The viewer supports rotation, zoom, an exploded view and blueprint mode. It uses WebGL 2 when available and a canvas renderer otherwise.

## Publish on GitHub Pages

1. Create a dedicated repository. The suggested name is `hari-krishna-portfolio`. On GitHub Free, select **Public**. Everyone can see the source and published contact details, so review them before publishing.
2. Upload the contents of this folder and commit to `main`. Keep `index.html` in the repository root and preserve the `assets` directory. Do not upload the ZIP itself.
3. Open **Settings → Pages**. Under **Build and deployment**, choose **Deploy from a branch**, then **main** and **/(root)**. Select **Save**.
4. Open **Visit site** when GitHub finishes publishing. Further commits to `main` update the website.

[GitHub Pages publishing instructions](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## Preview on your computer

Run this command from the folder containing `index.html` using Python 3.

```sh
python -m http.server 8000 --bind 127.0.0.1
```

Open [the local site](http://127.0.0.1:8000/) in a browser. The separate JavaScript modules require an HTTP server. No npm installation or build step is needed.

## Edit the portfolio

| File | Contents |
| --- | --- |
| `index.html` | Introduction, project credits, profile, experience, email and LinkedIn links |
| `style.css` | Colour palettes, Outfit typography, transitions and responsive layout |
| `app.js` | Project details, intro timing, interaction controls and navigation |
| `building.js` | Parametric building and landscape geometry |
| `render.js` | WebGL shaders and software renderer |
| `mark.svg` | HK monogram |
| `assets/` | WebP illustrations, local Outfit font and its licence |

The villa model and AI-generated architectural images are illustrative concepts. The listed projects describe professional credits. Replace illustrations only with work approved for publication and update the captions and alternative text accordingly.
