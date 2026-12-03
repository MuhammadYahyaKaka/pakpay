// The "database" is just a JSON file (data/db.json) — fine for a prototype.
// Every change gets written straight back to the file.
const fs = require('fs');
const path = require('path');

const DB_PATH = path.join(__dirname, 'data', 'db.json');

const DEFAULT_SETTINGS = {
  transferFeePercent: 0, // % fee on Send Money (admin editable)
  dailySendLimit: 50000, // Rs per user per day for Send Money (admin editable)
};

function freshDb() {
  return {
    users: [],
    transactions: [],
    settings: { ...DEFAULT_SETTINGS },
    seq: { user: 0, txn: 0, account: 1000000000 },
  };
}

function load() {
  try {
    if (!fs.existsSync(DB_PATH)) {
      const db = freshDb();
      save(db);
      return db;
    }
    const raw = fs.readFileSync(DB_PATH, 'utf8');
    const db = JSON.parse(raw);
    if (!db.settings) db.settings = { ...DEFAULT_SETTINGS };
    if (!db.seq) db.seq = { user: 0, txn: 0, account: 1000000000 };
    return db;
  } catch (e) {
    console.error('DB load failed, starting fresh:', e.message);
    return freshDb();
  }
}

function save(db) {
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2));
}

let db = load();

module.exports = {
  DB_PATH,
  DEFAULT_SETTINGS,
  get db() { return db; },
  save() { save(db); },
  reload() { db = load(); return db; },
  freshDb,
};
