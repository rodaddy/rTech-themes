<div align="center">

# rTech Themes for T3 Code

**24 handcrafted themes for [T3 Code](https://t3code.dev) — vivid atmospheric backdrops, translucent glass surfaces, full 61-role palettes, and 4 pure-CSS animated themes.**

[![Live Gallery](https://img.shields.io/badge/Live_Interactive_Gallery-2dd4bf?style=for-the-badge&logo=sparkles&logoColor=black)](https://rodaddy.github.io/rTech-themes/)
[![Themes](https://img.shields.io/badge/themes-24-0e86d4?style=for-the-badge)](themes/)
[![T3 Code](https://img.shields.io/badge/T3_Code-v1_schema-18181b?style=for-the-badge)](https://t3code.dev)
[![License: MIT](https://img.shields.io/badge/license-MIT-22c55e?style=for-the-badge)](LICENSE)
[![GitHub Stars](https://img.shields.io/github/stars/rodaddy/rTech-themes?style=for-the-badge&color=eab308)](https://github.com/rodaddy/rTech-themes/stargazers)

[![Buy Me a Coffee](https://img.shields.io/badge/Buy_Me_a_Coffee-FFDD00?style=for-the-badge&logo=buy-me-a-coffee&logoColor=black)](https://buymeacoffee.com/rodaddy)
[![rTech Consulting](https://img.shields.io/badge/rTech_Consulting-0c8183?style=for-the-badge&logo=globe&logoColor=white)](https://rtech-consulting.com)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-ricardo--a--rojas-0A66C2?style=for-the-badge&logo=linkedin&logoColor=white)](https://linkedin.com/in/ricardo-a-rojas/)

<br/>

<a href="https://rodaddy.github.io/rTech-themes/">
  <img src="assets/preview-banner.svg" alt="rTech Themes for T3 Code — 24 Themes Preview" width="100%" />
</a>

**[Open the Live Interactive Gallery & Customizer →](https://rodaddy.github.io/rTech-themes/)** — preview all 24 themes live, tune animation intensity & chat font size with sliders, and download customized JSON or copy one-line install commands.

</div>

---

## Highlights

- **24 native T3 Code v1 themes:** 20 dark themes and 4 light themes, each mapping all 61 T3 Code color roles (canvas, sidebar, composer, code blocks, search highlights, and terminal).
- **Atmospheric backdrops + glass UI:** vivid radial gradients with translucent glass headers, composers, and message bubbles styled exclusively with T3 Code's stable selectors.
- **4 pure-CSS animated themes:** falling rain (`rtech-city-rain`, `rtech-neon-noir`) and rising ambient particles (`rtech-abyssal-bio`, `rtech-diwali`) built with inline SVG parallax layers — zero JavaScript, zero external network requests, and full `prefers-reduced-motion: reduce` support.
- **One-line install & clean uninstall:** every theme uses the `rtech-*` prefix; the installers overwrite matching pack filenames and `--uninstall` removes only the 24 pack themes (leaving any other custom themes untouched).

---

## Quick Install

### macOS / Linux

Install all 24 themes into `~/.t3/userdata/themes`:

```bash
curl -fsSL https://raw.githubusercontent.com/rodaddy/rTech-themes/main/install.sh | bash
```

Install specific themes only:

```bash
curl -fsSL https://raw.githubusercontent.com/rodaddy/rTech-themes/main/install.sh | \
  bash -s -- --theme rtech-obsidian --theme rtech-diwali
```

### Windows (PowerShell)

```powershell
irm https://raw.githubusercontent.com/rodaddy/rTech-themes/main/install.ps1 | iex
```

### Manual Install / Drag-and-Drop

1. Download any `.json` file from [`themes/`](themes/).
2. Either drop it into your T3 Code themes folder:
   - **macOS / Linux:** `~/.t3/userdata/themes/`
   - **Windows:** `%USERPROFILE%\.t3\userdata\themes\`
   - Or open **Settings -> Appearance -> + Add theme** in T3 Code and import the `.json` file directly.
3. Or publish and activate a single theme via the T3 CLI:
   ```bash
   t3 theme set ./themes/rtech-obsidian.json
   ```

> **Note:** T3 Code loads up to 32 custom themes from `~/.t3/userdata/themes/`. If you already have more than 8 custom themes installed, use `--theme` to pick the ones you want.

---

## Switching Themes

Open **Settings -> Appearance** (or press `Cmd + Opt + A` on macOS / `Ctrl + Alt + A` on Windows/Linux), or use the CLI:

```bash
t3 theme show
t3 theme set rtech-obsidian
t3 theme clear
```

---

## Customizing Opacity, Speed, and Colors

Every theme is a plain JSON file in `~/.t3/userdata/themes/` (or `%USERPROFILE%\.t3\userdata\themes\` on Windows). T3 Code hot-reloads edits immediately — pick whichever workflow fits you best:

1. **Ask your T3 Code agent directly:**
   In any T3 Code thread, tell the agent what you want adjusted — for example:
   - *"Increase the rain opacity in `rtech-neon-noir` to 25% and slow the animation down."*
   - *"Remove the animation from `rtech-diwali` but keep the color palette."*
   - *"Make `rtech-obsidian` slightly darker in the sidebar."*
   T3 Code's agent can edit `~/.t3/userdata/themes/<id>.json` (or call `t3_theme_set`) and you will see the change live.

2. **Use T3 Code's built-in Theme Editor:**
   Press `Cmd + Opt + Shift + T` (macOS) or `Ctrl + Alt + Shift + T` (Windows/Linux), or open **Settings -> Appearance**, to tweak any of the 61 color roles with a live picker and export your copy.

3. **Edit the theme JSON directly:**
   Open `~/.t3/userdata/themes/<theme-id>.json` in any editor:
   - **Animation opacity:** adjust `stroke-opacity='...'` (rain themes) or `fill-opacity='...'` (orb themes) inside the `css` field's inline SVG data URIs.
   - **Animation speed:** change the duration in `animation: rtech-... 13s linear infinite !important;` (higher seconds = slower drift).
   - **Disable motion:** delete the `animation:` line from `css`, or turn on your OS **Reduce Motion** setting.
   - **Colors:** edit any of the 61 roles under `"colors"` (hex `#rrggbb` or `oklch(...)`).

4. **Batch-regenerate from a workbench theme source export:**
   If you maintain a `themes.json` + `themes.css` source export, adjust the opacity, density, or speed constants in [`scripts/generate.mjs`](scripts/generate.mjs), regenerate with `node scripts/generate.mjs <source-dir> themes`, and run `./install.sh` to install the updated JSON files.

---

## Included Themes (24)

| Theme ID | Display Name | Appearance | Canvas | Accent | Style |
| --- | --- | --- | --- | --- | --- |
| `rtech-obsidian` | rTech · Obsidian | dark | `#0a101c` | `#38bdf8` | Slate obsidian & sky |
| `rtech-noir` | rTech · Noir | dark | `#0e0e0e` | `#dc2626` | Monochrome with crimson edge |
| `rtech-genesis` | rTech · Genesis | dark | `#060d1c` | `#0e86d4` | Deep ocean blue & gold |
| `rtech-light` | rTech · Light | light | `#f8fcfc` | `#075c5e` | Crisp teal & warm paper |
| `rtech-space-teal` | rTech · Space · Teal | dark | `#060a0c` | `#2dd4bf` | Deep space teal glow |
| `rtech-space-violet` | rTech · Space · Violet | dark | `#090612` | `#a78bfa` | Deep space violet glow |
| `rtech-space-amber` | rTech · Space · Amber | dark | `#0d0a05` | `#fbbf24` | Deep space amber glow |
| `rtech-space-rose` | rTech · Space · Rose | dark | `#0d0709` | `#fb7185` | Deep space rose glow |
| `rtech-magma` | rTech · Magma | dark | `#0a0201` | `#f97316` | Molten ember backdrop |
| `rtech-bioluminescence` | rTech · Bioluminescence | dark | `#00080e` | `#34d399` | Abyssal emerald & cyan |
| `rtech-abyssal-bio` | rTech · Abyssal Bio (Animated) | dark | `#020b14` | `#06b6d4` | Animated rising bioluminescent orbs |
| `rtech-neon-noir` | rTech · Neon Noir (Animated) | dark | `#090a0f` | `#f43f5e` | Animated cyberpunk neon rain |
| `rtech-city-rain` | rTech · City Rain (Animated) | dark | `#080c14` | `#38bdf8` | Animated slanted city rain |
| `rtech-diwali` | rTech · Diwali (Animated) | dark | `#140904` | `#f59e0b` | Animated rising golden embers |
| `rtech-fall` | rTech · Fall | light | `#faf5ec` | `#c2410c` | Warm autumn parchment |
| `rtech-halloween` | rTech · Halloween | dark | `#100a18` | `#f97316` | Midnight violet & pumpkin |
| `rtech-thanksgiving` | rTech · Thanksgiving | dark | `#160c07` | `#f59e0b` | Harvest amber & cranberry |
| `rtech-christmas` | rTech · Christmas | dark | `#06140d` | `#34d399` | Pine green & crimson |
| `rtech-winter` | rTech · Winter | dark | `#07111e` | `#38bdf8` | Glacial blue & indigo |
| `rtech-ufo-abduction` | rTech · UFO · Abduction | dark | `#05120c` | `#22c55e` | Emerald tractor beam |
| `rtech-ufo-area51` | rTech · UFO · Area 51 | dark | `#060d18` | `#06b6d4` | Classified cyan & violet |
| `rtech-ufo-mothership` | rTech · UFO · Mothership | dark | `#11091a` | `#e879f9` | Magenta & gold horizon |
| `rtech-ufo-roswell` | rTech · UFO · Roswell Noon | light | `#f8f3e8` | `#0284c7` | Desert sky & terracotta |
| `rtech-prairie` | rTech · Prairie | light | `#faf7ef` | `#2050b5` | Classic cream & navy |

---

## Uninstall

### macOS / Linux

```bash
curl -fsSL https://raw.githubusercontent.com/rodaddy/rTech-themes/main/install.sh | \
  bash -s -- --uninstall
```

### Windows (PowerShell)

```powershell
& ([scriptblock]::Create((irm https://raw.githubusercontent.com/rodaddy/rTech-themes/main/install.ps1))) -Uninstall
```

---

## Contributing

Pull requests and new theme ideas are welcome!

- Keep theme IDs lowercase kebab-case (`rtech-<name>.json`, max 48 chars).
- Keep all 61 T3 Code color roles populated and ensure text/accent contrast stays readable.
- Use only T3 Code's stable CSS selectors (`[data-workspace-area="conversation"]`, `[data-settings-page-scroll]`, `[data-slot="sidebar-inner"]`, `[data-chat-header]`, `[data-slot="composer-host"]`, `[data-user-message-bubble]`) and never load external URLs in CSS.

---

## Support & More from rTech

If these themes upgraded your T3 Code setup, a star on GitHub or a coffee goes a long way:

- **Buy Me a Coffee:** [buymeacoffee.com/rodaddy](https://buymeacoffee.com/rodaddy)
- **rTech Consulting:** [rtech-consulting.com](https://rtech-consulting.com)
- **More open-source tools by [@rodaddy](https://github.com/rodaddy):**
  [skippy-persona](https://github.com/rodaddy/skippy-persona) · [mcp2cli](https://github.com/rodaddy/mcp2cli) · [open-brain](https://github.com/rodaddy/open-brain) · [ProxmoxMCP-Plus](https://github.com/rodaddy/ProxmoxMCP-Plus) · [unifi-network-mcp](https://github.com/rodaddy/unifi-network-mcp)

---

## License

MIT — see [LICENSE](LICENSE).
