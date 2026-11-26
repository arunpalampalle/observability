require("dotenv").config();
const express = require("express");
const cors = require("cors");
const mysql = require("mysql2/promise");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const app = express();
app.use(cors({ origin: process.env.CORS_ORIGIN || "*", credentials: true }));
app.use(express.json());

const pool = mysql.createPool({
  host: process.env.DB_HOST || "mysql",
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || "helpdesk",
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME || "helpdesk",
  waitForConnections: true,
  connectionLimit: 10
});

const auth = (req, res, next) => {
  const token = (req.headers.authorization || "").replace(/^Bearer /, "");
  try {
    if (!token) throw new Error("Missing token");
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: "Authentication required" });
  }
};
const adminOnly = (req, res, next) =>
  req.user.role === "admin" ? next() : res.status(403).json({ error: "Admin role required" });

app.get("/health", async (_req, res) => {
  try { await pool.query("SELECT 1"); res.json({ status: "ok", database: "connected" }); }
  catch { res.status(503).json({ status: "error", database: "unavailable" }); }
});

app.post("/api/auth/register", async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password || password.length < 10)
      return res.status(400).json({ error: "Name, email and password (10+ characters) are required" });
    const hash = await bcrypt.hash(password, 12);
    const [result] = await pool.execute(
      "INSERT INTO users(name,email,password_hash,role) VALUES(?,?,?,'requester')",
      [name, email.toLowerCase(), hash]
    );
    res.status(201).json({ id: result.insertId, name, email: email.toLowerCase(), role: "requester" });
  } catch (e) {
    res.status(e.code === "ER_DUP_ENTRY" ? 409 : 500).json({ error: e.code === "ER_DUP_ENTRY" ? "Email already registered" : "Registration failed" });
  }
});

app.post("/api/auth/login", async (req, res) => {
  const { email, password } = req.body;
  const [rows] = await pool.execute("SELECT id,name,email,password_hash,role FROM users WHERE email=?", [(email || "").toLowerCase()]);
  if (!rows.length || !(await bcrypt.compare(password || "", rows[0].password_hash)))
    return res.status(401).json({ error: "Invalid email or password" });
  const u = rows[0];
  const token = jwt.sign({ id: u.id, name: u.name, email: u.email, role: u.role }, process.env.JWT_SECRET, { expiresIn: "8h" });
  res.json({ token, user: { id: u.id, name: u.name, email: u.email, role: u.role } });
});

app.get("/api/me", auth, (req, res) => res.json(req.user));

// Admin-only user directory and role management.
app.get("/api/users", auth, adminOnly, async (_req, res) => {
  const [rows] = await pool.query(
    "SELECT id, name, email, role, created_at FROM users ORDER BY created_at DESC"
  );
  res.json(rows);
});

app.patch("/api/users/:id/role", auth, adminOnly, async (req, res) => {
  const { role } = req.body;
  if (!["requester", "agent", "admin"].includes(role)) {
    return res.status(400).json({ error: "Role must be requester, agent or admin" });
  }
  const targetId = Number(req.params.id);
  if (!Number.isInteger(targetId) || targetId < 1) {
    return res.status(400).json({ error: "Invalid user ID" });
  }
  if (targetId === Number(req.user.id)) {
    return res.status(400).json({ error: "You cannot change your own role" });
  }
  const [target] = await pool.execute("SELECT id, role FROM users WHERE id=?", [targetId]);
  if (!target.length) return res.status(404).json({ error: "User not found" });
  if (target[0].role === "admin" && role !== "admin") {
    const [admins] = await pool.query("SELECT COUNT(*) AS total FROM users WHERE role='admin'");
    if (Number(admins[0].total) <= 1) {
      return res.status(400).json({ error: "At least one admin account must remain" });
    }
  }
  await pool.execute("UPDATE users SET role=? WHERE id=?", [role, targetId]);
  res.json({ updated: true, id: targetId, role });
});

app.get("/api/tickets", auth, async (req, res) => {
  const isStaff = ["admin", "agent"].includes(req.user.role);
  const sql = `SELECT t.*, u.name AS requester_name FROM tickets t JOIN users u ON u.id=t.requester_id
    ${isStaff ? "" : "WHERE t.requester_id=?"} ORDER BY t.created_at DESC`;
  const [rows] = await pool.execute(sql, isStaff ? [] : [req.user.id]);
  res.json(rows);
});

app.post("/api/tickets", auth, async (req, res) => {
  const { title, description, category, priority } = req.body;
  if (!title || !description) return res.status(400).json({ error: "Title and description are required" });
  const allowed = ["low", "medium", "high", "urgent"];
  const p = allowed.includes(priority) ? priority : "medium";
  const [r] = await pool.execute(
    "INSERT INTO tickets(requester_id,title,description,category,priority,status) VALUES(?,?,?,?,?,'open')",
    [req.user.id, title, description, category || "General", p]
  );
  res.status(201).json({ id: r.insertId, message: "Ticket created" });
});

app.get("/api/tickets/:id", auth, async (req, res) => {
  const isStaff = ["admin", "agent"].includes(req.user.role);
  const sql = `SELECT t.*, requester.name AS requester_name, requester.email AS requester_email,
      assignee.name AS assigned_agent_name
    FROM tickets t
    JOIN users requester ON requester.id=t.requester_id
    LEFT JOIN users assignee ON assignee.id=t.assigned_to
    WHERE t.id=? ${isStaff ? "" : "AND t.requester_id=?"}`;
  const args = isStaff ? [req.params.id] : [req.params.id, req.user.id];
  const [rows] = await pool.execute(sql, args);
  if (!rows.length) return res.status(404).json({ error: "Ticket not found" });
  res.json(rows[0]);
});

app.patch("/api/tickets/:id", auth, async (req, res) => {
  if (!["admin", "agent"].includes(req.user.role)) return res.status(403).json({ error: "Only support staff can update tickets" });
  const { status, priority, assigned_to } = req.body;
  const statuses = ["open", "in_progress", "waiting_on_user", "resolved", "closed"];
  const priorities = ["low", "medium", "high", "urgent"];
  if (status !== undefined && !statuses.includes(status))
    return res.status(400).json({ error: "Invalid ticket status" });
  if (priority !== undefined && !priorities.includes(priority))
    return res.status(400).json({ error: "Invalid ticket priority" });
  if (assigned_to !== undefined && assigned_to !== null) {
    const [assignee] = await pool.execute(
      "SELECT id FROM users WHERE id=? AND role IN ('agent','admin')", [assigned_to]
    );
    if (!assignee.length) return res.status(400).json({ error: "Assignee must be an agent or admin" });
  }
  const [r] = await pool.execute(
    `UPDATE tickets SET
      status=COALESCE(?,status), priority=COALESCE(?,priority),
      assigned_to=CASE WHEN ? = 1 THEN ? ELSE assigned_to END,
      updated_at=CURRENT_TIMESTAMP WHERE id=?`,
    [status ?? null, priority ?? null, assigned_to !== undefined ? 1 : 0, assigned_to ?? null, req.params.id]
  );
  if (!r.affectedRows) return res.status(404).json({ error: "Ticket not found" });
  res.json({ updated: true });
});

app.get("/api/dashboard", auth, async (req, res) => {
  const isStaff = ["admin", "agent"].includes(req.user.role);
  const where = isStaff ? "" : "WHERE requester_id=?";
  const args = isStaff ? [] : [req.user.id];
  const [rows] = await pool.execute(
    `SELECT COUNT(*) total,
      SUM(status='open') open_count,
      SUM(status='in_progress') in_progress_count,
      SUM(status='resolved') resolved_count,
      SUM(priority='urgent') urgent_count
     FROM tickets ${where}`, args);
  res.json(rows[0]);
});

app.listen(process.env.PORT || 3000, () => console.log("Helpdesk API listening"));
