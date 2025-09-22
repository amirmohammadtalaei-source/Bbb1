import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { PlusCircle, MinusCircle, Gift, Archive } from "lucide-react";

const STORAGE_KEY = "study_rewards_v1";
const HISTORY_KEY = "study_rewards_history_v1";

const PRESET_TASKS = [
  { id: "study_hour", title: "Study 1 hour", delta: 10, type: "earn" },
  { id: "class_listen", title: "Attend class & take notes", delta: 20, type: "earn" },
  { id: "watch_series", title: "Watch series", delta: -20, type: "spend" },
  { id: "buy_book", title: "Buy a book", delta: -800, type: "spend" },
  { id: "cafe_amir", title: "Cafe with Amir", delta: -300, type: "spend" },
  { id: "stationery", title: "Buy stationery", delta: -200, type: "spend" },
  { id: "makeup", title: "Buy nail polish/clip/lipstick", delta: -500, type: "spend" },
];

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { points: 0, tasks: PRESET_TASKS };
    return JSON.parse(raw);
  } catch (e) {
    console.error(e);
    return { points: 0, tasks: PRESET_TASKS };
  }
}

function saveState(state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function loadHistory() {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    return JSON.parse(raw);
  } catch (e) {
    console.error(e);
    return [];
  }
}

function saveHistory(history) {
  localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
}

function formatDate(ts = Date.now()) {
  const d = new Date(ts);
  return d.toLocaleString();
}

export default function App() {
  const [state, setState] = useState(() => loadState());
  const [history, setHistory] = useState(() => loadHistory());
  const [showAdd, setShowAdd] = useState(false);
  const [customTitle, setCustomTitle] = useState("");
  const [customDelta, setCustomDelta] = useState(10);
  const [note, setNote] = useState("");
  const [filter, setFilter] = useState("all");

  useEffect(() => {
    saveState(state);
  }, [state]);

  useEffect(() => {
    saveHistory(history);
  }, [history]);

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("/sw.js")
        .then(() => console.log("SW registered"))
        .catch(() => {});
    }
  }, []);

  function addHistory(entry) {
    const h = [{ ...entry, ts: Date.now() }, ...history].slice(0, 200);
    setHistory(h);
  }

  function applyTask(task, options = {}) {
    const delta = Number(task.delta ?? task.amount ?? 0);
    const newPoints = Math.max(0, state.points + delta);
    setState((s) => ({ ...s, points: newPoints }));
    addHistory({ title: task.title, delta, note: options.note || "" });
  }

  function manualAdjust(amount) {
    const delta = Number(amount);
    const newPoints = Math.max(0, state.points + delta);
    setState((s) => ({ ...s, points: newPoints }));
    addHistory({ title: delta > 0 ? "Manual add" : "Manual spend", delta, note });
    setNote("");
  }

  function addCustomTask(e) {
    e.preventDefault();
    const id = "custom_" + Math.random().toString(36).slice(2, 9);
    const t = { id, title: customTitle || "Custom task", delta: Number(customDelta), type: customDelta >= 0 ? "earn" : "spend" };
    setState((s) => ({ ...s, tasks: [t, ...s.tasks] }));
    setCustomTitle("");
    setCustomDelta(10);
    setShowAdd(false);
  }

  function resetProgress() {
    if (!confirm("Reset all data? This will clear points and history.")) return;
    setState({ points: 0, tasks: PRESET_TASKS });
    setHistory([]);
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(HISTORY_KEY);
  }

  function exportData() {
    const payload = { state, history };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "study_rewards_export.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  function importData(file) {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const parsed = JSON.parse(e.target.result);
        if (parsed.state) setState(parsed.state);
        if (parsed.history) setHistory(parsed.history);
        alert("Imported successfully.");
      } catch (err) {
        alert("Failed to import: invalid file.");
      }
    };
    reader.readAsText(file);
  }

  const tasks = state.tasks.filter((t) => (filter === "all" ? true : filter === "earn" ? t.delta >= 0 : t.delta < 0));

  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-50 to-purple-50 p-6 font-sans">
      <div className="max-w-3xl mx-auto bg-white/90 backdrop-blur-md rounded-2xl p-6 shadow-lg">
        <header className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-extrabold">Study Rewards ✨</h1>
            <p className="text-sm text-gray-600">Cute, motivating points system to help you study and reward yourself.</p>
          </div>
          <div className="text-right">
            <div className="text-xs text-gray-500">Points</div>
            <motion.div
              animate={{ scale: [1, 1.06, 1] }}
              transition={{ repeat: Infinity, duration: 3 }}
              className="mt-1 bg-gradient-to-r from-pink-300 to-purple-300 inline-block px-4 py-2 rounded-full font-bold text-xl shadow-sm"
            >
              {state.points} ⭐
            </motion.div>
          </div>
        </header>

        <main className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
          <section className="md:col-span-2">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-semibold">Tasks & Rewards</h2>
              <div className="flex items-center gap-2">
                <select value={filter} onChange={(e) => setFilter(e.target.value)} className="px-2 py-1 rounded">
                  <option value="all">All</option>
                  <option value="earn">Earn</option>
                  <option value="spend">Spend</option>
                </select>
                <button className="px-3 py-1 rounded bg-pink-100" onClick={() => setShowAdd((s) => !s)}>
                  + Add task
                </button>
              </div>
            </div>

            <AnimatePresence>
              {showAdd && (
                <motion.form
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  onSubmit={addCustomTask}
                  className="mb-4 p-3 bg-rose-50 rounded"
                >
                  <div className="flex gap-2">
                    <input className="flex-1 p-2 rounded" placeholder="Task title (e.g. 'Extra study 30min')" value={customTitle} onChange={(e) => setCustomTitle(e.target.value)} />
                    <input type="number" className="w-28 p-2 rounded" value={customDelta} onChange={(e) => setCustomDelta(Number(e.target.value))} />
                  </div>
                  <div className="flex gap-2 mt-2">
                    <button className="px-3 py-1 rounded bg-green-100" type="submit">Save</button>
                    <button type="button" className="px-3 py-1 rounded bg-gray-100" onClick={() => setShowAdd(false)}>Cancel</button>
                  </div>
                </motion.form>
              )}
            </AnimatePresence>

            <div className="grid gap-3">
              {tasks.map((t) => (
                <motion.div key={t.id} whileHover={{ scale: 1.02 }} className="flex items-center justify-between p-3 rounded-xl bg-gradient-to-r from-white to-pink-50 shadow-sm">
                  <div>
                    <div className="font-semibold">{t.title}</div>
                    <div className="text-xs text-gray-500">{t.delta >= 0 ? `Earn ${t.delta} pts` : `Spend ${Math.abs(t.delta)} pts`}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => applyTask(t)}
                      className={`px-3 py-1 rounded-lg font-medium ${t.delta >= 0 ? "bg-green-100" : "bg-red-100"}`}
                    >
                      {t.delta >= 0 ? <PlusCircle size={18} /> : <MinusCircle size={18} />} {t.delta >= 0 ? "+" : ""}{t.delta}
                    </button>
                  </div>
                </motion.div>
              ))}
            </div>

            <div className="mt-6">
              <h3 className="font-semibold">Manual adjustments</h3>
              <div className="flex gap-2 mt-2">
                <input placeholder="Note (optional)" className="flex-1 p-2 rounded" value={note} onChange={(e) => setNote(e.target.value)} />
                <button onClick={() => manualAdjust(50)} className="px-3 py-1 rounded bg-green-100">+50</button>
                <button onClick={() => manualAdjust(-50)} className="px-3 py-1 rounded bg-red-100">-50</button>
              </div>
            </div>
          </section>

          <aside>
            <div className="p-3 rounded-xl bg-gradient-to-br from-purple-50 to-pink-50 shadow-inner">
              <h3 className="font-semibold flex items-center gap-2">Rewards <Gift size={16} /></h3>
              <p className="text-sm text-gray-600 mt-2">Redeem rewards when you have enough points. Use rewards as motivation!</p>

              <div className="mt-3 grid gap-2">
                <RewardCard title="Buy a book" cost={800} onRedeem={() => applyTask({ title: "Buy a book", delta: -800 })} canRedeem={state.points >= 800} />
                <RewardCard title="Cafe with Amir" cost={300} onRedeem={() => applyTask({ title: "Cafe with Amir", delta: -300 })} canRedeem={state.points >= 300} />
                <RewardCard title="Stationery" cost={200} onRedeem={() => applyTask({ title: "Buy stationery", delta: -200 })} canRedeem={state.points >= 200} />
                <RewardCard title="Makeup / accessories" cost={500} onRedeem={() => applyTask({ title: "Buy makeup/accessories", delta: -500 })} canRedeem={state.points >= 500} />
              </div>

              <div className="mt-4 flex gap-2">
                <button onClick={exportData} className="flex-1 px-3 py-2 rounded bg-white shadow">Export</button>
                <label className="flex-1 px-3 py-2 rounded bg-white shadow text-center cursor-pointer">
                  Import
                  <input type="file" accept="application/json" className="hidden" onChange={(e) => importData(e.target.files[0])} />
                </label>
              </div>

              <div className="mt-3 text-xs text-gray-500">
                Tips: Add the site to your home screen for offline use (PWA). The app stores data locally.
              </div>

              <div className="mt-3 flex justify-between">
                <button onClick={resetProgress} className="text-red-500 text-sm">Reset</button>
                <button onClick={() => alert('Install instructions: use browser menu -> Add to Home screen')} className="text-sm">How to install</button>
              </div>
            </div>

            <div className="mt-4 p-3 rounded-xl bg-white shadow">
              <h3 className="font-semibold flex items-center gap-2">History <Archive size={14} /></h3>
              <div className="mt-2 max-h-48 overflow-auto">
                {history.length === 0 ? (
                  <div className="text-xs text-gray-500">No history yet. Do a task to generate entries.</div>
                ) : (
                  history.map((h, i) => (
                    <div key={i} className="flex items-center justify-between text-sm py-1 border-b last:border-b-0">
                      <div>
                        <div className="font-medium">{h.title}</div>
                        <div className="text-xs text-gray-500">{h.note || formatDate(h.ts)}</div>
                      </div>
                      <div className={`font-bold ${h.delta >= 0 ? "text-green-600" : "text-red-600"}`}>{h.delta > 0 ? "+" : ""}{h.delta}</div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </aside>
        </main>

        <footer className="mt-6 text-center text-xs text-gray-500">Made for your study goals — tweak tasks, add your own, and stay motivated 💖</footer>
      </div>
    </div>
  );
}

function RewardCard({ title, cost, onRedeem, canRedeem }) {
  return (
    <div className="flex items-center justify-between p-2 bg-white rounded shadow-sm">
      <div>
        <div className="font-medium">{title}</div>
        <div className="text-xs text-gray-500">Cost: {cost} pts</div>
      </div>
      <button onClick={() => { if (canRedeem) onRedeem(); else alert("Not enough points yet") }} className={`px-3 py-1 rounded ${canRedeem ? "bg-indigo-100" : "bg-gray-100"}`}>
        Redeem
      </button>
    </div>
  );
}