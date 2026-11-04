// Firebase auth + per-user Firestore sync. Loaded as a module; the app works without it (offline / not configured).
import { firebaseConfig } from "./firebase-config.js";

const FB = "https://www.gstatic.com/firebasejs/11.0.2/";
const UID_KEY = "rdr2-trapper-uid";
const A = window.LedgerAuth = { status: "loading", user: null, sync: "", error: "" };
const emit = () => window.dispatchEvent(new Event("ledger:auth"));
const setSync = s => { if (A.sync !== s) { A.sync = s; emit(); } };

if (!firebaseConfig.apiKey || firebaseConfig.apiKey.startsWith("YOUR_")) { A.status = "off"; emit(); }
else init().catch(() => { A.status = "unavailable"; emit(); });

const MESSAGES = {
  "auth/invalid-credential": "Wrong email or password.",
  "auth/invalid-email": "That email address isn't valid.",
  "auth/email-already-in-use": "An account with that email already exists. Try signing in.",
  "auth/weak-password": "Password must be at least 6 characters.",
  "auth/too-many-requests": "Too many attempts. Wait a bit and try again.",
  "auth/network-request-failed": "No connection.",
  "auth/popup-closed-by-user": "",
  "auth/cancelled-popup-request": ""
};

async function init() {
  const [{ initializeApp }, auth, fs] = await Promise.all([
    import(FB + "firebase-app.js"), import(FB + "firebase-auth.js"), import(FB + "firebase-firestore.js")
  ]);
  const app = initializeApp(firebaseConfig);
  const au = auth.getAuth(app);
  const db = fs.initializeFirestore(app, { localCache: fs.persistentLocalCache({ tabManager: fs.persistentMultipleTabManager() }) });
  const store = () => window.LedgerStore;
  const ref = uid => fs.doc(db, "users", uid);
  const profile = u => ({ displayName: u.displayName || "", email: u.email || "", photoURL: u.photoURL || "" });

  let unsub = null, timer = null, first = true;

  async function push() {
    clearTimeout(timer); timer = null;
    const u = au.currentUser; if (!u) return;
    try {
      await fs.setDoc(ref(u.uid), { profile: profile(u), state: JSON.parse(JSON.stringify(store().get())) });
      setSync(navigator.onLine ? "Synced" : "Offline, will sync");
    } catch (e) { setSync("Sync error"); }
  }
  const schedule = () => { if (!au.currentUser || first) return; setSync("Saving…"); clearTimeout(timer); timer = setTimeout(push, 800); };
  window.addEventListener("ledger:changed", schedule);
  window.addEventListener("online", () => { if (au.currentUser && !first) push(); });

  function onSnap(u, snap) {
    const local = store().get(), remote = snap.exists() ? snap.data().state : null;
    if (first) {
      first = false;
      const sameUser = localStorage.getItem(UID_KEY) === u.uid;
      localStorage.setItem(UID_KEY, u.uid);
      const remoteHas = remote && (Object.keys(remote.inv || {}).length || Object.keys(remote.crafted || {}).length || (remote.log || []).length);
      if (!remoteHas) { if (store().hasData() || !snap.exists()) push(); else setSync("Synced"); return; }
      if (!store().hasData()) { store().replace(remote); setSync("Synced"); return; }
      if (JSON.stringify(local) === JSON.stringify(remote)) { setSync("Synced"); return; }
      // both sides have different progress
      const keepLocal = sameUser
        ? (local.updated || 0) > (remote.updated || 0)
        : confirm("This device already has progress that differs from your account's saved ledger.\n\nOK = keep this device's data (overwrites your account)\nCancel = use your account's data (replaces this device's)");
      if (keepLocal) push(); else { store().replace(remote); setSync("Synced"); }
      return;
    }
    if (snap.metadata.hasPendingWrites || !remote) return;       // our own write echoing back
    if ((remote.updated || 0) > (local.updated || 0)) store().replace(remote);
    setSync(navigator.onLine ? "Synced" : "Offline, will sync");
  }

  auth.onAuthStateChanged(au, u => {
    if (unsub) { unsub(); unsub = null; }
    A.user = u; A.status = "ready"; A.error = ""; first = true;
    if (u) {
      A.sync = "Syncing…";
      unsub = fs.onSnapshot(ref(u.uid), snap => onSnap(u, snap), () => setSync("Sync error"));
    } else A.sync = "";
    emit();
  });

  const run = async fn => {
    A.error = "";
    try { await fn(); } catch (e) { A.error = e.code in MESSAGES ? MESSAGES[e.code] : "Something went wrong. Try again."; emit(); }
  };
  A.google = () => run(async () => {
    const p = new auth.GoogleAuthProvider();
    try { await auth.signInWithPopup(au, p); }
    catch (e) { if (e.code === "auth/popup-blocked") await auth.signInWithRedirect(au, p); else throw e; }
  });
  A.email = (email, pw, create, name) => run(async () => {
    if (!create) return auth.signInWithEmailAndPassword(au, email, pw);
    const { user } = await auth.createUserWithEmailAndPassword(au, email, pw);
    if (name) { await auth.updateProfile(user, { displayName: name }); await push(); emit(); }
  });
  A.resetPassword = async email => { if (!email) return false; try { await auth.sendPasswordResetEmail(au, email); } catch (e) {} return true; };
  A.setName = async name => {
    if (!au.currentUser) return;
    await auth.updateProfile(au.currentUser, { displayName: name });
    await push(); emit();
  };
  A.signOut = async () => {
    if (timer) await push();
    await auth.signOut(au);
    localStorage.removeItem(UID_KEY);
    store().clear();
  };
  // surface errors from a redirect sign-in
  auth.getRedirectResult(au).catch(e => { A.error = MESSAGES[e.code] ?? "Sign-in failed."; emit(); });
}
