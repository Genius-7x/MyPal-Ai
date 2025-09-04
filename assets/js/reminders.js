// reminders.js
import { initNotifications, sendNotification } from "./notifications.js";
import { db } from "./firebaseConfig.js";
import {
  collection,
  getDocs,
  updateDoc,
  setDoc,
  doc
} from "https://www.gstatic.com/firebasejs/12.0.0/firebase-firestore.js";

const STORAGE_KEY = "mypal.reminders";
const REMINDERS_COL = "reminders";

/* -----------------
   HELPERS
------------------ */
function remindersEnabled() {
  return localStorage.getItem("mypal.reminders.enabled") !== "off";
}

/* -----------------
   INIT
------------------ */
export function initReminders() {
  rescheduleAll();

  // Poll every minute in case device slept or user was away
  setInterval(checkDueReminders, 60 * 1000);

  // Listen for clicks from service-worker.js
  if (navigator.serviceWorker) {
    navigator.serviceWorker.addEventListener("message", (event) => {
      if (event.data?.type === "NOTIFICATION_CLICKED") {
        const reminderData = event.data.data;
        console.log("🔔 Reminder clicked:", reminderData);
        if (reminderData?.reminderId) {
          completeReminder(reminderData.reminderId);
        }
        if (reminderData?.path) {
          window.location.href = reminderData.path;
        }
      }
    });
  }
}

/* -----------------
   CORE FUNCTIONS
------------------ */
export async function addReminder({ text, at, id }) {
  if (!remindersEnabled()) {
    console.log("⚠️ Reminders are OFF, skipping add.");
    return null;
  }

  const reminders = await load();
  const reminder = {
    id: id || (crypto?.randomUUID?.() || String(Date.now()) + Math.random()),
    text: text.trim(),
    at: typeof at === "string"
      ? new Date(at).toISOString()
      : new Date(at).toISOString(),
    fired: false,
    createdAt: new Date().toISOString(),
    synced: false
  };

  reminders.push(reminder);
  await save(reminders);
  schedule(reminder);
  return reminder;
}

export async function listReminders() {
  return await load();
}

export async function tryCreateReminderFromText(input) {
  if (!input) return false;
  const parsed = parseReminder(input);
  if (!parsed) return false;
  await addReminder(parsed);
  return true;
}

/* -----------------
   PARSING
------------------ */
function parseReminder(input) {
  const lower = input.toLowerCase().trim();
  if (!lower.startsWith("remind me")) return null;

  // Pattern 1: "remind me to <thing> at HH:MM"
  const atMatch = lower.match(/remind me to (.+?) at (\d{1,2}):(\d{2})/);
  if (atMatch) {
    const [, what, hh, mm] = atMatch;
    const now = new Date();
    const at = new Date(now);
    at.setSeconds(0, 0);
    at.setHours(parseInt(hh, 10), parseInt(mm, 10), 0, 0);
    if (at.getTime() <= now.getTime()) at.setDate(at.getDate() + 1); // next day
    return { text: capitalize(what), at };
  }

  // Pattern 2: "remind me to <thing> in X minutes/hours"
  const inMatch = lower.match(/remind me to (.+?) in (\d+)\s*(minute|minutes|hour|hours)/);
  if (inMatch) {
    const [, what, qtyStr, unit] = inMatch;
    const qty = parseInt(qtyStr, 10);
    const ms = qty * (unit.startsWith("hour") ? 60 : 1) * 60 * 1000;
    return { text: capitalize(what), at: new Date(Date.now() + ms) };
  }

  return null;
}

function capitalize(s) {
  s = s.trim();
  return s ? s[0].toUpperCase() + s.slice(1) : s;
}

/* -----------------
   SCHEDULING
------------------ */
async function rescheduleAll() {
  if (!remindersEnabled()) {
    console.log("⚠️ Reminders disabled, skipping reschedule.");
    return;
  }
  const all = await load();
  all.forEach(schedule);
}

function schedule(reminder) {
  if (!remindersEnabled()) return;

  const now = Date.now();
  const due = new Date(reminder.at).getTime();
  const delay = due - now;

  if (reminder.fired) return;

  if (delay <= 0) {
    if (now - due < 10 * 60 * 1000) fire(reminder);
    else {
      reminder.fired = true;
      update(reminder);
    }
    return;
  }

  const cap = Math.min(delay, 24 * 60 * 60 * 1000);
  setTimeout(checkDueReminders, cap + 1000);
}

async function checkDueReminders() {
  if (!remindersEnabled()) return;

  const all = await load();
  const now = Date.now();
  let changed = false;

  for (const r of all) {
    if (!r.fired && new Date(r.at).getTime() <= now) {
      fire(r);
      changed = true;
    }
  }
  if (changed) await save(all);
}

async function fire(reminder) {
  if (!remindersEnabled()) {
    console.log("⚠️ Reminders OFF, not firing.");
    return;
  }

  await initNotifications();

  await sendNotification("⏰ Reminder", {
    body: reminder.text,
    tag: `reminder-${reminder.id}`,
    data: {
      path: "results.html",
      reminderId: reminder.id
    }
  });

  reminder.fired = true;
  await update(reminder);
}

/* -----------------
   STORAGE
------------------ */
async function load() {
  try {
    const snapshot = await getDocs(collection(db, REMINDERS_COL));
    if (!snapshot.empty) {
      const remote = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
      localStorage.setItem(STORAGE_KEY, JSON.stringify(remote));
      return remote;
    }
  } catch (err) {
    console.warn("⚠️ Firebase load failed, using localStorage:", err);
  }
  return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
}

async function save(reminders) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(reminders));
  try {
    for (const r of reminders) {
      if (!r.synced) {
        await setDoc(doc(db, REMINDERS_COL, r.id), r);
        r.synced = true;
      }
    }
  } catch (err) {
    console.error("❌ Failed to sync reminders:", err);
  }
}

async function update(rem) {
  const all = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  const i = all.findIndex(r => r.id === rem.id);
  if (i >= 0) {
    all[i] = rem;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
  }

  try {
    if (rem.id) {
      await updateDoc(doc(db, REMINDERS_COL, rem.id), { fired: rem.fired });
    }
  } catch (err) {
    console.error("❌ Failed to update Firebase reminder:", err);
  }
}

async function completeReminder(id) {
  const all = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  const i = all.findIndex(r => r.id === id);
  if (i >= 0) {
    all[i].fired = true;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
    try {
      await updateDoc(doc(db, REMINDERS_COL, id), { fired: true });
    } catch (err) {
      console.error("❌ Failed to complete Firebase reminder:", err);
    }
  }
}

/* -----------------
   DEBUGGING HOOKS
------------------ */
window.MYPAL_REMINDERS = {
  addReminder,
  listReminders,
  tryCreateReminderFromText
};
