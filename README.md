# Neuralgram

**An interactive visual lab for learning neural networks.**

Neuralgram teaches neural networks through animated diagrams, simple explanations, and optional mathematics. The learning approach is visual-first: circles represent neurons, lines represent connections, and animated dots represent signals.

## v0.2 — Learning pages and customization

- Separate home page and neuron lesson page.
- Interactive SVG diagram with 1–5 selectable input neurons and one output neuron.
- Select a neuron to inspect its role.
- Switch between Visual and Math explanations.
- Four themes: Neural Dark, Arctic Light, Violet Nebula, and Ember Forge.
- Bottom-left settings panel shared across pages.
- Persistent theme, font size, animation, diagram-label, and default-explanation preferences.
- Responsive desktop and mobile layouts.
- `AI_CONTEXT.txt` gives future AI assistants the project purpose, current status, architecture, and roadmap.

## Live site

https://thunderzyro.github.io/Neuralgram/

The lesson page is available at:
https://thunderzyro.github.io/Neuralgram/#/learn/neuron

## Run locally

You need Node.js and npm installed.

```bash
git clone https://github.com/ThunderZyro/Neuralgram.git
cd Neuralgram
npm install
npm run dev
```

## Production build

```bash
npm run build
npm run preview
```

## Project structure

```text
Neuralgram/
├── AI_CONTEXT.txt
├── README.md
├── package.json
├── vite.config.js
├── .github/workflows/deploy.yml
└── src/
    ├── App.jsx
    ├── main.jsx
    ├── styles.css
    ├── components/
    │   ├── Header.jsx
    │   ├── NeuronDiagram.jsx
    │   └── SettingsPanel.jsx
    ├── context/
    │   └── ThemeContext.jsx
    ├── pages/
    │   ├── HomePage.jsx
    │   └── NeuronPage.jsx
    └── themes/
        └── themes.js
```

## Technology

- React 18 and Vite 6
- React Router with HashRouter for static hosting compatibility
- Framer Motion for interface and diagram animation
- KaTeX for mathematical notation
- lucide-react for icons
- CSS custom properties for themes
- Space Grotesk and JetBrains Mono typography

## Planned learning roadmap

1. Network architecture: input, hidden, and output layers.
2. Forward propagation.
3. Interactive inputs, weights, and bias.
4. Activation functions.
5. Loss functions.
6. Gradient descent and backpropagation.
7. Training playground.
8. Reinforcement learning.

These are planned topics, not completed features. See `AI_CONTEXT.txt` for the detailed handoff and development rules.

## License

No license has been selected yet.
