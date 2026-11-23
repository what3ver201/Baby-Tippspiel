// Speicher-Anbindung an Firebase (Firestore + Authentication)
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import {
  getFirestore, collection, doc, addDoc, updateDoc, deleteDoc, setDoc,
  onSnapshot, serverTimestamp, query, orderBy,
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";
import {
  getAuth, signInWithEmailAndPassword, signOut, onAuthStateChanged,
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

export function createFirebaseStore(config, adminUids) {
  const app = initializeApp(config);
  const db = getFirestore(app);
  const auth = getAuth(app);
  const tipsCol = collection(db, "tips");
  const resultDoc = doc(db, "settings", "result");

  return {
    mode: "firebase",

    subscribeTips(cb, onError) {
      return onSnapshot(query(tipsCol, orderBy("createdAt", "asc")), (snap) => {
        cb(snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            name: data.name,
            gender: data.gender,
            date: data.date,
            paid: !!data.paid,
            createdAt: data.createdAt ? data.createdAt.toMillis() : Date.now(),
          };
        }));
      }, onError);
    },

    addTip({ name, gender, date }) {
      return addDoc(tipsCol, { name, gender, date, paid: false, createdAt: serverTimestamp() });
    },

    setPaid(id, paid) { return updateDoc(doc(tipsCol, id), { paid }); },
    deleteTip(id) { return deleteDoc(doc(tipsCol, id)); },

    subscribeResult(cb) {
      return onSnapshot(resultDoc, (snap) => cb(snap.exists() ? snap.data() : null), () => cb(null));
    },
    setResult(result) { return setDoc(resultDoc, result || { date: null, gender: null }); },

    login(email, password) { return signInWithEmailAndPassword(auth, email, password); },
    logout() { return signOut(auth); },
    onAdminChange(cb) {
      onAuthStateChanged(auth, (user) => cb(!!user && adminUids.includes(user.uid)));
    },
  };
}
