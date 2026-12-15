# ComfyUI Magik Big Buttons

Big-button UI widgets for [ComfyUI](https://github.com/comfyanonymous/ComfyUI).

Merged from [`comfyui-magik-knob`](https://github.com/IA-gyz/comfyui-magik-knob) and [`comfyui-magik-toggle`](https://github.com/IA-gyz/comfyui-magik-toggle).

## Nodes

- **Magik Big Integer** (`MagikBigIntegerNode`) — a large integer widget rendered as a rotary dial, vertical slider, or horizontal slider, with selectable themes (themes also set the node background) and shapes.
- **Magik Toggle** (`Magik.Toggle`) — a large resizable boolean toggle with customizable on/off colors, style, and text.

## Installation

Clone into ComfyUI's `custom_nodes` directory and restart ComfyUI:

```bash
git clone https://github.com/IA-gyz/comfyui-magik-big-buttons.git
```

## Tests

Backend contract tests (registration, input/output schemas, pass-through
behaviour) plus static frontend consistency guards. No ComfyUI runtime needed:

```bash
python3 tests/test_backend.py
```

## Fonts

The Orbitron font is bundled locally (`js/fonts/`, SIL OFL 1.1 — see
`js/fonts/LICENSE-Orbitron.txt`); no external font requests are made at runtime.

## License

MIT
