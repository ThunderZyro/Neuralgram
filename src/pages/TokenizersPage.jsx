import { useEffect, useMemo, useState } from "react";
import {
  Binary,
  CaseSensitive,
  Copy,
  FileText,
  GitMerge,
  Hash,
  RotateCcw,
} from "lucide-react";
import {
  tokenizeText,
  tokenizeWithModel,
  trainBPE,
  trainWordPiece,
  DEFAULT_TOKENIZER_TEXT,
  DEFAULT_TOKEN_VOCABULARY,
} from "../utils/tokenizer.js";
import NerdModePanel from "../components/NerdModePanel.jsx";
import { useThemeSettings } from "../context/ThemeContext.jsx";

const DEFAULT_TRAINING_CORPUS = [
  "Neural networks are cool!",
  "Neural networks learn from data.",
  "Neural models learn patterns from examples.",
  "Networks can learn useful representations.",
].join("\n");

const MODE_OPTIONS = [
  { id: "word", label: "Word", icon: FileText, description: "Words, spaces and punctuation." },
  { id: "character", label: "Character", icon: CaseSensitive, description: "One Unicode grapheme per token." },
  { id: "subword", label: "Custom", icon: Binary, description: "Your own greedy vocabulary." },
  { id: "bpe", label: "BPE", icon: GitMerge, description: "Learn ranked pair merges from a corpus." },
  { id: "wordpiece", label: "WordPiece", icon: Binary, description: "Greedy longest match with ## continuations." },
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

function renderPretokens(tokens) {
  return tokens.map((token) => (/^\s+$/u.test(token) ? token.replaceAll(" ", "·").replaceAll("\n", "↵") : token)).join(" · ");
}

export default function TokenizersPage() {
  const { settings } = useThemeSettings();
  const [text, setText] = useState(DEFAULT_TOKENIZER_TEXT);
  const [mode, setMode] = useState("bpe");
  const [vocabularyText, setVocabularyText] = useState(DEFAULT_TOKEN_VOCABULARY.join("\n"));
  const [trainingCorpus, setTrainingCorpus] = useState(DEFAULT_TRAINING_CORPUS);
  const [maxMerges, setMaxMerges] = useState("24");
  const [targetVocabSize, setTargetVocabSize] = useState("48");
  const [vocabularyOverride, setVocabularyOverride] = useState("");
  const [addBos, setAddBos] = useState(false);
  const [addEos, setAddEos] = useState(false);
  const [bosToken, setBosToken] = useState("[BOS]");
  const [eosToken, setEosToken] = useState("[EOS]");
  const [unknownToken, setUnknownToken] = useState("[UNK]");
  const [unknownFallback, setUnknownFallback] = useState("character");
  const [startId, setStartId] = useState("0");
  const [copyStatus, setCopyStatus] = useState("");

  const vocabulary = useMemo(
    () => vocabularyText.split(/\r?\n/).filter((entry) => entry.length > 0),
    [vocabularyText]
  );
  const bpeModel = useMemo(
    () => trainBPE(trainingCorpus, { maxMerges: maxMerges }),
    [trainingCorpus, maxMerges]
  );
  const wordPieceModel = useMemo(
    () => trainWordPiece(trainingCorpus, { vocabSize: targetVocabSize }),
    [trainingCorpus, targetVocabSize]
  );
  const baseModel = mode === "bpe" ? bpeModel : wordPieceModel;
  const activeModel = useMemo(() => {
    if (mode !== "bpe" && mode !== "wordpiece") return null;
    const editedVocabulary = vocabularyOverride.trim()
      ? [...new Set(vocabularyOverride.split(/\r?\n/).filter((entry) => entry.length > 0))]
      : baseModel.vocabulary;
    return { ...baseModel, vocabulary: editedVocabulary };
  }, [mode, baseModel, vocabularyOverride]);

  const result = useMemo(() => {
    const options = {
      vocabulary,
      addBos,
      addEos,
      bosToken,
      eosToken,
      unknownToken,
      unknownFallback,
      startId,
    };
    if (mode === "bpe" || mode === "wordpiece") {
      return tokenizeWithModel(text, mode, activeModel, options);
    }
    return tokenizeText(text, { ...options, mode });
  }, [
    text,
    mode,
    activeModel,
    vocabulary,
    addBos,
    addEos,
    bosToken,
    eosToken,
    unknownToken,
    unknownFallback,
    startId,
  ]);

  useEffect(() => {
    setCopyStatus("");
  }, [result]);

  const reset = () => {
    setText(DEFAULT_TOKENIZER_TEXT);
    setMode("bpe");
    setVocabularyText(DEFAULT_TOKEN_VOCABULARY.join("\n"));
    setTrainingCorpus(DEFAULT_TRAINING_CORPUS);
    setMaxMerges("24");
    setTargetVocabSize("48");
    setVocabularyOverride("");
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
  const isLearnedMode = mode === "bpe" || mode === "wordpiece";

  return (
    <main id="main-content" tabIndex={-1} className="main-content workspace-page tokenizer-page">
      <div className="page-heading">
        <div>
          <h1 className="selectable-text">{settings.nerdMode ? <>Lexical <span>Segmentation.</span></> : <>Tokenizers<span>.</span></>}</h1>
          {settings.showExplanations && <p>Train a small vocabulary, inspect how tokens are formed, and trace the resulting IDs.</p>}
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

        <div className="tokenizer-mode-grid tokenizer-mode-grid-five" role="group" aria-label="Tokenizer strategy">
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

        {isLearnedMode && activeModel && (
          <section className="tokenizer-training-panel" aria-label="Tokenizer training">
            <div className="tokenizer-settings-heading">
              <h3>{mode === "bpe" ? "BPE training" : "WordPiece training"}</h3>
              <span>{mode === "bpe" ? activeModel.mergeRules.length + " merges" : activeModel.vocabulary.length + " vocabulary entries"}</span>
            </div>
            <label className="tokenizer-text-label">
              <span>Training corpus · local only</span>
              <textarea
                className="tokenizer-corpus-input"
                value={trainingCorpus}
                maxLength={6000}
                onChange={(event) => {
                  setTrainingCorpus(event.currentTarget.value);
                  setVocabularyOverride("");
                }}
                spellCheck="false"
              />
            </label>
            <div className="tokenizer-training-meta">
              <div><span>Pre-tokens</span><code>{activeModel.preTokens.length}</code></div>
              <div><span>Vocabulary</span><code>{activeModel.vocabulary.length}</code></div>
              {mode === "bpe"
                ? <div><span>Learned merges</span><code>{activeModel.mergeCount}</code></div>
                : <div><span>Candidate pieces</span><code>{activeModel.candidates.length}</code></div>}
            </div>
            <div className="tokenizer-pretoken-preview">
              <span>Pre-tokenization</span>
              <code>{renderPretokens(activeModel.preTokens) || "—"}</code>
            </div>
            <details className="tokenizer-vocabulary-editor">
              <summary>
                <span>Edit trained vocabulary</span>
                <span>{activeModel.vocabulary.length} entries</span>
              </summary>
              <label className="tokenizer-text-label">
                <span>One token per line · {mode === "wordpiece" ? "## marks continuation pieces" : "BPE token strings"}</span>
                <textarea
                  className="tokenizer-vocabulary-input"
                  value={vocabularyOverride || baseModel.vocabulary.join("\n")}
                  onChange={(event) => setVocabularyOverride(event.currentTarget.value)}
                  spellCheck="false"
                />
              </label>
              <button type="button" className="tokenizer-inline-button" onClick={() => setVocabularyOverride("")}>Restore trained vocabulary</button>
            </details>
            <div className="tokenizer-training-trace">
              <div className="tokenizer-trace-heading">
                <span>{mode === "bpe" ? "Merge sequence" : "Top vocabulary candidates"}</span>
                <span>{mode === "bpe" ? "Rank · pair · frequency" : "Rank · token · score"}</span>
              </div>
              {mode === "bpe" ? (
                activeModel.steps.length ? (
                  <ol>
                    {activeModel.steps.slice(0, 24).map((step) => (
                      <li key={step.rank}>
                        <span>{step.rank}</span>
                        <code>{step.left} + {step.right} → {step.token}</code>
                        <small>×{step.frequency}</small>
                      </li>
                    ))}
                  </ol>
                ) : <p className="tokenizer-trace-empty">No repeated pairs were available to merge. Add repeated words to the corpus.</p>
              ) : (
                activeModel.trainingSteps.length ? (
                  <ol>
                    {activeModel.trainingSteps.slice(0, 20).map((step) => (
                      <li key={step.rank}>
                        <span>{step.rank}</span>
                        <code>{step.token}</code>
                        <small>freq {step.frequency} · {step.score}</small>
                      </li>
                    ))}
                  </ol>
                ) : <p className="tokenizer-trace-empty">The corpus did not produce additional subword candidates.</p>
              )}
            </div>
            {settings.showExplanations && (
              <p className="tokenizer-method-note">
                {mode === "bpe"
                  ? "BPE starts with grapheme symbols, repeatedly merges the most frequent adjacent pair, then applies those merges in learned rank order."
                  : "WordPiece training ranks corpus substrings for this teaching demo. Encoding uses greedy longest-match lookup; continuation pieces begin with ##. A word with no complete segmentation becomes [UNK]."}
              </p>
            )}
          </section>
        )}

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
            <p className="tokenizer-warning">Unmatched text used the unknown token. Its original text is retained in the decoded output.</p>
          )}
        </section>

        <details className="tokenizer-settings-panel tokenizer-advanced">
          <summary><span>Token settings</span><span>{isLearnedMode ? "Markers and IDs" : mode === "subword" ? result.vocabulary.length + " vocabulary entries" : "Markers and IDs"}</span></summary>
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
            </div>
          )}
          {mode === "bpe" && (
            <>
              <label className="tokenizer-field tokenizer-algorithm-limit">
                <span>Maximum BPE merges</span>
                <input type="number" min="0" max="256" value={maxMerges} onChange={(event) => { setMaxMerges(event.currentTarget.value); setVocabularyOverride(""); }} />
              </label>
              <label className="tokenizer-select-field">
                <span>Unseen graphemes</span>
                <select value={unknownFallback} onChange={(event) => setUnknownFallback(event.currentTarget.value)}>
                  <option value="character">Keep as character tokens</option>
                  <option value="unknown">Use unknown token</option>
                </select>
              </label>
            </>
          )}
          {mode === "wordpiece" && (
            <label className="tokenizer-field tokenizer-algorithm-limit">
              <span>Target vocabulary size</span>
              <input type="number" min="1" max="512" value={targetVocabSize} onChange={(event) => { setTargetVocabSize(event.currentTarget.value); setVocabularyOverride(""); }} />
            </label>
          )}
          <div className="tokenizer-config-grid">
            <label className="tokenizer-field">
              <span>Starting ID</span>
              <input type="number" min="0" max="999999" value={startId} onChange={(event) => setStartId(event.currentTarget.value)} />
            </label>
            <SettingField label="BOS marker" value={bosToken} onChange={setBosToken} placeholder="[BOS]" />
            <SettingField label="EOS marker" value={eosToken} onChange={setEosToken} placeholder="[EOS]" />
            {(mode === "subword" || isLearnedMode) && <SettingField label="Unknown marker" value={unknownToken} onChange={setUnknownToken} placeholder="[UNK]" />}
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
            <h2>Subwords</h2>
            <p>Reusable pieces can represent familiar and unfamiliar words with fewer vocabulary entries than a whole-word vocabulary.</p>
          </article>
          <article className="tokenizer-explain-card">
            <h2>Token IDs</h2>
            <p>An ID points to a vocabulary entry. It is an index, not a numerical representation of meaning.</p>
          </article>
        </section>
      )}

      {settings.nerdMode && (
        <NerdModePanel
          title="Lexical segmentation and vocabulary projection"
          description="Tokenization maps a character sequence to ordered vocabulary entries, then applies a discrete index function to produce the model-facing integer sequence."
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
              <p>Each integer is a vocabulary index, not a numerical encoding of semantic content.</p>
            </div>
            <div className="nerd-equation-block">
              <span>Subword operation</span>
              <code>{mode === "bpe" ? "ranked pair merge: (a, b) → ab" : mode === "wordpiece" ? "argmax |v| : v ∈ V matches s[k:]" : "longest vocabulary prefix"}</code>
              <p>{mode === "bpe" ? bpeModel.mergeCount + " pair merges were learned from the current corpus." : mode === "wordpiece" ? "The encoder greedily selects the longest valid initial or ## continuation token." : "The active mode determines how the source sequence is segmented."}</p>
            </div>
            <div className="nerd-equation-block">
              <span>Special-token namespace</span>
              <code>ID(BOS) = {result.specialIds.bos}; ID(EOS) = {result.specialIds.eos}; ID(UNK) = {result.specialIds.unknown}</code>
              <p>Boundary markers and unknown-token fallback use reserved identifiers after the vocabulary range.</p>
            </div>
          </div>
          <p className="nerd-panel-footnote">BPE merge training and WordPiece greedy continuation matching are implemented separately. Both are educational demonstrations; their training rules and vocabularies are not claimed to match external model tokenizers.</p>
        </NerdModePanel>
      )}

      <p className="tokenizer-disclaimer">
        {mode === "bpe"
          ? "Educational character-level BPE · corpus and merge table are editable · no external tokenizer compatibility claimed."
          : mode === "wordpiece"
            ? "Educational WordPiece-style vocabulary training and ## longest-match encoding · no external tokenizer compatibility claimed."
            : "Educational word, grapheme, and custom greedy-matching modes."}
      </p>
    </main>
  );
}
