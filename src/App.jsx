import "./polish.css";
import "./nerd-mode.css";
import Header from "./components/Header.jsx";
import SettingsPanel from "./components/SettingsPanel.jsx";
import RouteTransitions from "./components/RouteTransitions.jsx";

export default function App() {
  return (
    <div className="app-shell" id="top">
      <Header />
      <RouteTransitions />
      <SettingsPanel />
    </div>
  );
}
