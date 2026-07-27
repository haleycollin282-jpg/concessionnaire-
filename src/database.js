const path = require('path');
const fs = require('fs');
const Database = require('better-sqlite3');

const dataDir = path.join(__dirname, '..', 'data');
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });

const db = new Database(path.join(dataDir, 'database.sqlite'));
db.pragma('journal_mode = WAL');

db.exec(`
CREATE TABLE IF NOT EXISTS guild_config (
  guild_id TEXT PRIMARY KEY,
  staff_role_id TEXT,
  employee_role_id TEXT,
  receipt_channel_id TEXT,
  currency TEXT DEFAULT '$',
  default_percentage REAL DEFAULT 10
);

CREATE TABLE IF NOT EXISTS employees (
  guild_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  percentage REAL,
  total_sales INTEGER NOT NULL DEFAULT 0,
  total_profit REAL NOT NULL DEFAULT 0,
  total_commission REAL NOT NULL DEFAULT 0,
  balance REAL NOT NULL DEFAULT 0,
  PRIMARY KEY (guild_id, user_id)
);

CREATE TABLE IF NOT EXISTS sales (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  guild_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  vehicle TEXT NOT NULL,
  purchase_price REAL NOT NULL,
  sale_price REAL NOT NULL,
  profit REAL NOT NULL,
  commission REAL NOT NULL,
  timestamp INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS payouts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  guild_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  amount REAL NOT NULL,
  paid_by TEXT NOT NULL,
  timestamp INTEGER NOT NULL
);
`);

function getConfig(guildId) {
  const row = db.prepare('SELECT * FROM guild_config WHERE guild_id = ?').get(guildId);
  if (row) return row;
  return {
    guild_id: guildId,
    staff_role_id: null,
    employee_role_id: null,
    receipt_channel_id: null,
    currency: '$',
    default_percentage: 10
  };
}

function upsertConfig(guildId, fields) {
  const current = getConfig(guildId);
  const merged = { ...current, ...fields, guild_id: guildId };
  db.prepare(`
    INSERT INTO guild_config (guild_id, staff_role_id, employee_role_id, receipt_channel_id, currency, default_percentage)
    VALUES (@guild_id, @staff_role_id, @employee_role_id, @receipt_channel_id, @currency, @default_percentage)
    ON CONFLICT(guild_id) DO UPDATE SET
      staff_role_id = excluded.staff_role_id,
      employee_role_id = excluded.employee_role_id,
      receipt_channel_id = excluded.receipt_channel_id,
      currency = excluded.currency,
      default_percentage = excluded.default_percentage
  `).run(merged);
  return merged;
}

function getEmployee(guildId, userId) {
  return db.prepare('SELECT * FROM employees WHERE guild_id = ? AND user_id = ?').get(guildId, userId);
}

function ensureEmployee(guildId, userId) {
  let emp = getEmployee(guildId, userId);
  if (!emp) {
    db.prepare('INSERT INTO employees (guild_id, user_id) VALUES (?, ?)').run(guildId, userId);
    emp = getEmployee(guildId, userId);
  }
  return emp;
}

function getPercentage(guildId, userId) {
  const emp = getEmployee(guildId, userId);
  if (emp && emp.percentage !== null && emp.percentage !== undefined) return emp.percentage;
  return getConfig(guildId).default_percentage;
}

function setEmployeePercentage(guildId, userId, percentage) {
  ensureEmployee(guildId, userId);
  db.prepare('UPDATE employees SET percentage = ? WHERE guild_id = ? AND user_id = ?').run(percentage, guildId, userId);
}

function recordSale(guildId, userId, vehicle, purchasePrice, salePrice) {
  ensureEmployee(guildId, userId);
  const profit = salePrice - purchasePrice;
  const pct = getPercentage(guildId, userId);
  const commission = profit > 0 ? (profit * pct) / 100 : 0;
  const timestamp = Date.now();

  const info = db.prepare(`
    INSERT INTO sales (guild_id, user_id, vehicle, purchase_price, sale_price, profit, commission, timestamp)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(guildId, userId, vehicle, purchasePrice, salePrice, profit, commission, timestamp);

  db.prepare(`
    UPDATE employees
    SET total_sales = total_sales + 1,
        total_profit = total_profit + ?,
        total_commission = total_commission + ?,
        balance = balance + ?
    WHERE guild_id = ? AND user_id = ?
  `).run(profit, commission, commission, guildId, userId);

  return { profit, commission, percentage: pct, timestamp, saleId: info.lastInsertRowid };
}

function getLeaderboard(guildId, limit = 10) {
  return db.prepare('SELECT * FROM employees WHERE guild_id = ? ORDER BY total_profit DESC LIMIT ?').all(guildId, limit);
}

function getGuildReport(guildId) {
  const totals = db.prepare(`
    SELECT
      COUNT(*) as sale_count,
      COALESCE(SUM(purchase_price),0) as total_purchase,
      COALESCE(SUM(sale_price),0) as total_revenue,
      COALESCE(SUM(profit),0) as total_profit,
      COALESCE(SUM(commission),0) as total_commission
    FROM sales WHERE guild_id = ?
  `).get(guildId);

  const employees = db.prepare('SELECT * FROM employees WHERE guild_id = ? ORDER BY total_profit DESC').all(guildId);
  const unpaid = db.prepare('SELECT COALESCE(SUM(balance),0) as total_unpaid FROM employees WHERE guild_id = ?').get(guildId);

  return { totals, employees, totalUnpaid: unpaid.total_unpaid };
}

function payEmployee(guildId, userId, amount, paidBy) {
  const emp = ensureEmployee(guildId, userId);
  const payAmount = amount !== null && amount !== undefined ? Math.min(amount, emp.balance) : emp.balance;
  if (payAmount <= 0) return 0;

  db.prepare('UPDATE employees SET balance = balance - ? WHERE guild_id = ? AND user_id = ?').run(payAmount, guildId, userId);
  db.prepare('INSERT INTO payouts (guild_id, user_id, amount, paid_by, timestamp) VALUES (?, ?, ?, ?, ?)')
    .run(guildId, userId, payAmount, paidBy, Date.now());

  return payAmount;
}

module.exports = {
  db,
  getConfig,
  upsertConfig,
  getEmployee,
  ensureEmployee,
  getPercentage,
  setEmployeePercentage,
  recordSale,
  getLeaderboard,
  getGuildReport,
  payEmployee
};
