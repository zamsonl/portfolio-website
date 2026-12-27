# Zamson Lim · Cybersecurity portfolio

[Open the portfolio](https://zamsonl.github.io/portfolio-website/)

## Lab and case studies

Select Red team, Purple team or Blue team to explore offensive security, malware research and detection engineering. Each view links to the relevant case study. Drag the processor to turn it. Its four layers separate on scroll and the front indicators light up as each connection arrives.

Scroll through the lab replay or press a timestamp to see six check-ins lead to a Wazuh alert. The replay illustrates a one-minute lab observation. With reduced motion enabled, open the Malware lab case study and select a timestamp or step through the events manually.

The four security cases cover the malware lab, a VS Code extension audit, an installer investigation and interactive SOC dashboards. The dashboards use simulated data. Open More projects for the Ezforge application and local AI experiments.

Use the timeline in the installer investigation to compare the two processes second by second. The extension audit opens into a cutaway of the package. The Palmgold case study covers network, firewall and Windows logs. Click the pass in About to turn it over.

## Site files

Serve the repository root over HTTP. The static site uses HTML, CSS and JavaScript with no build step. The page and case study text live in `index.html`. Styles, interaction code, circuit animation and processor renders are in `edition/`. The screenshots and résumé live in `assets/`. Interactive dashboard demos are in `demos/`.

## Credits

The processor, monitor, extension cutaway, server rack and GPU were modelled in Blender. The live processor uses [Three.js](https://github.com/mrdoob/three.js) r188 for the camera and box geometry. A WebGL 2 shader renders the parts in one instanced draw. The geometry in `edition/processor.bin` has one 16-byte record per part. Seven little-endian signed 16-bit values store the centre, dimensions and bevel radius in units of 1/4096. The last two bytes select the material and layer.

[GSAP ScrollTrigger](https://gsap.com/docs/v3/Plugins/ScrollTrigger/) controls the replay. [Lenis](https://github.com/darkroomengineering/lenis) 1.3.32 runs on the GSAP clock for wheel scrolling on fine-pointer devices. Touch scrolling and dialog scrolling are native. With reduced motion, data saving or no WebGL 2, the site uses still renders. The site includes the licences for Three.js, Lenis, Inter Tight and IBM Plex Mono in `edition/`.

The project scenes and case interactions live in `edition/exhibits.js`. The contact globe uses Canvas 2D and a point map sampled from the traffic demo in `demos/soc-traffic-map.html`. The paths out of Kuala Lumpur are illustrative.

### Additional assets

The six keys use three Blender renders. `deck.webp` holds the chassis. The buttons each show a slice of `trace-on.webp` and `trace-off.webp` so they can light up and move independently.

The Qwen, Ollama and Claude marks come from [Lobe Icons](https://github.com/lobehub/lobe-icons). The Kaggle mark comes from [Devicon](https://github.com/devicons/devicon/tree/master/icons/kaggle). Both MIT licences are included in `edition/`. The [Google Colab logo](https://commons.wikimedia.org/wiki/File:Google_Colaboratory_SVG_Logo.svg) comes from Wikimedia Commons.

Host Grotesk and JetBrains Mono are self-hosted with licences in `assets/fonts/`. The monitoring section uses the [Wazuh logo](https://wazuh.com/uploads/2026/06/wazuh-logo-square.png) and the [Proxmox media kit](https://proxmox.com/en/about/company-details/media-kit).

The [Bionic logo](https://lmstudio.ai/_next/static/media/bionic-logo-dark.441aaef8.png) is from [LM Studio](https://lmstudio.ai/download). The [Bonsai icon](https://cdn.prod.website-files.com/697a3312d33c2cc715ec3899/6a15de500e20bb456743410c_bonsai-icon%20(1).svg) is from [PrismML](https://prismml.com/). The assets are stored locally for offline use.

## Publishing

The canonical URL is [zamsonl.github.io/portfolio-website](https://zamsonl.github.io/portfolio-website/). Preserve the relative paths and `.nojekyll` when serving the project as a static site. If the URL changes, edit the canonical and social metadata in `index.html`.
