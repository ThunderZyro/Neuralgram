import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Route, Routes, useLocation } from "react-router-dom";
import { useThemeSettings } from "../context/ThemeContext.jsx";
import HomePage from "../pages/HomePage.jsx";
import NeuronPage from "../pages/NeuronPage.jsx";
import ArchitecturePage from "../pages/ArchitecturePage.jsx";
import ForwardPassPage from "../pages/ForwardPassPage.jsx";
import TokenizersPage from "../pages/TokenizersPage.jsx";
import TrainingPage from "../pages/TrainingPage.jsx";
import BackpropagationPage from "../pages/BackpropagationPage.jsx";
import ReinforcementLearningPage from "../pages/ReinforcementLearningPage.jsx";
import AboutPage from "../pages/AboutPage.jsx";
import FeedbackPage from "../pages/FeedbackPage.jsx";
import TransformerPage from "../pages/TransformerPage.jsx";
import StudioPage from "../pages/StudioPage.jsx";

const PRESETS = {
  fade: {
    initial: { opacity: 0 },
    animate: { opacity: 1 },
    exit: { opacity: 0 },
  },
  slide: {
    initial: { opacity: 0, x: 22 },
    animate: { opacity: 1, x: 0 },
    exit: { opacity: 0, x: -14 },
  },
  scale: {
    initial: { opacity: 0, scale: 0.985 },
    animate: { opacity: 1, scale: 1 },
    exit: { opacity: 0, scale: 0.992 },
  },
  spring: {
    initial: { opacity: 0, y: 10, scale: 0.99 },
    animate: { opacity: 1, y: 0, scale: 1 },
    exit: { opacity: 0, y: -6, scale: 0.995 },
  },
};

export default function RouteTransitions() {
  const location = useLocation();
  const prefersReducedMotion = useReducedMotion();
  const { settings } = useThemeSettings();
  const enabled = settings.pageTransitions &&
    settings.animationIntensity !== "reduced" &&
    !prefersReducedMotion;
  const preset = PRESETS[settings.motionStyle] || PRESETS.fade;
  const duration = settings.animationSpeed === "slow" ? 0.36 :
    settings.animationSpeed === "fast" ? 0.12 : 0.22;
  const transition = settings.motionStyle === "spring"
    ? { type: "spring", stiffness: 250, damping: 28, mass: 0.8 }
    : { duration, ease: [0.22, 1, 0.36, 1] };

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={location.pathname}
        initial={enabled ? preset.initial : false}
        animate={preset.animate}
        exit={enabled ? preset.exit : { opacity: 1 }}
        transition={enabled ? transition : { duration: 0 }}
      >
        <Routes location={location}>
          <Route path="/" element={<HomePage />} />
          <Route path="/learn/neuron" element={<NeuronPage />} />
          <Route path="/learn/architecture" element={<ArchitecturePage />} />
          <Route path="/learn/forward-pass" element={<ForwardPassPage />} />
          <Route path="/learn/tokenizers" element={<TokenizersPage />} />
          <Route path="/learn/training" element={<TrainingPage />} />
          <Route path="/learn/backpropagation" element={<BackpropagationPage />} />
          <Route path="/learn/reinforcement-learning" element={<ReinforcementLearningPage />} />
          <Route path="/learn/transformer" element={<TransformerPage />} />
          <Route path="/studio" element={<StudioPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/feedback" element={<FeedbackPage />} />
          <Route path="*" element={<HomePage />} />
        </Routes>
      </motion.div>
    </AnimatePresence>
  );
}
