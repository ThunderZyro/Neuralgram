# Neuralgram

**An interactive visual lab for learning neural networks.**

Neuralgram makes neural networks easier to understand by pairing animated diagrams and plain-language explanations with optional mathematical views.

## v0.1 — The Neuron Explorer

The first release includes:

- An animated SVG diagram showing input neurons, connections, and an output neuron.
- A slider that changes the number of input neurons (1–3).
- **Visual mode:** simple explanations using circles, lines, and signals.
- **Math mode:** the weighted-sum equation and the neuron's output.
- A dark interface with Space Grotesk and JetBrains Mono typography.
- Responsive layouts for desktop and mobile.

## Run locally

You need Node.js and npm installed.

1. Clone the repository: `git clone https://github.com/ThunderZyro/Neuralgram.git`
2. Enter the folder: `cd Neuralgram`
3. Install dependencies: `npm install`
4. Start the dev server: `npm run dev`

Vite will print a local development URL in the terminal.

## Live site

Once the GitHub Pages workflow completes, visit **https://thunderzyro.github.io/Neuralgram/**.

## Deployment

The repository deploys automatically to GitHub Pages whenever a commit is pushed to `main`. The workflow builds the Vite app and publishes the `dist/` directory. GitHub Pages must be enabled for the repository with **GitHub Actions** as the build and deployment source.

## Build

Run `npm run build` to create a production build, then `npm run preview` to preview it locally.

## Project structure

- `index.html` — HTML entry point
- `package.json` — dependencies and scripts
- `src/App.jsx` — main interface and explanation modes
- `src/main.jsx` — React entry point
- `src/styles.css` — visual design and responsive styling
- `src/components/NeuronDiagram.jsx` — animated, interactive SVG diagram
- `.gitignore` — generated and local files to ignore

## Design direction

- Dark navy interface with cyan and teal highlights.
- Space Grotesk for interface text.
- JetBrains Mono for technical labels.
- SVG diagrams are drawn in code so they can be interactive.
- New lessons, visuals, equations, and supplied images will be proposed for review before they are added.

## Roadmap

The following topics are planned, not yet implemented:

1. Neurons, inputs, weights, bias, and activation.
2. Input, hidden, and output layers.
3. Forward propagation.
4. Activation functions.
5. Loss functions.
6. Backpropagation.
7. Gradient descent.
8. Reinforcement learning connections.

## License

No license has been selected yet.