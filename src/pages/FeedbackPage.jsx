import { useEffect, useRef } from "react";
import { ArrowUpRight, MessageCircle } from "lucide-react";
import { useThemeSettings } from "../context/ThemeContext.jsx";

export default function FeedbackPage() {
  const commentsRef = useRef(null);
  const { settings } = useThemeSettings();
  const commentTheme = settings.theme === "arctic-light" ? "github-light" : "github-dark";

  useEffect(() => {
    const container = commentsRef.current;
    if (!container) return;

    const script = document.createElement("script");
    script.src = "https://utteranc.es/client.js";
    script.async = true;
    script.crossOrigin = "anonymous";
    script.setAttribute("repo", "ThunderZyro/Neuralgram");
    script.setAttribute("issue-term", "Neuralgram feedback");
    script.setAttribute("label", "enhancement");
    script.setAttribute("theme", commentTheme);

    container.replaceChildren(script);
    return () => container.replaceChildren();
  }, [commentTheme]);

  return (
    <main id="main-content" tabIndex={-1} className="main-content info-page feedback-page">
      <header className="page-heading info-page-heading">
        <div>
          <div className="eyebrow"><span className="eyebrow-line" /> FEEDBACK</div>
          <h1>Make it <span>better.</span></h1>
          <p>Report a problem, suggest an improvement, or leave a comment.</p>
        </div>
      </header>

      <section className="feedback-context">
        <MessageCircle size={17} />
        <div>
          <strong>Community feedback</strong>
          <p>Comments are public and stored with the project on GitHub. Sign in to GitHub to post.</p>
        </div>
        <a href="https://github.com/ThunderZyro/Neuralgram/issues/new?title=Neuralgram%20feedback" target="_blank" rel="noreferrer" aria-label="Open feedback on GitHub">
          <ArrowUpRight size={15} />
        </a>
      </section>

      <section className="feedback-thread-card" aria-label="Neuralgram comment thread">
        <div className="feedback-thread-heading">
          <div>
            <span className="panel-label">DISCUSSION</span>
            <h2>Comments & improvements</h2>
          </div>
          <span className="feedback-storage-label">GITHUB-BACKED</span>
        </div>
        <div className="utterances-container" ref={commentsRef} />
      </section>

      <footer className="info-footer">
        <a href="https://github.com/ThunderZyro/Neuralgram/issues" target="_blank" rel="noreferrer">
          Browse all feedback <ArrowUpRight size={13} />
        </a>
      </footer>
    </main>
  );
}
