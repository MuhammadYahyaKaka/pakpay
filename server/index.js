// PakPay server — all the API routes live in this one file, grouped by section.
// Note to self: never trust amounts coming from the client, recompute here.
const express = require('express');
const path = require('path');
const crypto = require('crypto');
const store = require('./db');
const { hashSecret, verifySecret, signToken, verifyToken } = require('./auth');

const app = express();
const PORT = process.env.PORT || 4000;
app.use(express.json({ limit: '1mb' }));

// ---------- helpers ----------
const db = () => store.db;
const save = () => store.save();
const now = () => new Date().toISOString();
const makeRef = (prefix) => `${prefix}-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
const MOBILE_RE = /^03\d{9}$/; // Pakistani mobile: 03XXXXXXXXX (11 digits)

function publicUser(u) {
  if (!u) return null;
  return {
    id: u.id, name: u.name, mobile: u.mobile, accountNumber: u.accountNumber,
    balance: u.balance, isAdmin: !!u.isAdmin, blocked: !!u.blocked, createdAt: u.createdAt,
  };
}

function addTxn(user, fields) {
  const d = db();
  d.seq.txn += 1;
  const txn = {
    id: `txn_${d.seq.txn}`,
    ref: fields.ref || makeRef('PP'),
    userId: user.id,
    type: fields.type,
    title: fields.title || fields.type,
    note: fields.note || '',
    amount: fields.amount, // signed: + credit, - debit
    fee: fields.fee || 0,
    from: fields.from || '',
    to: fields.to || '',
    status: fields.status || 'Completed',
    balanceAfter: user.balance,
    details: fields.details || {},
    createdAt: now(),
  };
  d.transactions.push(txn);
  return txn;
}

function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  const payload = verifyToken(token);
  if (!payload) return res.status(401).json({ error: 'Please login first.' });
  const user = db().users.find((u) => u.id === payload.userId);
  if (!user) return res.status(401).json({ error: 'Account not found.' });
  if (user.blocked) return res.status(403).json({ error: 'Your account is blocked. Please contact support.' });
  req.user = user;
  next();
}

function requireAdmin(req, res, next) {
  if (!req.user.isAdmin) return res.status(403).json({ error: 'Admin access only.' });
  next();
}

function parseAmount(value) {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return null;
  return Math.round(n * 100) / 100;
}

function checkPin(user, pin) {
  if (!/^\d{4}$/.test(String(pin || ''))) return false;
  return verifySecret(String(pin), user.pinSalt, user.pinHash);
}

function sentToday(userId) {
  const today = new Date().toDateString();
  return db().transactions
    .filter((t) => t.userId === userId && t.type === 'send_debit' && new Date(t.createdAt).toDateString() === today)
    .reduce((sum, t) => sum + Math.abs(t.amount), 0);
}

// ---------- Health ----------
app.get('/api/health', (req, res) => {
  res.json({ ok: true, app: 'PakPay', time: now(), users: db().users.length, transactions: db().transactions.length });
});

// ---------- Auth ----------
app.post('/api/auth/register', (req, res) => {
  const { name, mobile, password, pin } = req.body || {};
  if (!name || String(name).trim().length < 3) return res.status(400).json({ error: 'Please enter your full name.' });
  if (!MOBILE_RE.test(String(mobile || ''))) return res.status(400).json({ error: 'Mobile must be in Pakistani format: 03XXXXXXXXX (11 digits).' });
  if (!password || String(password).length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters.' });
  if (!/^\d{4}$/.test(String(pin || ''))) return res.status(400).json({ error: 'Transaction PIN must be exactly 4 digits.' });

  const d = db();
  if (d.users.some((u) => u.mobile === String(mobile))) {
    return res.status(409).json({ error: 'This mobile number is already registered. Please login.' });
  }
  const pw = hashSecret(password);
  const pn = hashSecret(String(pin));
  d.seq.user += 1;
  d.seq.account += 1;
  const isFirst = d.users.length === 0; // first person to register becomes admin
  const user = {
    id: `usr_${d.seq.user}`,
    name: String(name).trim(),
    mobile: String(mobile),
    passwordSalt: pw.salt, passwordHash: pw.hash,
    pinSalt: pn.salt, pinHash: pn.hash,
    accountNumber: `PP-${d.seq.account}`,
    balance: 0,
    isAdmin: isFirst,
    blocked: false,
    createdAt: now(),
  };
  d.users.push(user);
  save();
  const token = signToken({ userId: user.id });
  res.status(201).json({ token, user: publicUser(user), message: isFirst ? 'Account created. You are the first user, so you are the Admin.' : 'Account created successfully.' });
});

app.post('/api/auth/login', (req, res) => {
  const { mobile, password } = req.body || {};
  const user = db().users.find((u) => u.mobile === String(mobile || ''));
  if (!user) return res.status(401).json({ error: 'Account not found. Please register first.' });
  if (user.blocked) return res.status(403).json({ error: 'Your account is blocked. Please contact support.' });
  if (!verifySecret(String(password || ''), user.passwordSalt, user.passwordHash)) {
    return res.status(401).json({ error: 'Wrong password.' });
  }
  const token = signToken({ userId: user.id });
  res.json({ token, user: publicUser(user) });
});

app.get('/api/me', requireAuth, (req, res) => res.json({ user: publicUser(req.user) }));

// ---------- Dashboard ----------
app.get('/api/dashboard', requireAuth, (req, res) => {
  const txns = db().transactions
    .filter((t) => t.userId === req.user.id)
    .slice()
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  res.json({ user: publicUser(req.user), recentTransactions: txns.slice(0, 5), settings: db().settings });
});

// ---------- Add money (demo cash-in) ----------
app.post('/api/wallet/add-money', requireAuth, (req, res) => {
  const amount = parseAmount((req.body || {}).amount);
  if (!amount) return res.status(400).json({ error: 'Enter a valid amount greater than 0.' });
  if (amount > 1000000) return res.status(400).json({ error: 'Demo cash-in limit is Rs 1,000,000 per request.' });
  req.user.balance += amount;
  const txn = addTxn(req.user, {
    type: 'add_money', title: 'Add Money (Demo Cash In)',
    note: 'DEMO money only — no real money was deposited.',
    amount, from: 'Demo Cash In', to: req.user.mobile,
  });
  save();
  res.json({ message: `Rs ${amount} demo money added.`, balance: req.user.balance, transaction: txn });
});

// ---------- Wallet: Send Money ----------
app.post('/api/wallet/send', requireAuth, (req, res) => {
  const { toMobile, amount: rawAmount, pin, note } = req.body || {};
  const amount = parseAmount(rawAmount);
  if (!amount) return res.status(400).json({ error: 'Enter a valid amount greater than 0.' });
  if (!MOBILE_RE.test(String(toMobile || ''))) return res.status(400).json({ error: 'Receiver mobile must be 03XXXXXXXXX format.' });
  if (String(toMobile) === req.user.mobile) return res.status(400).json({ error: 'You cannot send money to yourself.' });
  if (!checkPin(req.user, pin)) return res.status(403).json({ error: 'Wrong transaction PIN.' });

  const d = db();
  const receiver = d.users.find((u) => u.mobile === String(toMobile));
  if (!receiver) return res.status(404).json({ error: 'Receiver not found. This mobile number has no PakPay account.' });
  if (receiver.blocked) return res.status(400).json({ error: 'Receiver account is blocked.' });

  const settings = d.settings || {};
  const feePercent = Number(settings.transferFeePercent) || 0;
  const dailyLimit = Number(settings.dailySendLimit) || 0;
  const fee = Math.round(amount * feePercent) / 100;
  const totalDebit = amount + fee;

  if (dailyLimit > 0 && sentToday(req.user.id) + amount > dailyLimit) {
    return res.status(400).json({ error: `Daily send limit is Rs ${dailyLimit}. You have already sent Rs ${sentToday(req.user.id)} today.` });
  }
  if (req.user.balance < totalDebit) {
    return res.status(400).json({ error: `Insufficient balance. You need Rs ${totalDebit} (amount Rs ${amount} + fee Rs ${fee}) but your balance is Rs ${req.user.balance}.` });
  }

  const ref = makeRef('SEND');
  req.user.balance -= totalDebit;
  const debit = addTxn(req.user, {
    ref, type: 'send_debit', title: `Sent to ${receiver.name}`,
    note: note ? String(note) : `Transfer to ${receiver.mobile}`,
    amount: -totalDebit, fee, from: req.user.mobile, to: receiver.mobile,
    details: { receiverName: receiver.name, receiverMobile: receiver.mobile, transferAmount: amount },
  });
  receiver.balance += amount;
  const credit = addTxn(receiver, {
    ref, type: 'send_credit', title: `Received from ${req.user.name}`,
    note: `Transfer from ${req.user.mobile}`,
    amount, from: req.user.mobile, to: receiver.mobile,
    details: { senderName: req.user.name, senderMobile: req.user.mobile },
  });
  save();
  res.json({ message: `Rs ${amount} sent to ${receiver.name} (${receiver.mobile}).`, balance: req.user.balance, fee, transaction: debit, creditRef: credit.ref });
});

// ---------- Mobile load (mock, but balance really drops) ----------
app.post('/api/services/mobile-load', requireAuth, (req, res) => {
  const { operator, mobile, amount: rawAmount, packageName } = req.body || {};
  const amount = parseAmount(rawAmount);
  if (!operator) return res.status(400).json({ error: 'Select an operator (Jazz, Zong, Telenor, Ufone).' });
  if (!MOBILE_RE.test(String(mobile || ''))) return res.status(400).json({ error: 'Mobile number must be 03XXXXXXXXX format.' });
  if (!amount) return res.status(400).json({ error: 'Enter a valid load amount.' });
  if (req.user.balance < amount) return res.status(400).json({ error: 'Insufficient balance for this load.' });
  req.user.balance -= amount;
  const txn = addTxn(req.user, {
    ref: makeRef('LOAD'), type: 'mobile_load', title: `${operator} Load${packageName ? ' — ' + packageName : ''}`,
    note: 'Mock load — demo record only, no real load was sent.',
    amount: -amount, from: req.user.mobile, to: String(mobile),
    details: { operator, mobile: String(mobile), packageName: packageName || 'Easy Load' },
  });
  save();
  res.json({ message: `Rs ${amount} ${operator} load done for ${mobile} (demo).`, balance: req.user.balance, transaction: txn });
});

// ---------- Bill payment (mock, same idea) ----------
app.post('/api/services/bill-pay', requireAuth, (req, res) => {
  const { company, consumerNumber, amount: rawAmount } = req.body || {};
  const amount = parseAmount(rawAmount);
  if (!company) return res.status(400).json({ error: 'Select a bill company.' });
  if (!consumerNumber || String(consumerNumber).trim().length < 4) return res.status(400).json({ error: 'Enter a valid consumer / reference number.' });
  if (!amount) return res.status(400).json({ error: 'Enter a valid bill amount.' });
  if (req.user.balance < amount) return res.status(400).json({ error: 'Insufficient balance for this bill.' });
  req.user.balance -= amount;
  const txn = addTxn(req.user, {
    ref: makeRef('BILL'), type: 'bill_payment', title: `${company} Bill Payment`,
    note: 'Mock payment — demo record only, no real bill was paid.',
    amount: -amount, from: req.user.mobile, to: String(consumerNumber),
    details: { company, consumerNumber: String(consumerNumber) },
  });
  save();
  res.json({ message: `${company} bill of Rs ${amount} paid (demo).`, balance: req.user.balance, transaction: txn });
});

// ---------- Bank transfer (mock external) ----------
app.post('/api/services/bank-transfer', requireAuth, (req, res) => {
  const { bank, accountNumber, accountTitle, amount: rawAmount } = req.body || {};
  const amount = parseAmount(rawAmount);
  if (!bank) return res.status(400).json({ error: 'Select a bank.' });
  if (!accountNumber || String(accountNumber).replace(/\s/g, '').length < 10) return res.status(400).json({ error: 'Enter a valid bank account number / IBAN.' });
  if (!amount) return res.status(400).json({ error: 'Enter a valid amount.' });
  if (req.user.balance < amount) return res.status(400).json({ error: 'Insufficient balance for this transfer.' });
  req.user.balance -= amount;
  const txn = addTxn(req.user, {
    ref: makeRef('BANK'), type: 'bank_transfer', title: `${bank} Transfer (Mock)`,
    note: 'MOCK external transfer — demo record only, no real money left PakPay.',
    amount: -amount, from: req.user.mobile, to: String(accountNumber),
    details: { bank, accountNumber: String(accountNumber), accountTitle: accountTitle || '' },
  });
  save();
  res.json({ message: `Rs ${amount} transfer to ${bank} recorded (mock/demo).`, balance: req.user.balance, transaction: txn });
});

// ---------- Transactions ----------
app.get('/api/transactions', requireAuth, (req, res) => {
  const type = String(req.query.type || 'all');
  let txns = db().transactions.filter((t) => t.userId === req.user.id);
  if (type !== 'all') txns = txns.filter((t) => t.type === type);
  txns = txns.slice().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  res.json({ transactions: txns, balance: req.user.balance });
});

// ---------- Profile ----------
app.post('/api/profile/change-password', requireAuth, (req, res) => {
  const { currentPassword, newPassword } = req.body || {};
  if (!verifySecret(String(currentPassword || ''), req.user.passwordSalt, req.user.passwordHash)) {
    return res.status(403).json({ error: 'Current password is wrong.' });
  }
  if (!newPassword || String(newPassword).length < 6) return res.status(400).json({ error: 'New password must be at least 6 characters.' });
  const pw = hashSecret(newPassword);
  req.user.passwordSalt = pw.salt; req.user.passwordHash = pw.hash;
  save();
  res.json({ message: 'Password changed successfully.' });
});

app.post('/api/profile/change-pin', requireAuth, (req, res) => {
  const { currentPin, newPin } = req.body || {};
  if (!checkPin(req.user, currentPin)) return res.status(403).json({ error: 'Current PIN is wrong.' });
  if (!/^\d{4}$/.test(String(newPin || ''))) return res.status(400).json({ error: 'New PIN must be exactly 4 digits.' });
  const pn = hashSecret(String(newPin));
  req.user.pinSalt = pn.salt; req.user.pinHash = pn.hash;
  save();
  res.json({ message: 'Transaction PIN changed successfully.' });
});

// ---------- Admin — normal users get a 403 from all of these ----------
app.get('/api/admin/stats', requireAuth, requireAdmin, (req, res) => {
  const d = db();
  const totalBalance = d.users.reduce((s, u) => s + (Number(u.balance) || 0), 0);
  const volume = d.transactions.reduce((s, t) => s + Math.abs(Number(t.amount) || 0), 0);
  res.json({
    totalUsers: d.users.length,
    totalBalanceHeld: totalBalance,
    totalTransactions: d.transactions.length,
    totalVolume: volume,
    blockedUsers: d.users.filter((u) => u.blocked).length,
    settings: d.settings,
  });
});

app.get('/api/admin/users', requireAuth, requireAdmin, (req, res) => {
  res.json({ users: db().users.map(publicUser) });
});

app.post('/api/admin/users/:id/block', requireAuth, requireAdmin, (req, res) => {
  const user = db().users.find((u) => u.id === req.params.id);
  if (!user) return res.status(404).json({ error: 'User not found.' });
  if (user.id === req.user.id) return res.status(400).json({ error: 'You cannot block your own admin account.' });
  user.blocked = !!(req.body || {}).blocked;
  save();
  res.json({ message: `User ${user.blocked ? 'blocked' : 'unblocked'}.`, user: publicUser(user) });
});

app.post('/api/admin/users/:id/adjust', requireAuth, requireAdmin, (req, res) => {
  const user = db().users.find((u) => u.id === req.params.id);
  if (!user) return res.status(404).json({ error: 'User not found.' });
  const amount = Number((req.body || {}).amount);
  const reason = String((req.body || {}).reason || 'Admin adjustment');
  if (!Number.isFinite(amount) || amount === 0) return res.status(400).json({ error: 'Enter a non-zero adjustment amount (use negative to deduct).' });
  if (user.balance + amount < 0) return res.status(400).json({ error: 'Adjustment would make the balance negative.' });
  user.balance += amount;
  const txn = addTxn(user, {
    ref: makeRef('ADJ'), type: 'admin_adjust', title: 'Admin Balance Adjustment',
    note: reason, amount, from: 'Admin', to: user.mobile,
    details: { adjustedBy: req.user.mobile, reason },
  });
  save();
  res.json({ message: `Balance adjusted by Rs ${amount} for ${user.name}.`, user: publicUser(user), transaction: txn });
});

app.get('/api/admin/transactions', requireAuth, requireAdmin, (req, res) => {
  const txns = db().transactions.slice().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  res.json({ transactions: txns });
});

app.get('/api/admin/settings', requireAuth, requireAdmin, (req, res) => {
  res.json({ settings: db().settings });
});

app.put('/api/admin/settings', requireAuth, requireAdmin, (req, res) => {
  const { transferFeePercent, dailySendLimit } = req.body || {};
  const d = db();
  if (transferFeePercent !== undefined) {
    const fee = Number(transferFeePercent);
    if (!Number.isFinite(fee) || fee < 0 || fee > 100) return res.status(400).json({ error: 'Transfer fee must be between 0 and 100%.' });
    d.settings.transferFeePercent = fee;
  }
  if (dailySendLimit !== undefined) {
    const limit = Number(dailySendLimit);
    if (!Number.isFinite(limit) || limit < 0) return res.status(400).json({ error: 'Daily send limit must be 0 or more.' });
    d.settings.dailySendLimit = limit;
  }
  save();
  res.json({ message: 'Settings saved.', settings: d.settings });
});

// ---------- Production: serve built client ----------
const clientDist = path.join(__dirname, '..', 'client', 'dist');
app.use(express.static(clientDist));
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api/')) return next();
  res.sendFile(path.join(clientDist, 'index.html'), (err) => { if (err) next(); });
});

app.use((req, res) => res.status(404).json({ error: 'Not found.' }));

app.listen(PORT, () => {
  console.log(`PakPay server running on http://localhost:${PORT}`);
});
