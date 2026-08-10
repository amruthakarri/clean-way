const express = require("express");
const cors = require("cors");
const multer = require("multer");
const path = require("path");
const db = require("./database");

const app = express();
app.use(cors());
app.use(express.json());
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, "uploads/"),
  filename: (req, file, cb) =>
    cb(null, Date.now() + path.extname(file.originalname))
});
const upload = multer({ storage });

const PORT = 5000;

app.get("/", (req, res) => res.json({ message: "Clean Way API running" }));

app.post("/api/auth/register", (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password)
    return res.status(400).json({ message: "All fields are required" });

  db.run(
    "INSERT INTO users(name,email,password) VALUES(?,?,?)",
    [name, email, password],
    function(err) {
      if (err) return res.status(400).json({ message: "Email already exists" });
      res.json({ id: this.lastID, name, email, role: "citizen" });
    }
  );
});

app.post("/api/auth/login", (req, res) => {
  const { email, password } = req.body;
  db.get(
    "SELECT id,name,email,role FROM users WHERE email=? AND password=?",
    [email, password],
    (err, user) => {
      if (err || !user) return res.status(401).json({ message: "Invalid credentials" });
      res.json(user);
    }
  );
});

app.post("/api/reports", upload.single("image"), (req, res) => {
  const { user_id, title, description, latitude, longitude } = req.body;
  if (!user_id || !title || !description)
    return res.status(400).json({ message: "Required fields are missing" });

  const image = req.file ? `/uploads/${req.file.filename}` : null;

  db.run(
    `INSERT INTO reports(user_id,title,description,image,latitude,longitude)
     VALUES(?,?,?,?,?,?)`,
    [user_id, title, description, image, latitude || null, longitude || null],
    function(err) {
      if (err) return res.status(500).json({ message: err.message });
      res.json({ message: "Report created", id: this.lastID });
    }
  );
});

app.get("/api/reports", (req, res) => {
  const sql = `
    SELECT reports.*, users.name AS citizen_name, users.email
    FROM reports
    LEFT JOIN users ON reports.user_id = users.id
    ORDER BY reports.id DESC
  `;
  db.all(sql, [], (err, rows) => {
    if (err) return res.status(500).json({ message: err.message });
    res.json(rows);
  });
});

app.get("/api/reports/user/:userId", (req, res) => {
  db.all(
    "SELECT * FROM reports WHERE user_id=? ORDER BY id DESC",
    [req.params.userId],
    (err, rows) => {
      if (err) return res.status(500).json({ message: err.message });
      res.json(rows);
    }
  );
});

app.put("/api/reports/:id/status", (req, res) => {
  const { status } = req.body;
  const allowed = ["Pending", "In Progress", "Resolved"];
  if (!allowed.includes(status))
    return res.status(400).json({ message: "Invalid status" });

  db.run(
    "UPDATE reports SET status=? WHERE id=?",
    [status, req.params.id],
    function(err) {
      if (err) return res.status(500).json({ message: err.message });
      res.json({ message: "Status updated" });
    }
  );
});

app.delete("/api/reports/:id", (req, res) => {
  db.run("DELETE FROM reports WHERE id=?", [req.params.id], function(err) {
    if (err) return res.status(500).json({ message: err.message });
    res.json({ message: "Report deleted" });
  });
});

app.listen(PORT, () => console.log(`Clean Way server: http://localhost:${PORT}`));
