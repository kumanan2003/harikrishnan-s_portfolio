# Ar. Hari Krishna S — BIM Architect

[Open the portfolio](https://kumanan2003.github.io/harikrishnan-s_portfolio/)

A static portfolio for a Bengaluru-based architect at AECOM. A 15-second opening assembles the Lake House from an exploded blueprint. Use **Skip intro** to go straight to the model or **Play intro** to watch again. The opening plays once per tab session on a visit to the homepage without a section link.

## Explore the model

The 3D homepage moves through spring, summer, monsoon, autumn and winter automatically. A full cycle takes 40 seconds. Each scene holds for five seconds and blends into the next over three seconds. The seasons are artistic interpretations. The site uses no location services or live weather feeds.

- Drag or press the arrow keys with the model focused to orbit the building. Use the plus and minus keys to zoom and 0 to reset.
- Choose **Exploded** to separate the floors, **Blueprint** for a drafting view or **Render** for a still visualisation. Return to **Model** for the assembled villa.
- Use the pause button to stop the animation, or expand the viewer to see the model full screen. Press Escape to return.
- Reduced motion skips autoplay. Off-screen scenes and hidden tabs suspend rendering. The model uses WebGL 2 with a software fallback.

## Preview locally

Extract the ZIP and open a terminal in the folder containing `index.html`. Run this command with Python 3 installed.

```sh
python -m http.server 8000 --bind 127.0.0.1
```

Open [the local preview](http://127.0.0.1:8000/). JavaScript modules need a web server. No package installation or build step is required.

## Publish and edit

GitHub Pages publishes the root of the `main` branch in [this repository](https://github.com/kumanan2003/harikrishnan-s_portfolio). Keep the assets directory and the empty `.nojekyll` file in place. Upload the extracted files for future updates.

| File | Contents |
| --- | --- |
| `index.html` | Introduction, profile, project credits, experience and contact links |
| `style.css` | Colours, typography, sky lighting and responsive layout |
| `app.js` | Intro camera, motion, viewer controls, project details and navigation |
| `seasons.js` | Seasonal timing, material colours, precipitation, petals and leaves |
| `building.js` | Parametric building and landscape geometry |
| `render.js` | GPU shaders and software rendering |
| `mark.svg` | HK monogram |
| `assets/` | WebP illustrations, local Outfit font and its licence |

The villa and AI-generated images are illustrative concepts. Project descriptions credit professional work with the named firms.
