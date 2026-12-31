import { Route, Routes } from "react-router-dom";
import Header from "./components/Header.jsx";
import SettingsPanel from "./components/SettingsPanel.jsx";
import HomePage from "./pages/HomePage.jsx";
import NeuronPage from "./pages/NeuronPage.jsx";
import ArchitecturePage from "./pages/ArchitecturePage.jsx";

export default function App() {
  return (
    <div className="app-shell" id="top">
      <Header />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/learn/neuron" element={<NeuronPage />} />
        <Route path="/learn/architecture" element={<ArchitecturePage />} />
        <Route path="*" element={<HomePage />} />
      </Routes>
      <SettingsPanel />
    </div>
  );
}