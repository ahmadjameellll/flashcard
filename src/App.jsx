import { useState, useEffect } from "react";
import { Plus, Shuffle, Trash2, ChevronLeft, ChevronRight, X, Sparkles, BookOpen } from "lucide-react";

const STORAGE_KEY = "flashcards:list";

export default function App() {
  const [cards, setCards] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [word, setWord] = useState("");
  const [sentence, setSentence] = useState("");
  const [meaning, setMeaning] = useState("");
  const [toast, setToast] = useState("");

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cards));
  }, [cards]);

  useEffect(() => {
    if (index >= cards.length) setIndex(Math.max(0, cards.length - 1));
  }, [cards, index]);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 2200);
  };

  const addCard = () => {
    if (!word.trim() || !sentence.trim()) return;
    const newCard = { id: Date.now().toString(), word: word.trim(), sentence: sentence.trim(), meaning: meaning.trim() };
    setCards((c) => [...c, newCard]);
    setWord(""); setSentence(""); setMeaning("");
    setShowForm(false);
    showToast("وشەکە زیادکرا");
  };

  const deleteCard = (id) => {
    setCards((c) => c.filter((x) => x.id !== id));
    setFlipped(false);
    showToast("وشەکە سڕایەوە");
  };

  const next = () => { setFlipped(false); setTimeout(() => setIndex((i) => (i + 1) % cards.length), 120); };
  const prev = () => { setFlipped(false); setTimeout(() => setIndex((i) => (i - 1 + cards.length) % cards.length), 120); };
  const shuffle = () => {
    setFlipped(false);
    setTimeout(() => {
      setCards((c) => {
        const arr = [...c];
        for (let i = arr.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [arr[i], arr[j]] = [arr[j], arr[i]];
        }
        return arr;
      });
      setIndex(0);
    }, 120);
  };

  const current = cards[index];

  return (
    <div style={styles.page}>
      <style>{`
        @keyframes drift1 { 0%,100% { transform: translate(0,0) scale(1);} 50% { transform: translate(30px,-40px) scale(1.08);} }
        @keyframes drift2 { 0%,100% { transform: translate(0,0) scale(1);} 50% { transform: translate(-40px,30px) scale(0.95);} }
        @keyframes floatIn { from { opacity:0; transform: translateY(14px);} to { opacity:1; transform: translateY(0);} }
        @keyframes toastIn { from { opacity:0; transform: translate(-50%,10px);} to { opacity:1; transform: translate(-50%,0);} }
        .kw-flip-inner { transition: transform 0.65s cubic-bezier(.34,1.4,.64,1); transform-style: preserve-3d; }
        .kw-flip-inner.flipped { transform: rotateY(180deg); }
        .kw-face { backface-visibility: hidden; -webkit-backface-visibility: hidden; }
        .kw-face-back { transform: rotateY(180deg); }
        .kw-btn { transition: transform 0.15s ease, box-shadow 0.15s ease; }
        .kw-btn:hover { transform: translateY(-2px); }
        .kw-btn:active { transform: translateY(0px) scale(0.97); }
        .kw-card-shell:hover { box-shadow: 0 24px 60px -20px rgba(99,74,220,0.35), 0 0 0 1px rgba(255,255,255,0.5) inset; }
        @media (prefers-reduced-motion: reduce) {
          .kw-orb { animation: none !important; }
          .kw-flip-inner { transition: none !important; }
        }
        input:focus, textarea:focus { outline: 2px solid #8B5CF6; outline-offset: 2px; }
        button:focus-visible { outline: 2px solid #8B5CF6; outline-offset: 2px; }
      `}</style>

      <div className="kw-orb" style={{ ...styles.orb, top: "-60px", left: "-60px", background: "radial-gradient(circle, #C4B5FD, transparent 70%)", animation: "drift1 14s ease-in-out infinite" }} />
      <div className="kw-orb" style={{ ...styles.orb, bottom: "-80px", right: "-40px", width: 340, height: 340, background: "radial-gradient(circle, #A7F3D0, transparent 70%)", animation: "drift2 18s ease-in-out infinite" }} />
      <div className="kw-orb" style={{ ...styles.orb, top: "30%", right: "10%", width: 200, height: 200, background: "radial-gradient(circle, #FDA4AF, transparent 70%)", animation: "drift1 11s ease-in-out infinite reverse" }} />

      <div style={styles.content}>
        <header style={{ textAlign: "center", marginBottom: 28, animation: "floatIn 0.6s ease" }}>
          <div style={styles.eyebrow}>
            <Sparkles size={14} />
            <span>پراکتیسی ڕۆژانە</span>
          </div>
          <h1 style={styles.title}>English Flashcards</h1>
          <p style={styles.subtitle}>وشەکانت بنووسە، بە ڕستە بیانباتەوە</p>
        </header>

        {cards.length === 0 ? (
          <div style={{ ...styles.glass, ...styles.emptyState, animation: "floatIn 0.6s ease" }}>
            <BookOpen size={34} color="#8B5CF6" strokeWidth={1.5} />
            <p style={{ fontFamily: "Vazirmatn, sans-serif", fontSize: 16, color: "#4B4468", margin: "14px 0 18px", textAlign: "center", lineHeight: 1.8 }}>
              هێشتا هیچ وشەیەکت زیاد نەکردووە.<br />یەکەم فلاش کارتەکەت دروست بکە!
            </p>
            <button className="kw-btn" style={styles.primaryBtn} onClick={() => setShowForm(true)}>
              <Plus size={18} /> زیادکردنی وشە
            </button>
          </div>
        ) : (
          <>
            <div style={{ textAlign: "center", marginBottom: 10, fontFamily: "Inter, sans-serif", fontSize: 13, color: "#7C6FA8", letterSpacing: 0.5 }}>
              {`${index + 1} / ${cards.length}`}
            </div>

            <div style={{ perspective: 1400, animation: "floatIn 0.6s ease" }}>
              <div
                className="kw-card-shell"
                style={styles.cardShell}
                onClick={() => setFlipped((f) => !f)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") setFlipped((f) => !f); }}
              >
                <div className={`kw-flip-inner${flipped ? " flipped" : ""}`} style={styles.flipInner}>
                  <div className="kw-face" style={{ ...styles.face, ...styles.faceFront }}>
                    {current && (
                      <>
                        <span style={styles.faceLabel}>وشە</span>
                        <div style={styles.wordText}>{current.word}</div>
                        {current.meaning && <div style={styles.meaningText}>{current.meaning}</div>}
                        <span style={styles.tapHint}>کلیک بکە بۆ بینینی ڕستەکە</span>
                      </>
                    )}
                  </div>
                  <div className="kw-face kw-face-back" style={{ ...styles.face, ...styles.faceBack }}>
                    {current && (
                      <>
                        <span style={{ ...styles.faceLabel, color: "rgba(255,255,255,0.75)" }}>ڕستە</span>
                        <div style={styles.sentenceText}>{current.sentence}</div>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {current && (
              <button
                className="kw-btn"
                onClick={(e) => { e.stopPropagation(); deleteCard(current.id); }}
                style={styles.deleteBtn}
                aria-label="سڕینەوەی ئەم کارتە"
              >
                <Trash2 size={15} />
              </button>
            )}

            <div style={styles.controls}>
              <button className="kw-btn" style={styles.iconBtn} onClick={prev} aria-label="پێشوو"><ChevronRight size={20} /></button>
              <button className="kw-btn" style={styles.iconBtn} onClick={shuffle} aria-label="تێکەڵکردن"><Shuffle size={18} /></button>
              <button className="kw-btn" style={{ ...styles.iconBtn, ...styles.iconBtnAccent }} onClick={() => setShowForm(true)} aria-label="زیادکردن"><Plus size={20} /></button>
              <button className="kw-btn" style={styles.iconBtn} onClick={next} aria-label="دواتر"><ChevronLeft size={20} /></button>
            </div>
          </>
        )}

        <footer style={styles.footer}>دروستکراوە لە لایەن Ahmed Jameel</footer>
      </div>

      {showForm && (
        <div style={styles.overlay} onClick={() => setShowForm(false)}>
          <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
              <h2 style={styles.modalTitle}>فلاش کارتی نوێ</h2>
              <button className="kw-btn" style={styles.closeBtn} onClick={() => setShowForm(false)} aria-label="داخستن"><X size={18} /></button>
            </div>

            <label style={styles.label}>وشەی ئینگلیزی</label>
            <input style={styles.input} value={word} onChange={(e) => setWord(e.target.value)} placeholder="e.g. resilient" dir="ltr" />

            <label style={styles.label}>واتا (ئارەزوومەندانە)</label>
            <input style={{ ...styles.input, fontFamily: "Vazirmatn, sans-serif" }} value={meaning} onChange={(e) => setMeaning(e.target.value)} placeholder="بەرگەگر" dir="rtl" />

            <label style={styles.label}>ڕستەیەک بەکاریبهێنە</label>
            <textarea style={{ ...styles.input, minHeight: 90, resize: "vertical" }} value={sentence} onChange={(e) => setSentence(e.target.value)} placeholder="She stayed resilient through every setback." dir="ltr" />

            <button className="kw-btn" style={{ ...styles.primaryBtn, width: "100%", marginTop: 6 }} onClick={addCard}>
              <Plus size={18} /> زیادکردنی کارت
            </button>
          </div>
        </div>
      )}

      {toast && <div style={styles.toast}>{toast}</div>}
    </div>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    width: "100%",
    background: "linear-gradient(160deg, #EEF2FF 0%, #F5F3FF 45%, #ECFEFF 100%)",
    position: "relative",
    overflow: "hidden",
    fontFamily: "Inter, sans-serif",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "40px 20px",
  },
  orb: { position: "absolute", width: 280, height: 280, borderRadius: "50%", filter: "blur(10px)", pointerEvents: "none" },
  content: { position: "relative", zIndex: 2, width: "100%", maxWidth: 420 },
  eyebrow: {
    display: "inline-flex", alignItems: "center", gap: 6, background: "rgba(139,92,246,0.12)",
    color: "#7C3AED", padding: "5px 14px", borderRadius: 999, fontSize: 12, fontFamily: "Vazirmatn, sans-serif",
    fontWeight: 600, marginBottom: 14, letterSpacing: 0.3,
  },
  title: { fontFamily: "'Plus Jakarta Sans', sans-serif", fontWeight: 800, fontSize: 32, color: "#241F3D", margin: "0 0 6px", letterSpacing: -0.5 },
  subtitle: { fontFamily: "Vazirmatn, sans-serif", fontSize: 15, color: "#6B6193", margin: 0 },
  glass: {
    background: "rgba(255,255,255,0.55)", backdropFilter: "blur(20px)", WebkitBackdropFilter: "blur(20px)",
    border: "1px solid rgba(255,255,255,0.7)", borderRadius: 28,
    boxShadow: "0 20px 50px -20px rgba(99,74,220,0.25)",
  },
  emptyState: { display: "flex", flexDirection: "column", alignItems: "center", padding: "44px 30px" },
  cardShell: {
    height: 260, borderRadius: 28, cursor: "pointer", position: "relative",
    boxShadow: "0 20px 50px -20px rgba(99,74,220,0.3), 0 0 0 1px rgba(255,255,255,0.5) inset",
  },
  flipInner: { position: "relative", width: "100%", height: "100%" },
  face: {
    position: "absolute", inset: 0, borderRadius: 28, display: "flex", flexDirection: "column",
    alignItems: "center", justifyContent: "center", padding: 28, textAlign: "center",
  },
  faceFront: { background: "rgba(255,255,255,0.6)", backdropFilter: "blur(20px)", WebkitBackdropFilter: "blur(20px)", border: "1px solid rgba(255,255,255,0.75)" },
  faceBack: { background: "linear-gradient(135deg, #8B5CF6, #6366F1 60%, #4F46E5)" },
  faceLabel: { fontFamily: "Vazirmatn, sans-serif", fontSize: 12, color: "#9D8FCB", letterSpacing: 1, marginBottom: 10, textTransform: "uppercase" },
  wordText: { fontFamily: "'Plus Jakarta Sans', sans-serif", fontWeight: 800, fontSize: 34, color: "#241F3D" },
  meaningText: { fontFamily: "Vazirmatn, sans-serif", fontSize: 16, color: "#7C6FA8", marginTop: 10 },
  tapHint: { fontFamily: "Vazirmatn, sans-serif", fontSize: 12, color: "#B4A8DA", position: "absolute", bottom: 18 },
  sentenceText: { fontFamily: "Inter, sans-serif", fontSize: 19, color: "#fff", lineHeight: 1.6, fontWeight: 500 },
  deleteBtn: {
    position: "absolute", top: -14, insetInlineEnd: 6, background: "#fff", border: "1px solid rgba(0,0,0,0.06)",
    borderRadius: "50%", width: 34, height: 34, display: "flex", alignItems: "center", justifyContent: "center",
    color: "#E11D48", cursor: "pointer", boxShadow: "0 6px 16px rgba(0,0,0,0.1)",
  },
  controls: { display: "flex", justifyContent: "center", gap: 12, marginTop: 26 },
  iconBtn: {
    width: 48, height: 48, borderRadius: "50%", border: "1px solid rgba(139,92,246,0.18)",
    background: "rgba(255,255,255,0.7)", color: "#6D28D9", display: "flex", alignItems: "center",
    justifyContent: "center", cursor: "pointer", boxShadow: "0 8px 20px -8px rgba(99,74,220,0.25)",
  },
  iconBtnAccent: { background: "linear-gradient(135deg,#8B5CF6,#6366F1)", color: "#fff", border: "none", width: 54, height: 54 },
  primaryBtn: {
    display: "inline-flex", alignItems: "center", gap: 8, background: "linear-gradient(135deg,#8B5CF6,#6366F1)",
    color: "#fff", border: "none", borderRadius: 999, padding: "12px 24px", fontFamily: "Vazirmatn, sans-serif",
    fontWeight: 600, fontSize: 15, cursor: "pointer", boxShadow: "0 10px 24px -8px rgba(99,74,220,0.5)",
  },
  overlay: {
    position: "fixed", inset: 0, background: "rgba(36,31,61,0.35)", backdropFilter: "blur(4px)",
    display: "flex", alignItems: "center", justifyContent: "center", zIndex: 10, padding: 20,
  },
  modal: {
    background: "#fff", borderRadius: 26, padding: 26, width: "100%", maxWidth: 380,
    boxShadow: "0 30px 70px -20px rgba(36,31,61,0.4)", animation: "floatIn 0.35s ease",
  },
  modalTitle: { fontFamily: "'Plus Jakarta Sans', sans-serif", fontWeight: 800, fontSize: 20, color: "#241F3D", margin: 0 },
  closeBtn: {
    background: "#F4F2FB", border: "none", borderRadius: "50%", width: 32, height: 32,
    display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: "#6D28D9",
  },
  label: { display: "block", fontFamily: "Vazirmatn, sans-serif", fontSize: 13, color: "#6B6193", margin: "14px 0 6px", fontWeight: 600 },
  input: {
    width: "100%", padding: "11px 14px", borderRadius: 14, border: "1.5px solid #E9E4F7",
    fontSize: 15, fontFamily: "Inter, sans-serif", background: "#FAF9FE", color: "#241F3D",
  },
  toast: {
    position: "fixed", bottom: 30, left: "50%", background: "#241F3D", color: "#fff",
    padding: "11px 22px", borderRadius: 999, fontFamily: "Vazirmatn, sans-serif", fontSize: 14,
    animation: "toastIn 0.3s ease", zIndex: 20, boxShadow: "0 12px 30px -10px rgba(0,0,0,0.4)",
  },
  footer: {
    textAlign: "center", marginTop: 30, fontFamily: "Inter, sans-serif", fontSize: 12,
    color: "#A79BCB", letterSpacing: 0.3,
  },
};
