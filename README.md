# Neuralgram

**An interactive visual lab for learning neural networks.**

Neuralgram is a visual-first learning website. Explore neurons, build network architectures, and inspect how layers connect.

## v0.3 — Network Architecture Explorer

- Minimal module-based homepage.
- Neuron Explorer with selectable input/output neurons, adjustable inputs, and Visual / Math explanations.
- Network Architecture Explorer with editable input neurons, hidden-layer count, neurons per hidden layer, and output neurons.
- Dynamic SVG connections between adjacent layers.
- Animated signal movement, selectable neurons, and a live network summary.
- Ten themes: Neural Dark, Arctic Light, Violet Nebula, Ember Forge, Graphite, Deep Ocean, Sakura, Solarized, Cyber Lime, and Midnight Gold.
- Persistent display preferences: theme, font size, animation intensity, diagram labels, and default explanation mode.
- Responsive layouts for desktop and mobile.

## Live site

https://thunderzyro.github.io/Neuralgram/

Neuron Explorer:
https://thunderzyro.github.io/Neuralgram/#/learn/neuron

Network Architecture:
https://thunderzyro.github.io/Neuralgram/#/learn/architecture

## Run locally

Requires Node.js and npm.

    git clone https://github.com/ThunderZyro/Neuralgram.git
    cd Neuralgram
    npm install
    npm run dev

## Production build

    npm run build
    npm run preview

## Project structure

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
        │   ├── NetworkCanvas.jsx
        │   ├── NeuronDiagram.jsx
        │   └── SettingsPanel.jsx
        ├── context/
        │   └── ThemeContext.jsx
        ├── pages/
        │   ├── HomePage.jsx
        │   ├── NeuronPage.jsx
        │   └── ArchitecturePage.jsx
        └── themes/
            └── themes.js

## Technology

- React 18 and Vite 6
- React Router 6 with HashRouter for GitHub Pages compatibility
- Framer Motion for interface and signal animations
- KaTeX for optional mathematical notation
- lucide-react for icons
- CSS custom properties for the ten-theme system

## Roadmap

1. v0.4 — Forward propagation simulator.
2. v0.5 — Editable inputs, weights, and bias with live calculations.
3. v0.6 — Activation-function explorer.
4. v0.7 — Loss and gradient descent visualizer.
5. v0.8 — Backpropagation animation.
6. v0.9 — Training playground.
7. v1.0 — Reinforcement learning introduction and agent playground.

These are planned milestones, not completed features. See AI_CONTEXT.txt for project status and development rules.

## License

No license has been selected yet.
