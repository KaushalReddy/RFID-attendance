# 📡 RFID Smart Attendance System
> ESP8266 (NodeMCU) + RC522 + Node.js + MySQL + React

---

## 🗂 Project Structure

```
rfid-attendance/
├── esp8266/
│   └── rfid_attendance.ino     ← Arduino code (flash to NodeMCU)
├── backend/
│   ├── server.js               ← Express REST API
│   ├── schema.sql              ← MySQL table setup
│   ├── package.json
│   └── .env.example            ← copy to .env and fill in
└── frontend/
    ├── index.html
    ├── vite.config.js
    ├── package.json
    └── src/
        ├── main.jsx
        └── App.jsx             ← React dashboard
```

---

## ⚡ Wiring Diagram: RC522 → NodeMCU (ESP8266)

```
RC522 Pin    NodeMCU Pin    GPIO     Notes
─────────────────────────────────────────────────────
SDA  (SS)  → D8            GPIO15   Chip Select
SCK        → D5            GPIO14   SPI Clock
MOSI       → D7            GPIO13   SPI Data Out
MISO       → D6            GPIO12   SPI Data In
IRQ        → Not connected  —       (unused)
GND        → GND            —
RST        → D3            GPIO0    Reset
3.3V       → 3V3            —       ⚠ NOT 5V!

Optional LED:
LED (+)    → D4            GPIO2    via 220Ω resistor
LED (-)    → GND
```

> ⚠️ **CRITICAL**: RC522 runs on 3.3V. Using 5V WILL damage the module.

---

## 🔧 Step 1 — Database Setup (MySQL)

```bash
# Log in to MySQL
mysql -u root -p

# Run the schema file
source /path/to/rfid-attendance/backend/schema.sql;
```

Or paste the contents of `schema.sql` into MySQL Workbench / phpMyAdmin.

This creates:
- `attendance_db` database
- `students` table (UID → name mapping)
- `records` table (scan logs)
- 5 sample students for testing

---

## 🔧 Step 2 — Backend Setup (Node.js)

```bash
cd rfid-attendance/backend

# Install dependencies
npm install

# Set up environment
cp .env.example .env
# Edit .env and fill in your MySQL password

# Start the server
npm start
# → Server running on http://localhost:3001
```

**Test it:**
```bash
# Health check
curl http://localhost:3001/health

# Manual test scan
curl -X POST http://localhost:3001/attendance \
  -H "Content-Type: application/json" \
  -d '{"uid": "TESTUID1"}'

# Fetch today's records
curl http://localhost:3001/records
```

**API Endpoints:**

| Method | Endpoint      | Description                     |
|--------|---------------|---------------------------------|
| POST   | /attendance   | Log a card scan                 |
| GET    | /records      | Get records (filter by ?date=)  |
| GET    | /students     | List registered students        |
| POST   | /students     | Register a new student          |
| GET    | /stats        | Get summary statistics          |
| GET    | /health       | Health check                    |

---

## 🔧 Step 3 — Frontend Setup (React)

```bash
cd rfid-attendance/frontend

npm install
npm run dev
# → Dashboard at http://localhost:5173
```

**Features:**
- 📊 Live stats (today's count, total students, all-time records)
- 🔄 Auto-refreshes every 5 seconds
- ✨ New scans highlighted with animation
- 🕐 Recent scans shown in green
- 👤 Student names if registered
- 📅 Filter by date
- ➕ Register students directly from the UI

---

## 🔧 Step 4 — ESP8266 Setup (Arduino)

### Install Arduino IDE dependencies:
1. **Board**: In Arduino → Preferences, add this URL:
   ```
   http://arduino.esp8266.com/stable/package_esp8266com_index.json
   ```
   Then: Tools → Board Manager → search "esp8266" → install

2. **Libraries** (Tools → Manage Libraries):
   - `MFRC522` by GithubCommunity
   - `ArduinoJson` by Benoit Blanchon

### Configure the sketch:
Open `esp8266/rfid_attendance.ino` and edit these lines:

```cpp
const char* WIFI_SSID     = "YOUR_WIFI_SSID";      // ← your WiFi name
const char* WIFI_PASSWORD = "YOUR_WIFI_PASSWORD";   // ← your WiFi password
const char* SERVER_URL    = "http://192.168.1.100:3001/attendance"; // ← your PC's IP
```

> **Find your PC's IP:**
> - Windows: `ipconfig` → IPv4 Address
> - Mac/Linux: `ifconfig` or `ip addr`
> - Must be on the same WiFi network as the NodeMCU

### Flash settings:
- Board: `NodeMCU 1.0 (ESP-12E Module)`
- Upload Speed: `115200`
- Port: (your COM/tty port)

### Upload & test:
1. Open Serial Monitor (115200 baud)
2. Power on → WiFi connects → IP shown
3. Tap an RFID card → UID printed → HTTP POST sent → LED blinks

---

## 📋 Registering Students

### Option A — Via Dashboard UI:
Click **+ Register Student** → enter UID + name → save.

To find a UID: scan the card and see what appears in the records table.

### Option B — Via API:
```bash
curl -X POST http://localhost:3001/students \
  -H "Content-Type: application/json" \
  -d '{"uid": "A1B2C3D4", "name": "Arjun Sharma"}'
```

### Option C — Via SQL:
```sql
INSERT INTO students (uid, name) VALUES ('A1B2C3D4', 'Arjun Sharma');
```

---

## 🔄 How It Works (Data Flow)

```
RFID Card
   ↓ scan
RC522 Module
   ↓ SPI
ESP8266 reads UID
   ↓ WiFi
HTTP POST {"uid": "ABCD1234"}
   ↓
Node.js Express Server
   ↓ checks duplicate within 10s
MySQL INSERT into records
   ↓ responds 201
React Dashboard polls every 5s
   ↓
GET /records → displays table with name + timestamp
```

---

## 🐛 Troubleshooting

| Problem | Solution |
|---------|----------|
| ESP8266 won't connect to WiFi | Check SSID/password, ensure 2.4GHz (not 5GHz) |
| HTTP POST fails | Verify SERVER_URL IP, ensure PC and ESP8266 on same network |
| RFID not reading | Check wiring (SDA→D8, SCK→D5, MOSI→D7, MISO→D6) |
| Dashboard shows "Cannot reach server" | Ensure backend is running on port 3001 |
| MySQL connection error | Check .env credentials, ensure MySQL is running |
| Duplicate scan error (409) | Expected if card scanned within 10 seconds |

---

## 🚀 Production Tips

- Use `pm2` to keep Node.js running: `pm2 start server.js`
- Set a static IP for your server or use a local domain
- Add HTTPS with nginx + Let's Encrypt for external access
- Store WiFi credentials in ESP8266 EEPROM for persistence
