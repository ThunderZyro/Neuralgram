import { useMemo, useState } from "react";
import { Binary, Braces, CaseSensitive, Copy, FileText, Hash, RotateCcw } from "lucide-react";
import { tokenizeText, DEFAULT_TOKENIZER_TEXT, DEFAULT_TOKEN_VOCABULARY } from "../utils/tokenizer.js";

const MODE_OPTIONS = [
  { id: "word", label: "Word", icon: FileText, description: "Words and punctuation become separate tokens." },
  { id: "character", label: "Character", icon: CaseSensitive, description: "Every Unicode character becomes its own token." },
  { id: "subword", label: "Custom subword", icon: Binary, description: "Greedy longest-match using your editable vocabulary." },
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

  const vocabulary = useMemo(() => vocabularyText.split(/\r?\n/).filter((entry) => entry.length > 0), [vocabularyText]);
  const result = useMemo(() => tokenizeText(text, {
    mode,
    vocabulary,
    addBos,
    addEos,
    bosToken,
    eosToken,
    unknownToken,
    unknownFallback,
    startId,
  }), [text, mode, vocabulary, addBos, addEos, bosToken, eosToken, unknownToken, unknownFallback, startId]);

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
  };

  const copyIds = async () => {
    const ids = result.tokens.map((piece) => piece.id).join(", ");
    try {
      await navigator.clipboard.writeText(ids);
    } catch {
      // Clipboard access may be unavailable on an insecure origin; the IDs remain visible.
    }
  };

  const selectedMode = MODE_OPTIONS.find((item) => item.id === mode);

  return (
    <main className="main-content workspace-page tokenizer-page">
      <div className="page-heading">
        <div>
          <span className="eyebrow"><span className="eyebrow-line" /> MODULE 04 · LANGUAGE MODELS</span>
          <h1>Token<span>izers.</span></h1>
          <p>See how text becomes tokens, then turns into numbers a model can read.</p>
        </div>
        <span className="version-chip">V0.6</span>
      </div>

      <section className="tokenizer-intro-grid">
        <article className="tokenizer-explain-card">
          <span className="panel-label">01 / SPLIT TEXT</span>
          <h2>A model doesn't read a sentence like you do.</h2>
          <p>A tokenizer breaks text into smaller pieces called <strong>tokens</strong>. A token can be a word, part of a word, a character, or punctuation.</p>
        </article>
        <article className="tokenizer-explain-card">
          <span className="panel-label">02 / GIVE TOKENS IDS</span>
          <h2>Every token gets a number.</h2>
          <p>The tokenizer maps each token to a <strong>token ID</strong>. A language model works with these numbers rather than raw text.</p>
        </article>
      </section>

      <section className="tokenizer-workbench">
        <div className="tokenizer-section-heading">
          <div><span className="panel-label">TOKENIZER PLAYGROUND</span><h2>Try it yourself</h2></div>
          <button type="button" className="reset-button tokenizer-reset" onClick={reset}><RotateCcw size={14} /> Reset playground</button>
        </div>

        <label className="tokenizer-text-label">
          <span>Your text</span>
          <textarea value={text} maxLength={1200} onChange={(event) => setText(event.currentTarget.value)} placeholder="Write something to tokenize..." />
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
                <span>{option.description}</span>
              </button>
            );
          })}
        </div>

        {mode === "subword" && (
          <section className="tokenizer-settings-panel">
            <div className="tokenizer-settings-heading"><div><span className="panel-label">CUSTOM VOCABULARY</span><h3>Choose what the tokenizer knows</h3></div><span>{vocabulary.length} entries</span></div>
            <p>One token per line. Longer matches are chosen first. Spaces at the beginning or end of an entry are part of that token.</p>
            <textarea className="tokenizer-vocabulary-input" value={vocabularyText} onChange={(event) => setVocabularyText(event.currentTarget.value)} spellCheck="false" aria-label="Custom vocabulary, one token per line" />
            <label className="tokenizer-select-field">
              <span>What happens when no vocabulary token matches?</span>
              <select value={unknownFallback} onChange={(event) => setUnknownFallback(event.currentTarget.value)}>
                <option value="character">Fall back to individual characters</option>
                <option value="unknown">Replace unmatched text with the unknown token</option>
              </select>
            </label>
          </section>
        )}

        <section className="tokenizer-settings-panel">
          <div className="tokenizer-settings-heading"><div><span className="panel-label">TOKEN CONFIGURATION</span><h3>Customize token IDs and markers</h3></div><Braces size={17} /></div>
          <div className="tokenizer-config-grid">
            <label className="tokenizer-field">
              <span>Starting token ID</span>
              <input type="number" min="0" max="999999" value={startId} onChange={(event) => setStartId(event.currentTarget.value)} />
            </label>
            <SettingField label="Beginning marker" value={bosToken} onChange={setBosToken} placeholder="[BOS]" />
            <SettingField label="Ending marker" value={eosToken} onChange={setEosToken} placeholder="[EOS]" />
            {mode === "subword" && <SettingField label="Unknown marker" value={unknownToken} onChange={setUnknownToken} placeholder="[UNK]" />}
          </div>
          <div className="tokenizer-toggle-row">
            <label><input type="checkbox" checked={addBos} onChange={(event) => setAddBos(event.currentTarget.checked)} /><span>Add beginning token (BOS)</span></label>
            <label><input type="checkbox" checked={addEos} onChange={(event) => setAddEos(event.currentTarget.checked)} /><span>Add ending token (EOS)</span></label>
          </div>
        </section>

        <section className="tokenizer-output-panel">
          <div className="tokenizer-settings-heading">
            <div><span className="panel-label">TOKEN OUTPUT</span><h3>{selectedMode?.label} tokenization</h3></div>
            <span className="tokenizer-live-label"><i /> LIVE</span>
          </div>
          <p className="tokenizer-mode-description">{selectedMode?.description}</p>
          <div className="tokenizer-stats">
            <div><strong>{result.characterCount}</strong><span>Characters</span></div>
            <div><strong>{result.tokenCount}</strong><span>Tokens</span></div>
            <div><strong>{result.uniqueTokenCount}</strong><span>Unique tokens</span></div>
            <div><strong>{result.vocabularySize}</strong><span>Vocabulary entries</span></div>
          </div>

          {result.tokens.length > 0 ? (
            <div className="tokenizer-token-grid">
              {result.tokens.map((piece, index) => <TokenChip key={index} piece={piece} index={index} />)}
            </div>
          ) : (
            <div className="tokenizer-empty-state">Type text above to see its tokens.</div>
          )}

          <div className="tokenizer-id-output">
            <div><Hash size={14} /><span>Token ID sequence</span></div>
            <code>{result.tokens.map((piece) => piece.id).join(", ") || "—"}</code>
            <button type="button" className="copy-ids-button" onClick={copyIds} disabled={result.tokens.length === 0}><Copy size={13} /> Copy IDs</button>
          </div>
          {result.tokens.some((piece) => piece.kind === "unknown") && (
            <p className="tokenizer-warning">Unknown-token replacement changes the visible token sequence. The original unmatched text is retained in this teaching demo's decode preview.</p>
          )}
        </section>
      </section>

      <section className="tokenizer-learning-grid">
        <article className="tokenizer-explain-card">
          <span className="panel-label">WHY SUBWORDS?</span>
          <h2>One word can become multiple tokens.</h2>
          <p>A model's vocabulary cannot contain every possible word. Subword tokenizers can reuse smaller pieces to handle unfamiliar words and spelling variations.</p>
        </article>
        <article className="tokenizer-explain-card">
          <span className="panel-label">IMPORTANT DISTINCTION</span>
          <h2>Token IDs are not meanings.</h2>
          <p>An ID is just a label for a vocabulary entry. The model learns useful patterns from token sequences during training.</p>
        </article>
      </section>

      <p className="tokenizer-disclaimer">This is an educational tokenizer simulator. Its custom subword mode uses greedy longest-match, not the exact BPE or Unigram algorithm used by production language models.</p>

      <footer className="footer">
        <span className="footer-brand">NEURALGRAM / TOKENIZERS</span>
        <span>Text → Tokens → Token IDs</span>
        <span>{result.tokenCount} tokens generated</span>
      </footer>
    </main>
  );
}
