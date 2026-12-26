# Zamson Lim · Cybersecurity portfolio

[Open the portfolio](https://zamsonl.github.io/portfolio-website/)

## Lab and case studies

Select Red team, Purple team or Blue team to explore offensive security, malware research and detection engineering. Each view links to the relevant case study. The three processor illustrations are transparent Blender renders. The circuit traces are drawn in the browser.

Scroll through the lab replay to see six check-ins lead to a Wazuh alert. It illustrates a one-minute lab observation. No executable samples or live monitoring are involved. Reduced motion and the footer motion control disable the pinned replay. The same timeline is available in the Malware lab case study.

The four security cases cover the malware lab, a VS Code extension audit, an installer investigation and interactive SOC dashboards. The dashboards use simulated data. Open More projects for the Ezforge application and local AI experiments.

## Site files

Serve the repository root over HTTP. The static site uses HTML, CSS and JavaScript with no build step. The page and case study text live in `index.html`. Styles, interaction code, circuit animation and processor renders are in `edition/`. The screenshots and résumé live in `assets/`. Interactive dashboard demos are in `demos/`.

## Credits

The portfolio uses Inter Tight and IBM Plex Mono with licences in `edition/`. [GSAP ScrollTrigger](https://gsap.com/docs/v3/Plugins/ScrollTrigger/) handles scroll animation.

### Additional assets

Host Grotesk and JetBrains Mono are self-hosted with licences in `assets/fonts/`. The monitoring section uses the [Wazuh logo](https://wazuh.com/uploads/2026/06/wazuh-logo-square.png) and the [Proxmox media kit](https://proxmox.com/en/about/company-details/media-kit).

The [Bionic logo](https://lmstudio.ai/_next/static/media/bionic-logo-dark.441aaef8.png) is from [LM Studio](https://lmstudio.ai/download). The [Bonsai icon](https://cdn.prod.website-files.com/697a3312d33c2cc715ec3899/6a15de500e20bb456743410c_bonsai-icon%20(1).svg) is from [PrismML](https://prismml.com/). The assets are stored locally for offline use.

## Publishing

The canonical URL is [zamsonl.github.io/portfolio-website](https://zamsonl.github.io/portfolio-website/). Preserve the relative paths and `.nojekyll` when serving the project as a static site. If the URL changes, edit the canonical and social metadata in `index.html`.
