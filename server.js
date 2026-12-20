const express = require("express"),
  Database = require("better-sqlite3"),
  bcrypt = require("bcryptjs"),
  jwt = require("jsonwebtoken"),
  path = require("path");
const SECRET = process.env.JWT_SECRET || "dev-secret-change-me",
  PORT = process.env.PORT || 3000;
const db = new Database(path.join(__dirname, "store.db"));
db.pragma("foreign_keys=ON");
db.exec(`CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY,name TEXT NOT NULL,email TEXT UNIQUE NOT NULL,password TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS products(id INTEGER PRIMARY KEY,name TEXT,category TEXT,price REAL,stock INTEGER,icon TEXT,description TEXT,specs TEXT);
CREATE TABLE IF NOT EXISTS orders(id INTEGER PRIMARY KEY,user_id INTEGER REFERENCES users(id),total REAL,address TEXT,status TEXT DEFAULT 'Processing',created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS order_items(id INTEGER PRIMARY KEY,order_id INTEGER REFERENCES orders(id),product_id INTEGER REFERENCES products(id),name TEXT,price REAL,qty INTEGER);`);
if (!db.prepare("SELECT COUNT(*) c FROM products").get().c) {
  const P = [
    [
      "Ryzen 5 7600 Processor",
      "Computer Hardware",
      21999,
      25,
      "🧠",
      "6-core AM5 desktop CPU with Wraith cooler.",
      "6 cores / 12 threads|up to 5.1 GHz|65W TDP|Socket AM5",
    ],
    [
      "16GB DDR5 5600 RAM Kit",
      "Computer Hardware",
      5499,
      60,
      "💾",
      "2x8GB dual-channel DDR5 memory kit.",
      "2x8GB|5600 MT/s|CL36|XMP/EXPO",
    ],
    [
      "1TB NVMe Gen4 SSD",
      "Computer Hardware",
      6299,
      40,
      "⚡",
      "Fast PCIe 4.0 M.2 solid state drive.",
      "1TB|7000 MB/s read|M.2 2280|5-year warranty",
    ],
    [
      "B650 ATX Motherboard",
      "Computer Hardware",
      14999,
      15,
      "🖥️",
      "AM5 motherboard with WiFi and PCIe 5.0.",
      "AM5|DDR5|WiFi 6E|ATX",
    ],
    [
      "Arduino Uno R3",
      "ECE Projects",
      749,
      120,
      "🔌",
      "The classic microcontroller board for learning embedded systems.",
      "ATmega328P|14 digital I/O|6 analog in|5V logic",
    ],
    [
      "ESP32 DevKit V1",
      "ECE Projects",
      499,
      150,
      "📡",
      "Dual-core WiFi + Bluetooth microcontroller.",
      "240 MHz dual core|WiFi + BLE|34 GPIO|3.3V logic",
    ],
    [
      "Raspberry Pi 5 (8GB)",
      "ECE Projects",
      7999,
      18,
      "🍓",
      "Powerful single-board computer for IoT and robotics.",
      "Quad-core Cortex-A76|8GB RAM|PCIe 2.0|USB 3.0",
    ],
    [
      "Ultrasonic Sensor HC-SR04",
      "ECE Projects",
      99,
      300,
      "📏",
      "Distance sensor for obstacle avoidance projects.",
      "2-400 cm range|5V|Trig/Echo|15° angle",
    ],
    [
      "Breadboard + Jumper Wire Kit",
      "ECE Projects",
      349,
      200,
      "🧪",
      "830-point breadboard with 120 jumper wires.",
      "830 tie points|120 wires|M-M, M-F, F-F",
    ],
    [
      "Soldering Station 60W",
      "ECE Projects",
      1799,
      35,
      "🔥",
      "Adjustable temperature soldering iron station.",
      "60W|200-450°C|Ceramic heater|Digital display",
    ],
    [
      "Quadcopter Drone Frame F450",
      "Drones",
      1299,
      30,
      "🚁",
      "Durable 450mm frame for DIY quadcopter builds.",
      "450mm wheelbase|Glass fibre + PA66|Integrated PDB",
    ],
    [
      "2212 920KV BLDC Motor (4 pcs)",
      "Drones",
      1999,
      45,
      "🌀",
      "Brushless motors suited for 10-inch props on 3S-4S.",
      "920KV|Max 3S-4S|Thrust ~1 kg each|Set of 4",
    ],
    [
      "Pixhawk-Style Flight Controller",
      "Drones",
      5499,
      20,
      "🎛️",
      "Autopilot with GPS support for ArduPilot/PX4.",
      "32-bit ARM|Gyro + accel + baro|GPS + telemetry ports",
    ],
    [
      "3S 2200mAh LiPo Battery",
      "Drones",
      1199,
      50,
      "🔋",
      "High-discharge LiPo pack for drones and RC.",
      "11.1V|2200mAh|35C|XT60 plug",
    ],
    [
      "Mechanical Keyboard TKL",
      "Accessories",
      3499,
      55,
      "⌨️",
      "Hot-swappable tenkeyless keyboard with RGB.",
      "Hot-swap|Red switches|USB-C|RGB",
    ],
    [
      "USB Logic Analyzer 8-Ch",
      "Accessories",
      899,
      40,
      "📈",
      "24MHz logic analyzer for debugging I2C, SPI and UART.",
      "8 channels|24 MHz|USB 2.0|Works with PulseView",
    ],
  ];
  const ins = db.prepare(
    "INSERT INTO products(name,category,price,stock,icon,description,specs) VALUES(?,?,?,?,?,?,?)",
  );
  db.transaction(() => P.forEach((p) => ins.run(...p)))();
}
const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));
const sign = (u) =>
  jwt.sign({ id: u.id, name: u.name }, SECRET, { expiresIn: "7d" });
const auth = (req, res, next) => {
  try {
    req.user = jwt.verify((req.headers.authorization || "").slice(7), SECRET);
    next();
  } catch {
    res.status(401).json({ error: "Please log in" });
  }
};
app.get("/api/products", (req, res) => {
  const { category, q } = req.query;
  let sql = "SELECT * FROM products WHERE 1=1";
  const a = [];
  if (category) {
    sql += " AND category=?";
    a.push(category);
  }
  if (q) {
    sql += " AND (name LIKE ? OR description LIKE ?)";
    a.push(`%${q}%`, `%${q}%`);
  }
  res.json(db.prepare(sql + " ORDER BY id").all(...a));
});
app.get("/api/products/:id", (req, res) => {
  const p = db.prepare("SELECT * FROM products WHERE id=?").get(req.params.id);
  p ? res.json(p) : res.status(404).json({ error: "Product not found" });
});
app.post("/api/register", (req, res) => {
  const { name, email, password } = req.body || {};
  if (
    !name ||
    !/^\S+@\S+\.\S+$/.test(email || "") ||
    (password || "").length < 6
  )
    return res
      .status(400)
      .json({
        error: "Valid name, email and a 6+ character password are required",
      });
  try {
    const r = db
      .prepare("INSERT INTO users(name,email,password) VALUES(?,?,?)")
      .run(name.trim(), email.toLowerCase(), bcrypt.hashSync(password, 10));
    const u = { id: r.lastInsertRowid, name: name.trim() };
    res.json({ token: sign(u), user: u });
  } catch {
    res.status(409).json({ error: "Email already registered" });
  }
});
app.post("/api/login", (req, res) => {
  const { email, password } = req.body || {};
  const u = db
    .prepare("SELECT * FROM users WHERE email=?")
    .get((email || "").toLowerCase());
  if (!u || !bcrypt.compareSync(password || "", u.password))
    return res.status(401).json({ error: "Invalid email or password" });
  res.json({ token: sign(u), user: { id: u.id, name: u.name } });
});
app.post("/api/orders", auth, (req, res) => {
  const { items, address } = req.body || {};
  if (!Array.isArray(items) || !items.length || !(address || "").trim())
    return res
      .status(400)
      .json({ error: "Cart and shipping address are required" });
  try {
    const id = db.transaction(() => {
      let total = 0;
      const rows = [];
      for (const i of items) {
        const qty = parseInt(i.qty);
        const p = db.prepare("SELECT * FROM products WHERE id=?").get(i.id);
        if (!p || !(qty > 0)) throw new Error("Invalid item in cart");
        if (p.stock < qty) throw new Error(`Only ${p.stock} left of ${p.name}`);
        total += p.price * qty;
        rows.push([p, qty]);
      }
      const o = db
        .prepare("INSERT INTO orders(user_id,total,address) VALUES(?,?,?)")
        .run(req.user.id, total, address.trim());
      for (const [p, qty] of rows) {
        db.prepare(
          "INSERT INTO order_items(order_id,product_id,name,price,qty) VALUES(?,?,?,?,?)",
        ).run(o.lastInsertRowid, p.id, p.name, p.price, qty);
        db.prepare("UPDATE products SET stock=stock-? WHERE id=?").run(
          qty,
          p.id,
        );
      }
      return o.lastInsertRowid;
    })();
    res.json({ orderId: id });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});
app.get("/api/orders", auth, (req, res) => {
  const os = db
    .prepare("SELECT * FROM orders WHERE user_id=? ORDER BY id DESC")
    .all(req.user.id);
  res.json(
    os.map((o) => ({
      ...o,
      items: db
        .prepare("SELECT name,price,qty FROM order_items WHERE order_id=?")
        .all(o.id),
    })),
  );
});
app.listen(PORT, () =>
  console.log(`HardHub running at http://localhost:${PORT}`),
);
