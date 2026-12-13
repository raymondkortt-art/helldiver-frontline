# DESIGN.md — Helldiver_Frontline

## Visual Direction
- **Style:** Carbot-style chibi 2D cel-shaded sprites (thick dark ink outlines, expressive characters) paired with Super Earth Tactical HUD (matching *Helldiver Go!*).
- **Layout:** Portrait mobile-first (`max-width: 440px`, `100dvh`), with a horizontal-scroll battlefield (`10–14` cells wide) and interactive **Radar Minimap** directly above the arena.
- **Tactical Clarity:**
  - Highlighted yellow/cyan deployable cells during Player Phase.
  - Dashed gold **Midfield Line** separating the Wall-to-Midfield Sentry/Building zone from Enemy territory.
  - Cross-lane firing range overlay when inspecting any unit.
  - Air-layer hover offset + shadow + `AIR` tag so `1 Ground + 1 Air` units read cleanly in the same cell.

## Color Tokens (`css/style.css`)
- `--bg-void`: `#0b0d10`
- `--bg-chassis`: `#151921`
- `--bg-panel`: `#1d232e`
- `--se-yellow`: `#ffe81f` (Super Earth accent, active selections, `END TURN`)
- `--se-amber`: `#ff9e1b` (Explosions, cooldowns)
- `--se-red`: `#ff3b3b` (Enemy HP, Orbital 500KG strike, danger)
- `--se-green`: `#38e54d` (Friendly HP, Samples, Econ upgrades)
- `--se-cyan`: `#2de2e6` (Air layer, Snipers, Field Promotions, Range highlights)
