import { Route, Routes } from "react-router-dom";
import "./polish.css";
import "./nerd-mode.css";
import Header from "./components/Header.jsx";
import SettingsPanel from "./components/SettingsPanel.jsx";
import HomePage from "./pages/HomePage.jsx";
import NeuronPage from "./pages/NeuronPage.jsx";
import ArchitecturePage from "./pages/ArchitecturePage.jsx";
import ForwardPassPage from "./pages/ForwardPassPage.jsx";
import TokenizersPage from "./pages/TokenizersPage.jsx";
import TrainingPage from "./pages/TrainingPage.jsx";
import BackpropagationPage from "./pages/BackpropagationPage.jsx";
import ReinforcementLearningPage from "./pages/ReinforcementLearningPage.jsx";
import AboutPage from "./pages/AboutPage.jsx";
import FeedbackPage from "./pages/FeedbackPage.jsx";
import TransformerPage from "./pages/TransformerPage.jsx";

export default function App() {
  return (
    <div className="app-shell" id="top">
      <Header />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/learn/neuron" element={<NeuronPage />} />
        <Route path="/learn/architecture" element={<ArchitecturePage />} />
        <Route path="/learn/forward-pass" element={<ForwardPassPage />} />
        <Route path="/learn/tokenizers" element={<TokenizersPage />} />
        <Route path="/learn/training" element={<TrainingPage />} />
        <Route path="/learn/backpropagation" element={<BackpropagationPage />} />
        <Route path="/learn/reinforcement-learning" element={<ReinforcementLearningPage />} />
        <Route path="/learn/transformer" element={<TransformerPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/feedback" element={<FeedbackPage />} />
        <Route path="*" element={<HomePage />} />
      </Routes>
      <SettingsPanel />
    </div>
  );
}
