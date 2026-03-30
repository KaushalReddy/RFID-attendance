import { useState, useEffect, useCallback, useRef } from "react";

// ─── Config ──────────────────────────────────────────────────────────────────
const API_BASE = "http://localhost:3001";
const POLL_INTERVAL = 5000; // ms

// ─── Helpers ─────────────────────────────────────────────────────────────────
const formatTime = (ts) => {
  const d = new Date(ts);
  return d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
};
const formatDate = (ts) => {
  const d = new Date(ts);
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
};
const isRecent = (ts) => Date.now() - new Date(ts).getTime() < 15000;

// ─── Icons (inline SVG) ──────────────────────────────────────────────────────
const ScanIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="18" height="18">
    <rect x="3" y="3" width="5" height="5" rx="1"/><rect x="16" y="3" width="5" height="5" rx="1"/>
    <rect x="3" y="16" width="5" height="5" rx="1"/>
    <path d="M21 16h-3v3m0-6h-5v5m5-8h-2"/>
  </svg>
);
const UserIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="18" height="18">
    <circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/>
  </svg>
);
const ClockIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16">
    <circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 3"/>
  </svg>
);
const RefreshIcon = ({ spinning }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16"
    style={{ animation: spinning ? "spin 1s linear infinite" : "none" }}>
    <path d="M23 4v6h-6"/><path d="M1 20v-6h6"/>
    <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>
  </svg>
);

// ─── Stat Card ────────────────────────────────────────────────────────────────
const StatCard = ({ label, value, icon, accent }) => (
  <div style={{
    background: "rgba(255,255,255,0.04)",
    border: `1px solid rgba(255,255,255,0.08)`,
    borderRadius: 16,
    padding: "20px 24px",
    display: "flex",
    alignItems: "center",
    gap: 16,
    position: "relative",
    overflow: "hidden",
  }}>
    <div style={{
      width: 44, height: 44, borderRadius: 12,
      background: accent + "22",
      border: `1px solid ${accent}44`,
      display: "flex", alignItems: "center", justifyContent: "center",
      color: accent, flexShrink: 0,
    }}>
      {icon}
    </div>
    <div>
      <div style={{ fontSize: 28, fontWeight: 700, color: "#fff", lineHeight: 1 }}>{value}</div>
      <div style={{ fontSize: 13, color: "#94a3b8", marginTop: 4 }}>{label}</div>
    </div>
    <div style={{
      position: "absolute", right: -20, top: -20,
      width: 80, height: 80, borderRadius: "50%",
      background: accent + "08",
    }} />
  </div>
);

// ─── Register Student Modal ───────────────────────────────────────────────────
const RegisterModal = ({ onClose, onSave }) => {
  const [uid, setUid] = useState("");
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState(null);

  const save = async () => {
    if (!uid.trim() || !name.trim()) return setMsg({ type: "err", text: "Both fields required." });
    setSaving(true);
    try {
      const r = await fetch(`${API_BASE}/students`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ uid: uid.trim(), name: name.trim() }),
      });
      if (r.ok) {
        setMsg({ type: "ok", text: "Student registered!" });
        setTimeout(() => { onSave(); onClose(); }, 1000);
      } else {
        const d = await r.json();
        setMsg({ type: "err", text: d.error || "Failed." });
      }
    } catch { setMsg({ type: "err", text: "Network error." }); }
    setSaving(false);
  };

  return (
    <div style={{
      position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)",
      display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100,
    }} onClick={onClose}>
      <div style={{
        background: "#1e293b", border: "1px solid rgba(255,255,255,0.1)",
        borderRadius: 20, padding: 32, width: 360, maxWidth: "90vw",
      }} onClick={e => e.stopPropagation()}>
        <h3 style={{ margin: "0 0 20px", color: "#fff", fontSize: 18, fontFamily: "'Space Mono', monospace" }}>
          Register Student
        </h3>
        {["uid", "name"].map(field => (
          <div key={field} style={{ marginBottom: 16 }}>
            <label style={{ display: "block", fontSize: 12, color: "#94a3b8", marginBottom: 6, textTransform: "uppercase", letterSpacing: 1 }}>
              {field === "uid" ? "Card UID" : "Student Name"}
            </label>
            <input
              value={field === "uid" ? uid : name}
              onChange={e => field === "uid" ? setUid(e.target.value) : setName(e.target.value)}
              placeholder={field === "uid" ? "e.g. A1B2C3D4" : "e.g. Arjun Sharma"}
              style={{
                width: "100%", background: "rgba(255,255,255,0.06)",
                border: "1px solid rgba(255,255,255,0.12)", borderRadius: 10,
                padding: "10px 14px", color: "#fff", fontSize: 14,
                outline: "none", boxSizing: "border-box",
                fontFamily: field === "uid" ? "'Space Mono', monospace" : "inherit",
              }}
            />
          </div>
        ))}
        {msg && (
          <div style={{ padding: "8px 12px", borderRadius: 8, marginBottom: 16, fontSize: 13,
            background: msg.type === "ok" ? "#22c55e22" : "#ef444422",
            color: msg.type === "ok" ? "#4ade80" : "#f87171",
            border: `1px solid ${msg.type === "ok" ? "#22c55e44" : "#ef444444"}`,
          }}>{msg.text}</div>
        )}
        <div style={{ display: "flex", gap: 10 }}>
          <button onClick={onClose} style={{
            flex: 1, padding: "10px 0", borderRadius: 10, border: "1px solid rgba(255,255,255,0.1)",
            background: "transparent", color: "#94a3b8", cursor: "pointer", fontSize: 14,
          }}>Cancel</button>
          <button onClick={save} disabled={saving} style={{
            flex: 1, padding: "10px 0", borderRadius: 10, border: "none",
            background: saving ? "#334155" : "#38bdf8", color: saving ? "#94a3b8" : "#0f172a",
            cursor: saving ? "not-allowed" : "pointer", fontSize: 14, fontWeight: 600,
          }}>{saving ? "Saving…" : "Register"}</button>
        </div>
      </div>
    </div>
  );
};

// ─── Main App ─────────────────────────────────────────────────────────────────
export default function App() {
  const [records, setRecords]     = useState([]);
  const [stats, setStats]         = useState({ today: 0, totalStudents: 0, totalRecords: 0 });
  const [loading, setLoading]     = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError]         = useState(null);
  const [date, setDate]           = useState(new Date().toISOString().split("T")[0]);
  const [showModal, setShowModal] = useState(false);
  const [lastUpdate, setLastUpdate] = useState(null);
  const [newIds, setNewIds]       = useState(new Set());
  const prevRecordsRef            = useRef([]);
  const timerRef                  = useRef(null);

  const fetchData = useCallback(async (silent = false) => {
    if (!silent) setRefreshing(true);
    try {
      const [recRes, statsRes] = await Promise.all([
        fetch(`${API_BASE}/records?date=${date}`),
        fetch(`${API_BASE}/stats`),
      ]);
      if (!recRes.ok || !statsRes.ok) throw new Error("Server error");

      const recData   = await recRes.json();
      const statsData = await statsRes.json();

      // Detect new records since last fetch
      const prevIds = new Set(prevRecordsRef.current.map(r => r.id));
      const incoming = recData.records || [];
      const fresh = new Set(incoming.filter(r => !prevIds.has(r.id)).map(r => r.id));
      if (fresh.size > 0) {
        setNewIds(fresh);
        setTimeout(() => setNewIds(new Set()), 4000);
      }

      prevRecordsRef.current = incoming;
      setRecords(incoming);
      setStats(statsData);
      setLastUpdate(new Date());
      setError(null);
    } catch (e) {
      setError("Cannot reach server. Make sure your backend is running on port 3001.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [date]);

  useEffect(() => {
    fetchData();
    timerRef.current = setInterval(() => fetchData(true), POLL_INTERVAL);
    return () => clearInterval(timerRef.current);
  }, [fetchData]);

  const manualRefresh = () => { fetchData(); };

  return (
    <div style={{
      minHeight: "100vh",
      background: "#0f172a",
      color: "#e2e8f0",
      fontFamily: "'DM Sans', system-ui, sans-serif",
      padding: "0 0 60px",
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Space+Mono:wght@400;700&family=DM+Sans:wght@400;500;600;700&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes fadeSlideIn {
          from { opacity: 0; transform: translateY(-8px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50%       { opacity: 0.4; }
        }
        input:focus { border-color: #38bdf8 !important; }
        ::-webkit-scrollbar { width: 6px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: #334155; border-radius: 3px; }
      `}</style>

      {/* ─── Header ─────────────────────────────────────────── */}
      <div style={{
        background: "rgba(15,23,42,0.95)",
        borderBottom: "1px solid rgba(255,255,255,0.06)",
        padding: "0 32px",
        position: "sticky", top: 0, zIndex: 50,
        backdropFilter: "blur(12px)",
      }}>
        <div style={{ maxWidth: 1100, margin: "0 auto", display: "flex", alignItems: "center", justifyContent: "space-between", height: 64 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{
              width: 34, height: 34, borderRadius: 10,
              background: "linear-gradient(135deg, #38bdf8, #818cf8)",
              display: "flex", alignItems: "center", justifyContent: "center",
            }}>
              <ScanIcon />
            </div>
            <div>
              <div style={{ fontSize: 15, fontWeight: 700, color: "#fff", fontFamily: "'Space Mono', monospace" }}>
                RFID Attendance
              </div>
              <div style={{ fontSize: 11, color: "#64748b" }}>Smart Monitoring System</div>
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            {/* Live indicator */}
            <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: "#4ade80" }}>
              <div style={{
                width: 7, height: 7, borderRadius: "50%", background: "#4ade80",
                animation: "pulse 2s ease-in-out infinite",
              }} />
              LIVE
            </div>
            <button onClick={() => setShowModal(true)} style={{
              padding: "7px 16px", borderRadius: 10,
              background: "rgba(56,189,248,0.12)", border: "1px solid rgba(56,189,248,0.25)",
              color: "#38bdf8", fontSize: 13, cursor: "pointer", fontWeight: 500,
            }}>
              + Register Student
            </button>
          </div>
        </div>
      </div>

      <div style={{ maxWidth: 1100, margin: "0 auto", padding: "32px 24px" }}>

        {/* ─── Stat Cards ───────────────────────────────────── */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 16, marginBottom: 32 }}>
          <StatCard label="Scans Today"      value={stats.today}          icon={<ScanIcon />} accent="#38bdf8" />
          <StatCard label="Registered Cards" value={stats.totalStudents}  icon={<UserIcon />} accent="#818cf8" />
          <StatCard label="All-time Records" value={stats.totalRecords}   icon={<ClockIcon />} accent="#4ade80" />
        </div>

        {/* ─── Controls Bar ─────────────────────────────────── */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20, flexWrap: "wrap", gap: 12 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <label style={{ fontSize: 13, color: "#64748b" }}>Date:</label>
            <input
              type="date"
              value={date}
              onChange={e => setDate(e.target.value)}
              style={{
                background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)",
                borderRadius: 9, padding: "7px 12px", color: "#fff", fontSize: 13,
                cursor: "pointer", outline: "none",
              }}
            />
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            {lastUpdate && (
              <span style={{ fontSize: 12, color: "#475569" }}>
                Updated {formatTime(lastUpdate)}
              </span>
            )}
            <button onClick={manualRefresh} disabled={refreshing} style={{
              display: "flex", alignItems: "center", gap: 6,
              padding: "7px 14px", borderRadius: 9,
              background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)",
              color: "#94a3b8", fontSize: 13, cursor: "pointer",
            }}>
              <RefreshIcon spinning={refreshing} />
              Refresh
            </button>
          </div>
        </div>

        {/* ─── Error Banner ─────────────────────────────────── */}
        {error && (
          <div style={{
            background: "#ef444415", border: "1px solid #ef444440",
            borderRadius: 12, padding: "14px 20px", marginBottom: 20,
            color: "#f87171", fontSize: 14, display: "flex", alignItems: "center", gap: 10,
          }}>
            ⚠ {error}
          </div>
        )}

        {/* ─── Records Table ────────────────────────────────── */}
        <div style={{
          background: "rgba(255,255,255,0.03)",
          border: "1px solid rgba(255,255,255,0.07)",
          borderRadius: 18, overflow: "hidden",
        }}>
          {/* Table header */}
          <div style={{
            display: "grid",
            gridTemplateColumns: "60px 1fr 1fr 140px 120px",
            padding: "12px 24px",
            background: "rgba(255,255,255,0.03)",
            borderBottom: "1px solid rgba(255,255,255,0.06)",
            fontSize: 11, fontWeight: 600, textTransform: "uppercase",
            letterSpacing: "0.08em", color: "#475569",
          }}>
            <span>#</span>
            <span>Card UID</span>
            <span>Student</span>
            <span>Date</span>
            <span>Time</span>
          </div>

          {/* Rows */}
          {loading ? (
            <div style={{ padding: 48, textAlign: "center", color: "#475569" }}>Loading records…</div>
          ) : records.length === 0 ? (
            <div style={{ padding: 64, textAlign: "center" }}>
              <div style={{ fontSize: 40, marginBottom: 12 }}>📭</div>
              <div style={{ color: "#475569", fontSize: 14 }}>No attendance records for {date}.</div>
              <div style={{ color: "#334155", fontSize: 12, marginTop: 6 }}>Records appear automatically when cards are scanned.</div>
            </div>
          ) : (
            records.map((rec, i) => {
              const fresh  = isRecent(rec.timestamp);
              const isNew  = newIds.has(rec.id);
              return (
                <div key={rec.id} style={{
                  display: "grid",
                  gridTemplateColumns: "60px 1fr 1fr 140px 120px",
                  padding: "14px 24px",
                  borderBottom: i < records.length - 1 ? "1px solid rgba(255,255,255,0.04)" : "none",
                  alignItems: "center",
                  background: isNew
                    ? "rgba(56,189,248,0.07)"
                    : fresh
                    ? "rgba(74,222,128,0.04)"
                    : "transparent",
                  transition: "background 1s ease",
                  animation: isNew ? "fadeSlideIn 0.4s ease" : "none",
                }}>
                  <span style={{ fontSize: 13, color: "#475569" }}>{rec.id}</span>

                  {/* UID badge */}
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <span style={{
                      fontFamily: "'Space Mono', monospace",
                      fontSize: 13, color: "#38bdf8",
                      background: "rgba(56,189,248,0.1)",
                      border: "1px solid rgba(56,189,248,0.2)",
                      padding: "3px 10px", borderRadius: 6,
                    }}>{rec.uid}</span>
                    {isNew && (
                      <span style={{
                        fontSize: 10, fontWeight: 700,
                        background: "#38bdf8", color: "#0f172a",
                        padding: "2px 7px", borderRadius: 4, textTransform: "uppercase",
                        letterSpacing: "0.05em",
                      }}>NEW</span>
                    )}
                  </div>

                  {/* Name */}
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <div style={{
                      width: 28, height: 28, borderRadius: "50%",
                      background: `hsl(${(rec.uid.charCodeAt(0) * 37) % 360}, 60%, 35%)`,
                      display: "flex", alignItems: "center", justifyContent: "center",
                      fontSize: 12, fontWeight: 700, color: "#fff", flexShrink: 0,
                    }}>
                      {rec.name !== "Unknown" ? rec.name[0] : "?"}
                    </div>
                    <span style={{ fontSize: 14, color: rec.name !== "Unknown" ? "#e2e8f0" : "#475569" }}>
                      {rec.name}
                    </span>
                  </div>

                  <span style={{ fontSize: 13, color: "#64748b" }}>{formatDate(rec.timestamp)}</span>
                  <span style={{ fontSize: 13, color: fresh ? "#4ade80" : "#64748b", fontFamily: "'Space Mono', monospace" }}>
                    {formatTime(rec.timestamp)}
                  </span>
                </div>
              );
            })
          )}
        </div>

        {records.length > 0 && (
          <div style={{ marginTop: 12, fontSize: 12, color: "#334155", textAlign: "right" }}>
            Showing {records.length} record{records.length !== 1 ? "s" : ""} • Auto-refreshes every {POLL_INTERVAL / 1000}s
          </div>
        )}
      </div>

      {showModal && <RegisterModal onClose={() => setShowModal(false)} onSave={() => fetchData()} />}
    </div>
  );
}
