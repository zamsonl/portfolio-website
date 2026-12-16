# Zamson Lim · Cybersecurity portfolio

Open `index.html` locally or serve the project root at [localhost](http://127.0.0.1:4173/) with the following command.

```sh
python -m http.server 4173 --bind 127.0.0.1
```

## The sandbox

Select any of the four miniatures to change the specimen and its lighting. These filenames are labels for illustrations. The portfolio contains no executable samples.

| Specimen | Appearance | Direct link parameter |
| --- | --- | --- |
| RAT.dll | Red glass with curved spikes | `?family=rat` |
| ransomware.exe | A violet nucleus with branching tendrils | `?family=ransomware` |
| infostealer.dll | Translucent bell and trailing filaments | `?family=infostealer` |
| spyware.dll | A cluster of eyes surrounded by fangs and tendrils | `?family=spyware` |

Select the case to open the specimen’s notes. The RAT, ransomware and infostealer notes also include simulated event replays. To turn the case, drag it or focus it and press the left and right keys. Home restores the original view. Select a miniature again to reset the angle and repeat its short animation.

The scene uses Three.js geometry, a custom WebGL 2 renderer and local assets. The source lives under `scene/`. The renderer builds the case once and loads each specimen on first use. Rendering pauses when the case is off screen. The introductory animation respects reduced motion. Browsers without WebGL 2 show the corresponding still image.

The bundled script is included. After changing the 3D source, rebuild it from the project root.

```sh
npm install --no-save --package-lock=false three@0.180.0 esbuild@0.25.12
npx esbuild scene/sandbox.js --bundle --format=iife --minify --outfile=assets/sandbox.js
```

For each specimen the `assets/` folder contains a `*-case.webp` fallback and a `*-mini.webp` thumbnail. Update both renders and `share.jpg` when changing the scene. The Three.js licence is in `assets/three-LICENSE.txt`.

## Work and case studies

The homepage opens with the glass case and the Malware lab project selected below it. Select a specimen to open its case study. The red lighting fades when you scroll away or click elsewhere. Select Malware research in the project list to see the blue radar and two investigations.

- `#purple` opens the work section. `#samples` lists the three lab write-ups.
- `#aiqou` opens the VS Code extension audit and `#installer` opens the incident timeline.
- `#case-soc` shows the Palmgold monitoring setup. The dashboards under `demos/` use simulated data.
- `#skills` groups the tools and projects by skill. The links open the relevant case study, screenshot or certificate.

Edit the project templates in `index.html`. The `data-show` attribute points to a template prefixed with `story-`. The monitoring diagram and incident timeline each use a shared template. Update both résumé PDFs together when replacing `assets/Zamson-Lim-Resume.pdf`.

## Credits

Host Grotesk and JetBrains Mono are self-hosted with licences in `assets/fonts/`. The monitoring section uses the [Wazuh logo](https://wazuh.com/uploads/2026/06/wazuh-logo-square.png) and the [Proxmox media kit](https://proxmox.com/en/about/company-details/media-kit).

The [Bionic logo](https://lmstudio.ai/_next/static/media/bionic-logo-dark.441aaef8.png) is from [LM Studio](https://lmstudio.ai/download). The [Bonsai icon](https://cdn.prod.website-files.com/697a3312d33c2cc715ec3899/6a15de500e20bb456743410c_bonsai-icon%20(1).svg) is from [PrismML](https://prismml.com/). The assets are stored locally for offline use.

## Publishing

The canonical URL is [zamsonl.github.io/portfolio-website](https://zamsonl.github.io/portfolio-website/). Preserve the relative paths and `.nojekyll` when serving the project as a static site. If the URL changes, edit the canonical and social metadata in `index.html`.
