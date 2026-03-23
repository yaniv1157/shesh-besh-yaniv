"use client";
const tournaments = [
  { name: "אליפות ישראל — אביב 2025", players: 32, joined: 28, prize: "🥇 תואר אלוף", status: "פעיל", date: "22.3.2025" },
  { name: "טורניר מהיר — שישי בצהריים", players: 16, joined: 12, prize: "🎖 תעודת כבוד", status: "פעיל", date: "22.3.2025" },
  { name: "טורניר מתחילים — ברוכים הבאים", players: 8, joined: 5, prize: "🌟 עיטור כסף", status: "נרשמים", date: "25.3.2025" },
  { name: "ליגת הסופ\"ש — מרץ", players: 64, joined: 64, prize: "🏆 גביע מרץ", status: "הסתיים", date: "15.3.2025" },
];

export default function TournamentsPage() {
  return (
    <div style={{ minHeight: "100vh", padding: "50px 24px" }}>
      <div style={{ maxWidth: 900, margin: "0 auto" }}>
        <h1 style={{ fontSize: 36, fontWeight: 900, marginBottom: 8, textAlign: "center" }}>טורנירים</h1>
        <p style={{ color: "#7aaac8", textAlign: "center", marginBottom: 44, fontSize: 15 }}>
          הצטרף לטורניר, תתחרה, תנצח
        </p>

        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {tournaments.map((t, i) => (
            <div key={i} style={{
              background: "#162e48", border: "1px solid rgba(0,200,255,0.12)",
              borderRadius: 12, padding: "22px 24px",
              display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16,
            }}>
              <div style={{ flex: 1 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}>
                  <h3 style={{ fontSize: 16, fontWeight: 700 }}>{t.name}</h3>
                  <span style={{
                    fontSize: 10, padding: "3px 10px", borderRadius: 20, fontWeight: 700,
                    background: t.status === "פעיל" ? "rgba(0,255,100,0.12)" : t.status === "נרשמים" ? "rgba(0,200,255,0.12)" : "rgba(255,255,255,0.06)",
                    color: t.status === "פעיל" ? "#00ff88" : t.status === "נרשמים" ? "#00C8FF" : "#3a6080",
                    border: `1px solid ${t.status === "פעיל" ? "rgba(0,255,100,0.3)" : t.status === "נרשמים" ? "rgba(0,200,255,0.3)" : "rgba(255,255,255,0.1)"}`,
                  }}>
                    {t.status}
                  </span>
                </div>
                <div style={{ display: "flex", gap: 20, fontSize: 13, color: "#7aaac8" }}>
                  <span>👥 {t.joined}/{t.players} שחקנים</span>
                  <span>📅 {t.date}</span>
                  <span>{t.prize}</span>
                </div>
              </div>

              {/* Progress bar */}
              <div style={{ width: 120, flexShrink: 0 }}>
                <div style={{ height: 6, background: "rgba(255,255,255,0.08)", borderRadius: 3, overflow: "hidden", marginBottom: 4 }}>
                  <div style={{
                    height: "100%", borderRadius: 3,
                    width: `${(t.joined / t.players) * 100}%`,
                    background: "linear-gradient(90deg, #0080AA, #00C8FF)",
                  }} />
                </div>
                <div style={{ fontSize: 11, color: "#3a6080", textAlign: "center" }}>{t.joined}/{t.players}</div>
              </div>

              <button disabled={t.status === "הסתיים"} style={{
                background: t.status === "הסתיים" ? "rgba(255,255,255,0.04)" : "linear-gradient(135deg,#0080AA,#00C8FF)",
                color: t.status === "הסתיים" ? "#3a6080" : "white",
                border: "none", padding: "10px 22px", borderRadius: 8,
                fontSize: 13, fontWeight: 700, cursor: t.status === "הסתיים" ? "not-allowed" : "pointer",
                fontFamily: "Rubik, sans-serif", whiteSpace: "nowrap",
              }}>
                {t.status === "הסתיים" ? "הסתיים" : "הצטרף"}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
