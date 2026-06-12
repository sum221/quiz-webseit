import { useState, useEffect } from "react";

// ─── Utilities ────────────────────────────────────────────────────────────────

function hashPw(pw) {
  let h = 5381;
  for (let i = 0; i < pw.length; i++) {
    h = (Math.imul(h, 31) + pw.charCodeAt(i)) | 0;
  }
  return (h >>> 0).toString(36);
}

function genCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // kein I/O/0/1 → keine Verwechslungen
  return Array.from({ length: 6 }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
}

function genId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

// ─── Storage (window.storage – persistente Artifact-Storage) ─────────────────

async function sGet(key) {
  try { const r = await window.storage.get(key); return r ? JSON.parse(r.value) : null; }
  catch { return null; }
}
async function sSet(key, val) {
  try { await window.storage.set(key, JSON.stringify(val)); return true; }
  catch { return false; }
}
async function sList(prefix) {
  try { const r = await window.storage.list(prefix); return r ? r.keys : []; }
  catch { return []; }
}
async function sDel(key) {
  try { await window.storage.delete(key); return true; }
  catch { return false; }
}

// ─── UI-Atome ─────────────────────────────────────────────────────────────────

function Btn({ children, onClick, variant = "primary", disabled = false, className = "" }) {
  const v = {
    primary:   "bg-violet-600 hover:bg-violet-700 text-white shadow-sm",
    secondary: "bg-white border border-gray-200 text-gray-700 hover:bg-gray-50",
    danger:    "bg-red-50 text-red-600 hover:bg-red-100",
    ghost:     "text-white/60 hover:text-white hover:bg-white/10",
    success:   "bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm",
  };
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl font-semibold text-sm transition-all duration-150 select-none active:scale-[0.97] disabled:opacity-40 disabled:cursor-not-allowed disabled:active:scale-100 ${v[variant]} ${className}`}
    >
      {children}
    </button>
  );
}

function Input({ label, error, className = "", ...props }) {
  return (
    <div>
      {label && <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">{label}</label>}
      <input
        className={`w-full border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-violet-400 focus:border-transparent bg-white ${error ? "border-red-300 bg-red-50" : "border-gray-200"} ${className}`}
        {...props}
      />
      {error && <p className="text-xs text-red-500 mt-1">{error}</p>}
    </div>
  );
}

function Card({ children, className = "", ring = false }) {
  return (
    <div className={`bg-white rounded-2xl shadow-lg ${ring ? "ring-2 ring-violet-400" : ""} ${className}`}>
      {children}
    </div>
  );
}

function Wrap({ children }) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-950 via-violet-900 to-purple-900 flex items-center justify-center p-4">
      {children}
    </div>
  );
}

// ─── Home ─────────────────────────────────────────────────────────────────────

function Home({ go }) {
  const [code, setCode] = useState("");
  return (
    <Wrap>
      <div className="w-full max-w-md">
        <div className="text-center text-white mb-10">
          <div className="text-6xl mb-3">🎯</div>
          <h1 className="text-5xl font-black tracking-tight">QuizFlow</h1>
          <p className="text-violet-300 mt-1.5 text-base">Einfache Quizze. Kein Aufwand.</p>
        </div>

        <Card className="p-6 mb-4">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xl">🎮</span>
            <h2 className="font-bold text-gray-800">Quiz mitspielen</h2>
          </div>
          <p className="text-sm text-gray-400 mb-4">Kein Account nötig — Code eingeben und losspielen.</p>
          <div className="flex gap-2">
            <input
              className="flex-1 border border-gray-200 rounded-xl px-3 py-2.5 text-sm font-mono uppercase tracking-widest text-center font-bold focus:outline-none focus:ring-2 focus:ring-violet-400 placeholder:font-normal placeholder:tracking-normal"
              placeholder="6-STELLIG"
              value={code}
              maxLength={6}
              autoComplete="off"
              onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))}
              onKeyDown={(e) => e.key === "Enter" && code.length === 6 && go("play", code)}
            />
            <Btn onClick={() => go("play", code)} disabled={code.length !== 6}>Los →</Btn>
          </div>
        </Card>

        <Card className="p-6 mb-6">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xl">✏️</span>
            <h2 className="font-bold text-gray-800">Quiz erstellen</h2>
          </div>
          <p className="text-sm text-gray-400 mb-4">Nur du als Ersteller brauchst einen Account. Kostenlos.</p>
          <Btn onClick={() => go("auth")} className="w-full">Anmelden / Registrieren →</Btn>
        </Card>

        <p className="text-center text-violet-500 text-xs">Datensparend · Kein Tracking · Open</p>
      </div>
    </Wrap>
  );
}

// ─── Auth ─────────────────────────────────────────────────────────────────────

function Auth({ go, setUser }) {
  const [mode, setMode] = useState("login");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    const u = username.trim().toLowerCase().replace(/[^a-z0-9_]/g, "");
    if (!u || u.length < 3) { setError("Benutzername: mind. 3 Zeichen (a–z, 0–9, _)"); return; }
    if (password.length < 4) { setError("Passwort: mind. 4 Zeichen"); return; }
    setBusy(true);
    setError("");
    const key = `u:${u}`;
    try {
      if (mode === "register") {
        if (await sGet(key)) { setError("Benutzername bereits vergeben."); setBusy(false); return; }
        await sSet(key, { u, ph: hashPw(password), created: Date.now() });
      } else {
        const data = await sGet(key);
        if (!data || data.ph !== hashPw(password)) { setError("Falscher Benutzername oder Passwort."); setBusy(false); return; }
      }
      setUser({ username: u });
      go("dash");
    } catch { setError("Fehler. Bitte erneut versuchen."); }
    setBusy(false);
  };

  return (
    <Wrap>
      <div className="w-full max-w-sm">
        <button onClick={() => go("home")} className="text-violet-300 hover:text-white mb-5 text-sm transition-colors">← Zurück</button>
        <Card className="p-6">
          <div className="text-center mb-6">
            <div className="text-4xl mb-2">🔑</div>
            <h2 className="text-xl font-bold text-gray-800">{mode === "login" ? "Anmelden" : "Registrieren"}</h2>
            <p className="text-xs text-gray-400 mt-1">{mode === "login" ? "Willkommen zurück!" : "Einmalig registrieren, dann quizzen."}</p>
          </div>
          <div className="space-y-3">
            <Input label="Benutzername" placeholder="quizmaster" value={username} autoFocus
              onChange={(e) => setUsername(e.target.value)} />
            <Input label="Passwort" type="password" placeholder="••••••••" value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && submit()} />
            {error && <div className="bg-red-50 border border-red-200 text-red-600 text-xs rounded-xl px-3 py-2.5">{error}</div>}
            <Btn onClick={submit} disabled={busy} className="w-full">
              {busy ? "Bitte warten…" : mode === "login" ? "Anmelden" : "Account erstellen"}
            </Btn>
          </div>
          <button onClick={() => { setMode(mode === "login" ? "register" : "login"); setError(""); }}
            className="mt-4 w-full text-center text-xs text-violet-600 hover:underline">
            {mode === "login" ? "Kein Account? Jetzt registrieren" : "Schon registriert? Anmelden"}
          </button>
        </Card>
      </div>
    </Wrap>
  );
}

// ─── Dashboard ────────────────────────────────────────────────────────────────

function Dashboard({ go, user, logout }) {
  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(null);

  useEffect(() => { load(); }, []);

  const load = async () => {
    setLoading(true);
    const keys = await sList(`q:${user.username}:`);
    const items = await Promise.all(keys.map((k) => sGet(k)));
    setQuizzes(items.filter(Boolean).sort((a, b) => (b.updatedAt || b.created) - (a.updatedAt || a.created)));
    setLoading(false);
  };

  const remove = async (quiz) => {
    if (!confirm(`"${quiz.title}" wirklich löschen?`)) return;
    await sDel(`q:${user.username}:${quiz.id}`);
    await sDel(`c:${quiz.code}`);
    setQuizzes((prev) => prev.filter((q) => q.id !== quiz.id));
  };

  const copyCode = (code) => {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopied(code);
    setTimeout(() => setCopied(null), 1500);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-950 via-violet-900 to-purple-900 p-4">
      <div className="max-w-2xl mx-auto">
        <div className="flex items-center gap-3 mb-6 text-white">
          <div className="flex-1">
            <h1 className="text-xl font-bold">Meine Quizze</h1>
            <p className="text-violet-300 text-xs mt-0.5">👤 {user.username}</p>
          </div>
          <Btn onClick={() => go("editor", null)} variant="secondary" className="text-xs">+ Neues Quiz</Btn>
          <Btn onClick={logout} variant="ghost" className="text-xs">Abmelden</Btn>
        </div>

        {loading ? (
          <p className="text-center text-white/40 py-12 text-sm">Lade Quizze…</p>
        ) : quizzes.length === 0 ? (
          <Card className="p-10 text-center">
            <div className="text-5xl mb-3">📝</div>
            <p className="text-gray-500 text-sm mb-4">Noch keine Quizze vorhanden.</p>
            <Btn onClick={() => go("editor", null)}>Erstes Quiz erstellen →</Btn>
          </Card>
        ) : (
          <div className="space-y-3">
            {quizzes.map((quiz) => (
              <Card key={quiz.id} className="p-4">
                <div className="flex items-start gap-3">
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-gray-800">{quiz.title}</p>
                    <div className="flex items-center gap-2 mt-1 flex-wrap">
                      <span className="text-xs text-gray-400">{quiz.questions?.length ?? 0} Frage{(quiz.questions?.length ?? 0) !== 1 ? "n" : ""}</span>
                      <span className="text-gray-300 text-xs">·</span>
                      <button onClick={() => copyCode(quiz.code)}
                        className="flex items-center gap-1.5 font-mono font-bold text-sm text-violet-600 hover:text-violet-800 transition-colors"
                        title="Code in Zwischenablage kopieren">
                        {quiz.code}
                        <span className="text-xs font-normal font-sans text-gray-400">
                          {copied === quiz.code ? "✓ Kopiert" : "📋"}
                        </span>
                      </button>
                    </div>
                    {quiz.description && <p className="text-xs text-gray-400 mt-1 truncate">{quiz.description}</p>}
                  </div>
                  <div className="flex gap-1.5 flex-shrink-0">
                    <Btn onClick={() => go("editor", quiz)} variant="secondary" className="text-xs px-3 py-2">✏️</Btn>
                    <Btn onClick={() => remove(quiz)} variant="danger" className="text-xs px-3 py-2">🗑️</Btn>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Quiz-Editor ──────────────────────────────────────────────────────────────

function QuizEditor({ go, user, quiz: init }) {
  const [title, setTitle] = useState(init?.title ?? "");
  const [desc, setDesc] = useState(init?.description ?? "");
  const [questions, setQuestions] = useState(init?.questions ?? []);
  const [qId] = useState(init?.id ?? genId());
  const [code] = useState(init?.code ?? genCode());
  const [saving, setSaving] = useState(false);
  const [savedOk, setSavedOk] = useState(false);
  const [qForm, setQForm] = useState(null);

  const openNewQ = () => setQForm({ idx: null, text: "", opts: ["", "", "", ""], correct: 0 });
  const openEditQ = (i) => setQForm({
    idx: i,
    text: questions[i].question,
    opts: [...questions[i].options, "", "", ""].slice(0, 4),
    correct: questions[i].correctIndex,
  });

  const saveQ = () => {
    if (!qForm.text.trim()) return;
    const opts = qForm.opts.map((o) => o.trim());
    if (opts.filter(Boolean).length < 2) return;
    if (!opts[qForm.correct]) return;
    const entry = { id: genId(), question: qForm.text.trim(), options: opts, correctIndex: qForm.correct };
    setQuestions((prev) => qForm.idx === null ? [...prev, entry] : prev.map((q, i) => i === qForm.idx ? entry : q));
    setQForm(null);
  };

  const saveQuiz = async () => {
    if (!title.trim()) return;
    setSaving(true);
    const data = { id: qId, code, title: title.trim(), description: desc.trim(), creator: user.username, questions, created: init?.created ?? Date.now(), updatedAt: Date.now() };
    await sSet(`q:${user.username}:${qId}`, data);
    await sSet(`c:${code}`, `q:${user.username}:${qId}`);
    setSaving(false);
    setSavedOk(true);
    setTimeout(() => setSavedOk(false), 2000);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-950 via-violet-900 to-purple-900 p-4">
      <div className="max-w-xl mx-auto">
        {/* Header */}
        <div className="flex items-center gap-3 mb-4 text-white">
          <button onClick={() => go("dash")} className="text-violet-300 hover:text-white text-sm transition-colors">← Zurück</button>
          <h1 className="font-bold text-lg flex-1">{init ? "Quiz bearbeiten" : "Neues Quiz"}</h1>
          {savedOk && <span className="text-emerald-400 text-sm">✓ Gespeichert</span>}
          <Btn onClick={saveQuiz} disabled={saving || !title.trim()} variant="success">
            {saving ? "Speichern…" : "Speichern"}
          </Btn>
        </div>

        {/* Meta */}
        <Card className="p-5 mb-3 space-y-3">
          <Input label="Titel *" placeholder="Mein Geographie-Quiz" value={title} onChange={(e) => setTitle(e.target.value)} />
          <Input label="Beschreibung (optional)" placeholder="Teste dein Wissen!" value={desc} onChange={(e) => setDesc(e.target.value)} />
          <div className="flex items-center gap-2 pt-1 border-t border-gray-100">
            <span className="text-xs text-gray-400 font-semibold uppercase tracking-wider">Quiz-Code</span>
            <span className="font-mono font-black text-xl text-violet-600 tracking-widest">{code}</span>
            <span className="text-xs text-gray-400">← teile diesen Code</span>
          </div>
        </Card>

        {/* Fragen-Formular */}
        {qForm && (
          <Card className="p-5 mb-3" ring>
            <h3 className="font-bold text-gray-700 text-sm mb-3">{qForm.idx === null ? "✚ Neue Frage" : "Frage bearbeiten"}</h3>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Frage *</label>
                <textarea
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-violet-400 resize-none"
                  rows={2}
                  placeholder="Was ist die Hauptstadt von Frankreich?"
                  value={qForm.text}
                  autoFocus
                  onChange={(e) => setQForm((f) => ({ ...f, text: e.target.value }))}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Antworten (◉ = richtig, mind. 2)</label>
                <div className="space-y-2">
                  {qForm.opts.map((opt, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <input type="radio" name="qcorrect" checked={qForm.correct === i}
                        onChange={() => setQForm((f) => ({ ...f, correct: i }))}
                        className="w-4 h-4 accent-violet-600 flex-shrink-0" />
                      <input
                        className={`flex-1 border rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-400 transition-colors ${qForm.correct === i ? "border-emerald-400 bg-emerald-50 font-medium" : "border-gray-200"}`}
                        placeholder={`Antwort ${String.fromCharCode(65 + i)}`}
                        value={opt}
                        onChange={(e) => { const opts = [...qForm.opts]; opts[i] = e.target.value; setQForm((f) => ({ ...f, opts })); }}
                      />
                    </div>
                  ))}
                </div>
              </div>
              <div className="flex gap-2 pt-1">
                <Btn onClick={saveQ} disabled={!qForm.text.trim() || qForm.opts.filter((o) => o.trim()).length < 2 || !qForm.opts[qForm.correct]?.trim()}>
                  Frage speichern
                </Btn>
                <Btn onClick={() => setQForm(null)} variant="secondary">Abbrechen</Btn>
              </div>
            </div>
          </Card>
        )}

        {/* Fragenliste */}
        {questions.length > 0 && (
          <div className="space-y-2 mb-3">
            {questions.map((q, i) => (
              <Card key={q.id} className="px-4 py-3">
                <div className="flex items-center gap-3">
                  <span className="w-7 h-7 bg-violet-100 text-violet-700 rounded-lg text-xs font-bold flex items-center justify-center flex-shrink-0">{i + 1}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-800 truncate">{q.question}</p>
                    <p className="text-xs text-emerald-600 truncate mt-0.5">✓ {q.options[q.correctIndex]}</p>
                  </div>
                  <div className="flex gap-1 flex-shrink-0">
                    <button onClick={() => openEditQ(i)} className="text-xs px-2 py-1 rounded-lg text-gray-400 hover:text-violet-600 hover:bg-violet-50 transition-colors">✏️</button>
                    <button onClick={() => setQuestions((prev) => prev.filter((_, j) => j !== i))} className="text-xs px-2 py-1 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors">✕</button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}

        {/* "+ Frage" Button */}
        {!qForm && (
          <button onClick={openNewQ}
            className="w-full border-2 border-dashed border-white/25 hover:border-white/50 rounded-2xl py-4 text-white/50 hover:text-white/80 text-sm font-medium transition-all duration-150">
            + Frage hinzufügen
          </button>
        )}
        {!qForm && questions.length === 0 && (
          <p className="text-center text-violet-400 text-xs mt-3">Füge mind. eine Frage hinzu und speichere dann das Quiz.</p>
        )}
      </div>
    </div>
  );
}

// ─── Play ─────────────────────────────────────────────────────────────────────

function Play({ go, initialCode }) {
  const [phase, setPhase] = useState(initialCode ? "loading" : "enter");
  const [code, setCode] = useState(initialCode ?? "");
  const [quiz, setQuiz] = useState(null);
  const [qIdx, setQIdx] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [picked, setPicked] = useState(null);
  const [revealed, setRevealed] = useState(false);
  const [loadError, setLoadError] = useState("");

  const loadQuiz = async (c) => {
    setPhase("loading");
    setLoadError("");
    const quizKey = await sGet(`c:${c}`);
    if (!quizKey) { setLoadError("Kein Quiz mit diesem Code gefunden."); setPhase("enter"); return; }
    const data = await sGet(quizKey);
    if (!data?.questions?.length) { setLoadError("Das Quiz hat noch keine Fragen."); setPhase("enter"); return; }
    setQuiz(data);
    setPhase("intro");
  };

  useEffect(() => { if (initialCode) loadQuiz(initialCode); }, []);

  const pick = (i) => {
    if (revealed) return;
    setPicked(i);
    setRevealed(true);
  };

  const advance = () => {
    const correct = picked === quiz.questions[qIdx].correctIndex;
    const updated = [...answers, { picked, correct }];
    setAnswers(updated);
    if (qIdx + 1 >= quiz.questions.length) {
      go("score", { quiz, answers: updated });
    } else {
      setQIdx(qIdx + 1);
      setPicked(null);
      setRevealed(false);
    }
  };

  // Code eingeben
  if (phase === "enter" || phase === "loading") {
    return (
      <Wrap>
        <div className="w-full max-w-sm">
          <button onClick={() => go("home")} className="text-violet-300 hover:text-white mb-5 text-sm transition-colors">← Zurück</button>
          <Card className="p-6">
            <div className="text-center mb-5">
              <div className="text-4xl mb-2">🎮</div>
              <h2 className="text-xl font-bold text-gray-800">Quiz beitreten</h2>
              <p className="text-xs text-gray-400 mt-1">Kein Account erforderlich</p>
            </div>
            <div className="space-y-3">
              <Input label="Quiz-Code" placeholder="ABC123" value={code} maxLength={6} autoFocus
                className="font-mono uppercase tracking-widest text-center text-lg font-bold"
                onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))}
                onKeyDown={(e) => e.key === "Enter" && code.length === 6 && loadQuiz(code)} />
              {loadError && <div className="bg-red-50 border border-red-200 text-red-600 text-xs rounded-xl px-3 py-2.5">{loadError}</div>}
              <Btn onClick={() => loadQuiz(code)} disabled={code.length !== 6 || phase === "loading"} className="w-full">
                {phase === "loading" ? "Lade Quiz…" : "Quiz starten →"}
              </Btn>
            </div>
          </Card>
        </div>
      </Wrap>
    );
  }

  // Intro
  if (phase === "intro") {
    return (
      <Wrap>
        <Card className="w-full max-w-sm p-8 text-center">
          <div className="text-5xl mb-3">🎯</div>
          <h2 className="text-2xl font-black text-gray-800 mb-1">{quiz.title}</h2>
          {quiz.description && <p className="text-gray-500 text-sm mb-2">{quiz.description}</p>}
          <p className="text-gray-400 text-sm mb-7">{quiz.questions.length} Frage{quiz.questions.length !== 1 ? "n" : ""}</p>
          <Btn className="w-full text-base py-3"
            onClick={() => { setQIdx(0); setAnswers([]); setPicked(null); setRevealed(false); setPhase("q"); }}>
            Los geht's 🚀
          </Btn>
          <button onClick={() => go("home")} className="mt-3 text-xs text-gray-400 hover:text-gray-600">Abbrechen</button>
        </Card>
      </Wrap>
    );
  }

  // Frage
  if (phase === "q") {
    const q = quiz.questions[qIdx];
    const opts = q.options.filter(Boolean);
    const progress = (qIdx / quiz.questions.length) * 100;

    return (
      <Wrap>
        <div className="w-full max-w-lg">
          <div className="mb-4">
            <div className="flex justify-between text-white/40 text-xs mb-1.5">
              <span>Frage {qIdx + 1} / {quiz.questions.length}</span>
              <span className="truncate ml-4">{quiz.title}</span>
            </div>
            <div className="h-2 bg-white/20 rounded-full overflow-hidden">
              <div className="h-full bg-white rounded-full transition-all duration-500" style={{ width: `${progress}%` }} />
            </div>
          </div>

          <Card className="p-5">
            <p className="font-bold text-gray-800 text-lg mb-5 leading-snug">{q.question}</p>
            <div className="space-y-2.5">
              {opts.map((opt, i) => {
                const isCorrect = i === q.correctIndex;
                const isWrong = i === picked && !isCorrect;
                let cls = "border-2 border-gray-100 hover:border-violet-300 hover:bg-violet-50 text-gray-700 cursor-pointer";
                if (revealed) {
                  if (isCorrect) cls = "border-2 border-emerald-500 bg-emerald-50 text-emerald-800";
                  else if (isWrong) cls = "border-2 border-red-400 bg-red-50 text-red-700";
                  else cls = "border-2 border-gray-100 text-gray-300 cursor-default";
                } else if (i === picked) {
                  cls = "border-2 border-violet-500 bg-violet-50 text-violet-800";
                }
                return (
                  <button key={i} onClick={() => pick(i)}
                    className={`w-full text-left px-4 py-3 rounded-xl text-sm flex items-center gap-3 transition-all duration-150 ${cls} ${!revealed ? "active:scale-[0.99]" : ""}`}>
                    <span className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold flex-shrink-0 transition-all ${revealed && isCorrect ? "bg-emerald-500 text-white" : revealed && isWrong ? "bg-red-400 text-white" : "border border-current"} ${revealed && !isCorrect && !isWrong ? "opacity-30" : ""}`}>
                      {revealed && isCorrect ? "✓" : revealed && isWrong ? "✗" : String.fromCharCode(65 + i)}
                    </span>
                    <span className="leading-snug">{opt}</span>
                  </button>
                );
              })}
            </div>
            {revealed && (
              <div className="mt-4 pt-4 border-t border-gray-100 flex items-center gap-3">
                <p className={`text-sm font-semibold flex-1 ${picked === q.correctIndex ? "text-emerald-600" : "text-red-500"}`}>
                  {picked === q.correctIndex ? "🎉 Richtig!" : `❌ Richtig: ${q.options[q.correctIndex]}`}
                </p>
                <Btn onClick={advance}>{qIdx + 1 < quiz.questions.length ? "Weiter →" : "Ergebnis →"}</Btn>
              </div>
            )}
          </Card>
        </div>
      </Wrap>
    );
  }

  return null;
}

// ─── Score ────────────────────────────────────────────────────────────────────

function Score({ go, data }) {
  const { quiz, answers } = data;
  const correct = answers.filter((a) => a.correct).length;
  const total = answers.length;
  const pct = Math.round((correct / total) * 100);
  const grade =
    pct >= 90 ? { e: "🏆", l: "Hervorragend!" } :
    pct >= 70 ? { e: "🎉", l: "Gut gemacht!" } :
    pct >= 50 ? { e: "👍", l: "Nicht schlecht!" } :
                { e: "😅", l: "Weiter üben!" };

  return (
    <Wrap>
      <div className="w-full max-w-sm">
        <Card className="p-6">
          <div className="text-center mb-5">
            <div className="text-6xl mb-2">{grade.e}</div>
            <h2 className="text-2xl font-black text-gray-800">{grade.l}</h2>
            <p className="text-gray-400 text-sm mt-1">{quiz.title}</p>
          </div>

          <div className="bg-gradient-to-br from-violet-50 to-indigo-50 rounded-2xl p-5 text-center mb-5">
            <div className="text-5xl font-black text-violet-700 mb-0.5">{correct}/{total}</div>
            <div className="text-violet-400 text-sm font-semibold">{pct}% richtig</div>
            <div className="mt-3 h-3 bg-violet-200 rounded-full overflow-hidden">
              <div className="h-full bg-violet-600 rounded-full transition-all duration-700" style={{ width: `${pct}%` }} />
            </div>
          </div>

          <div className="space-y-1.5 mb-5 max-h-52 overflow-y-auto">
            {quiz.questions.map((q, i) => (
              <div key={q.id} className={`flex items-start gap-2 text-xs px-3 py-2 rounded-xl ${answers[i]?.correct ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-600"}`}>
                <span className="font-bold flex-shrink-0 mt-0.5">{answers[i]?.correct ? "✓" : "✗"}</span>
                <span className="line-clamp-2">{q.question}</span>
              </div>
            ))}
          </div>

          <div className="flex gap-2">
            <Btn onClick={() => go("play", quiz.code)} variant="secondary" className="flex-1">🔁 Nochmal</Btn>
            <Btn onClick={() => go("home")} className="flex-1">🏠 Start</Btn>
          </div>
        </Card>
      </div>
    </Wrap>
  );
}

// ─── App Root ─────────────────────────────────────────────────────────────────

export default function App() {
  const [screen, setScreen] = useState("home");
  const [screenData, setScreenData] = useState(null);
  const [user, setUser] = useState(null);

  const go = (s, d = null) => { setScreen(s); setScreenData(d); };
  const logout = () => { setUser(null); go("home"); };
  const p = { go, user, setUser, logout };

  return (
    <div>
      {screen === "home"   && <Home   {...p} />}
      {screen === "auth"   && <Auth   {...p} />}
      {screen === "dash"   && user && <Dashboard {...p} />}
      {screen === "editor" && user && <QuizEditor {...p} quiz={screenData} />}
      {screen === "play"   && <Play   {...p} initialCode={screenData} />}
      {screen === "score"  && <Score  {...p} data={screenData} />}
    </div>
  );
}
