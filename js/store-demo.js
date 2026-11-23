// Demo-Speicher: alles bleibt nur in diesem Browser (localStorage).
// Wird automatisch verwendet, solange in config.js kein Firebase eingetragen ist.
const KEY_TIPS = "babytipp-demo-tips";
const KEY_RESULT = "babytipp-demo-result";

export function createDemoStore() {
  const tipListeners = new Set();
  const resultListeners = new Set();
  const adminListeners = new Set();
  let isAdmin = false;

  const read = (k, fallback) => {
    try { return JSON.parse(localStorage.getItem(k)) ?? fallback; } catch { return fallback; }
  };
  const tips = () => read(KEY_TIPS, []);
  const saveTips = (list) => {
    localStorage.setItem(KEY_TIPS, JSON.stringify(list));
    tipListeners.forEach((cb) => cb(list));
  };

  return {
    mode: "demo",

    subscribeTips(cb) { tipListeners.add(cb); cb(tips()); return () => tipListeners.delete(cb); },
    async addTip({ name, gender, date }) {
      const id = Math.random().toString(36).slice(2, 10);
      saveTips([...tips(), { id, name, gender, date, paid: false, createdAt: Date.now() }]);
    },
    async setPaid(id, paid) { saveTips(tips().map((t) => (t.id === id ? { ...t, paid } : t))); },
    async deleteTip(id) { saveTips(tips().filter((t) => t.id !== id)); },

    subscribeResult(cb) { resultListeners.add(cb); cb(read(KEY_RESULT, null)); return () => resultListeners.delete(cb); },
    async setResult(result) {
      localStorage.setItem(KEY_RESULT, JSON.stringify(result));
      resultListeners.forEach((cb) => cb(result));
    },

    // Im Demo-Modus ist jede Eingabe als Admin gültig.
    async login() { isAdmin = true; adminListeners.forEach((cb) => cb(true)); },
    async logout() { isAdmin = false; adminListeners.forEach((cb) => cb(false)); },
    onAdminChange(cb) { adminListeners.add(cb); cb(isAdmin); },
  };
}
