import { useEffect, useMemo, useState } from "react";
import { Binary, CaseSensitive, Copy, FileText, Hash, RotateCcw } from "lucide-react";
import { tokenizeText, DEFAULT_TOKENIZER_TEXT, DEFAULT_TOKEN_VOCABULARY } from "../utils/tokenizer.js";
import NerdModePanel from "../components/NerdModePanel.jsx";
import { useThemeSettings } from "../context/ThemeContext.jsx";

const MODE_OPTIONS = [
  { id: "word", label: "Word", icon: FileText, description: "Words, spaces and punctuation." },
  { id: "character", label: "Character", icon: CaseSensitive, description: "One Unicode grapheme per token." },
  { id: "subword", label: "Custom subword", icon: Binary, description: "Longest match from your vocabulary." },
];

function TokenChip({ piece, index }) {
  return (
    <div className={"token-chip " + piece.kind} title={piece.original ? "Original text: " + piece.original : piece.kind}>
      <span className="token-chip-index">{index + 1}</span>
      <strong>{piece.token.replaceAll(" ", "·").replaceAll("\n", "↵").replaceAll("\t", "⇥")}</strong>
      <span className="token-chip-id">ID {piece.id}</span>
    </div>
  );
}

function SettingField({ label, value, onChange, placeholder }) {
  return (
    <label className="tokenizer-field">
      <span>{label}</span>
      <input value={value} onChange={(event) => onChange(event.currentTarget.value)} placeholder={placeholder} />
    </label>
  );
}

export default function TokenizersPage() {
  const { settings } = useThemeSettings();
  const [text, setText] = useState(DEFAULT_TOKENIZER_TEXT);
  const [mode, setMode] = useState("subword");
  const [vocabularyText, setVocabularyText] = useState(DEFAULT_TOKEN_VOCABULARY.join("\n"));
  const [addBos, setAddBos] = useState(false);
  const [addEos, setAddEos] = useState(false);
  const [bosToken, setBosToken] = useState("[BOS]");
  const [eosToken, setEosToken] = useState("[EOS]");
  const [unknownToken, setUnknownToken] = useState("[UNK]");
  const [unknownFallback, setUnknownFallback] = useState("character");
  const [startId, setStartId] = useState("0");
  const [copyStatus, setCopyStatus] = useState("");

  const vocabulary = useMemo(() => vocabularyText.split(/\r?\n/).filter((entry) => entry.length > 0), [vocabularyText]);
  const result = useMemo(() => tokenizeText(text, {
    mode, vocabulary, addBos, addEos, bosToken, eosToken, unknownToken, unknownFallback, startId,
  }), [text, mode, vocabulary, addBos, addEos, bosToken, eosToken, unknownToken, unknownFallback, startId]);

  useEffect(() => {
    setCopyStatus("");
  }, [result]);

  const reset = () => {
    setText(DEFAULT_TOKENIZER_TEXT);
    setMode("subword");
    setVocabularyText(DEFAULT_TOKEN_VOCABULARY.join("\n"));
    setAddBos(false);
    setAddEos(false);
    setBosToken("[BOS]");
    setEosToken("[EOS]");
    setUnknownToken("[UNK]");
    setUnknownFallback("character");
    setStartId("0");
    setCopyStatus("");
  };

  const copyIds = async () => {
    if (!result.tokens.length) return;
    const ids = result.tokens.map((piece) => piece.id).join(", ");
    try {
      if (typeof navigator === "undefined" || !navigator.clipboard?.writeText) {
        throw new Error("Clipboard access is unavailable.");
      }
      await navigator.clipboard.writeText(ids);
      setCopyStatus("Copied");
    } catch {
      setCopyStatus("Clipboard unavailable");
    }
  };

  const selectedMode = MODE_OPTIONS.find((item) => item.id === mode);

  return (
    <main id="main-content" tabIndex={-1} className="main-content workspace-page tokenizer-page">
      <div className="page-heading">
        <div>
          <h1 className="selectable-text">{settings.nerdMode ? <>Lexical <span>Segmentation.</span></> : <>Tokenizers<span>.</span></>}</h1>
          {settings.showExplanations && <p>Text becomes tokens; token IDs turn those pieces into numbers models can process.</p>}
        </div>
      </div>

      <section className="tokenizer-workbench">
        <div className="tokenizer-section-heading">
          <h2>{settings.nerdMode ? "Source Sequence" : "Input"}</h2>
          <button type="button" className="reset-button tokenizer-reset" onClick={reset}><RotateCcw size={14} /> Reset</button>
        </div>

        <label className="tokenizer-text-label">
          <span>{settings.nerdMode ? "Input string s" : "Text"}</span>
          <textarea value={text} maxLength={1200} onChange={(event) => setText(event.currentTarget.value)} placeholder="Type text..." />
        </label>

        <div className="tokenizer-mode-grid" role="group" aria-label="Tokenizer strategy">
          {MODE_OPTIONS.map((option) => {
            const Icon = option.icon;
            return (
              <button
                type="button"
                key={option.id}
                className={mode === option.id ? "tokenizer-mode-card active" : "tokenizer-mode-card"}
                onClick={() => setMode(option.id)}
                aria-pressed={mode === option.id}
              >
                <Icon size={17} />
                <strong>{option.label}</strong>
                {settings.showExplanations && <span>{option.description}</span>}
              </button>
            );
          })}
        </div>

        <section className="tokenizer-output-panel">
          <div className="tokenizer-settings-heading">
            <h3>{selectedMode?.label} tokens</h3>
            <span className="tokenizer-live-label"><i /> LIVE</span>
          </div>
          <div className="tokenizer-stats">
            <div><strong>{result.characterCount}</strong><span>Characters</span></div>
            <div><strong>{result.tokenCount}</strong><span>Tokens</span></div>
            <div><strong>{result.uniqueTokenCount}</strong><span>Unique</span></div>
            <div><strong>{result.vocabularySize}</strong><span>Vocabulary</span></div>
          </div>

          {result.tokens.length > 0 ? (
            <div className="tokenizer-token-grid">
              {result.tokens.map((piece, index) => <TokenChip key={index + "-" + piece.id} piece={piece} index={index} />)}
            </div>
          ) : (
            <div className="tokenizer-empty-state">Type text to see tokens.</div>
          )}

          <div className="tokenizer-id-output">
            <div><Hash size={14} /><span>Token IDs</span></div>
            <code>{result.tokens.map((piece) => piece.id).join(", ") || "—"}</code>
            <button type="button" className="copy-ids-button" onClick={copyIds} disabled={result.tokens.length === 0}><Copy size={13} /> Copy</button>
            <span className={"tokenizer-copy-status" + (copyStatus === "Clipboard unavailable" ? " error" : "")} role="status" aria-live="polite">{copyStatus}</span>
          </div>

          <div className="tokenizer-decode-preview">
            <span>Decoded text</span>
            <code>{result.decodedText || "Empty input"}</code>
          </div>

          {result.tokens.some((piece) => piece.kind === "unknown") && (
            <p className="tokenizer-warning">Some text was represented by the unknown token. The original text is preserved in the decoded output.</p>
          )}
        </section>

        <details className="tokenizer-settings-panel tokenizer-advanced">
          <summary><span>Customize tokenizer</span><span>{mode === "subword" ? result.vocabulary.length + " vocabulary entries" : "Token IDs and markers"}</span></summary>
          {mode === "subword" && (
            <div className="tokenizer-advanced-group">
              <label className="tokenizer-text-label">
                <span>Vocabulary · one token per line</span>
                <textarea className="tokenizer-vocabulary-input" value={vocabularyText} onChange={(event) => setVocabularyText(event.currentTarget.value)} spellCheck="false" />
              </label>
              <label className="tokenizer-select-field">
                <span>Unmatched text</span>
                <select value={unknownFallback} onChange={(event) => setUnknownFallback(event.currentTarget.value)}>
                  <option value="character">Split into characters</option>
                  <option value="unknown">Use unknown token</option>
                </select>
              </label>
              {settings.showExplanations && <p>Longest vocabulary entries are matched first. This is greedy matching, not exact BPE or Unigram tokenization.</p>}
            </div>
          )}

          <div className="tokenizer-config-grid">
            <label className="tokenizer-field">
              <span>Starting ID</span>
              <input type="number" min="0" max="999999" value={startId} onChange={(event) => setStartId(event.currentTarget.value)} />
            </label>
            <SettingField label="BOS marker" value={bosToken} onChange={setBosToken} placeholder="[BOS]" />
            <SettingField label="EOS marker" value={eosToken} onChange={setEosToken} placeholder="[EOS]" />
            {mode === "subword" && <SettingField label="Unknown marker" value={unknownToken} onChange={setUnknownToken} placeholder="[UNK]" />}
          </div>
          <div className="tokenizer-toggle-row">
            <label><input type="checkbox" checked={addBos} onChange={(event) => setAddBos(event.currentTarget.checked)} /><span>Add BOS</span></label>
            <label><input type="checkbox" checked={addEos} onChange={(event) => setAddEos(event.currentTarget.checked)} /><span>Add EOS</span></label>
          </div>
        </details>
      </section>

      {settings.showExplanations && (
        <section className="tokenizer-learning-grid">
          <article className="tokenizer-explain-card">
            <h2>Why subwords?</h2>
            <p>A vocabulary can reuse smaller pieces to represent unfamiliar words.</p>
          </article>
          <article className="tokenizer-explain-card">
            <h2>IDs are labels</h2>
            <p>A token ID identifies a vocabulary entry. It does not contain the token's meaning.</p>
          </article>
        </section>
      )}

      {settings.nerdMode && (
        <NerdModePanel
          title="Lexical segmentation, vocabulary projection, and identifierization"
          description="Tokenization is a discrete sequence transformation that maps a character string into an ordered token sequence, after which a vocabulary-indexing function assigns each token a model-facing integer identifier."
        >
          <div className="nerd-equation-grid">
            <div className="nerd-equation-block">
              <span>Sequence decomposition</span>
              <code>T(s) = (t₁, t₂, …, tₘ)</code>
              <p>The present input yields m = {result.tokenCount} emitted tokens across {result.characterCount} grapheme-level character units.</p>
            </div>
            <div className="nerd-equation-block">
              <span>Vocabulary indexing</span>
              <code>ι : V → ℕ₀; &nbsp; tᵢ ↦ idᵢ</code>
              <p>The integer identifier is an index into the vocabulary namespace; it is not a numerical encoding of semantic content.</p>
            </div>
            <div className="nerd-equation-block">
              <span>Subword prefix selection</span>
              <code>tₖ = first longest v ∈ V matching s[k:]</code>
              <p>Custom subword mode orders vocabulary entries by descending grapheme length and greedily consumes the first matching prefix at the current cursor position.</p>
            </div>
            <div className="nerd-equation-block">
              <span>Special-token namespace</span>
              <code>ID(BOS) = {result.specialIds.bos}; ID(EOS) = {result.specialIds.eos}; ID(UNK) = {result.specialIds.unknown}</code>
              <p>Optional boundary markers and the unknown-token fallback occupy reserved identifiers after the active vocabulary's base ID range.</p>
            </div>
          </div>
          <p className="nerd-panel-footnote">This implementation is an educational greedy longest-prefix matcher. It does not learn ranked pair-merges or implement canonical BPE, WordPiece, or Unigram objectives. Character mode uses Unicode grapheme segmentation when Intl.Segmenter is available.</p>
        </NerdModePanel>
      )}

      <p className="tokenizer-disclaimer">Educational greedy-matching demo · not production BPE or Unigram.</p>
    </main>
  );
}
