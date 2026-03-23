"use client";
const players = [
  { rank: 1, name: "יניב מ.", rating: 2340, wins: 187, losses: 42, winRate: "82%" },
  { rank: 2, name: "דני כ.", rating: 2210, wins: 154, losses: 61, winRate: "72%" },
  { rank: 3, name: "שרה ל.", rating: 2180, wins: 201, losses: 88, winRate: "70%" },
  { rank: 4, name: "מיכאל ר.", rating: 2050, wins: 133, losses: 67, winRate: "66%" },
  { rank: 5, name: "אבי מ.", rating: 1980, wins: 98, losses: 55, winRate: "64%" },
  { rank: 6, name: "נועה ג.", rating: 1920, wins: 112, losses: 72, winRate: "61%" },
  { rank: 7, name: "עמיר ד.", rating: 1870, wins: 88, losses: 60, winRate: "59%" },
  { rank: 8, name: "רחל ש.", rating: 1810, wins: 76, losses: 58, winRate: "57%" },
];

const medalColors: Record<number, string> = { 1: "#FFD700", 2: "#C0C0C0", 3: "#CD7F32" };

export default function RankingsPage() {
  return (
    <div style={{ minHeight: "100vh", padding: "50px 24px" }}>
      <div style={{ maxWidth: 800, margin: "0 auto" }}>
        <h1 style={{ fontSize: 36, fontWeight: 900, marginBottom: 8, textAlign: "center" }}>דירוג שחקנים</h1>
        <p style={{ color: "#7aaac8", textAlign: "center", marginBottom: 44, fontSize: 15 }}>
          לוח הדירוג הרשמי — מתעדכן בזמן אמת
        </p>

        {/* Top 3 podium */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 14, marginBottom: 40 }}>
          {players.slice(0, 3).map((p) => (
            <div key={p.rank} style={{
              background: "#162e48", border: `1px solid ${medalColors[p.rank]}44`,
              borderRadius: 12, padding: "22px 16px", textAlign: "center",
              boxShadow: `0 0 20px ${medalColors[p.rank]}22`,
            }}>
              <div style={{ fontSize: 32, marginBottom: 6 }}>{p.rank === 1 ? "🥇" : p.rank === 2 ? "🥈" : "🥉"}</div>
              <div style={{ fontSize: 16, fontWeight: 800, marginBottom: 2 }}>{p.name}</div>
              <div style={{ fontSize: 22, fontWeight: 900, color: medalColors[p.rank] }}>{p.rating}</div>
              <div style={{ fontSize: 12, color: "#3a6080", marginTop: 4 }}>נצחון {p.winRate}</div>
            </div>
          ))}
        </div>

        {/* Full table */}
        <div style={{ background: "#162e48", border: "1px solid rgba(0,200,255,0.12)", borderRadius: 12, overflow: "hidden" }}>
          {/* Header */}
          <div style={{ display: "grid", gridTemplateColumns: "60px 1fr 100px 80px 80px 80px", padding: "14px 20px", borderBottom: "1px solid rgba(0,200,255,0.1)", fontSize: 12, color: "#3a6080", fontWeight: 600 }}>
            <span>מקום</span><span>שחקן</span><span>דירוג</span><span>ניצחונות</span><span>הפסדים</span><span>% נצחון</span>
          </div>
          {players.map((p, i) => (
            <div key={p.rank} style={{
              display: "grid", gridTemplateColumns: "60px 1fr 100px 80px 80px 80px",
              padding: "14px 20px",
              borderBottom: i < players.length - 1 ? "1px solid rgba(0,200,255,0.06)" : "none",
              fontSize: 14, alignItems: "center",
              background: i % 2 === 0 ? "transparent" : "rgba(0,0,0,0.1)",
            }}>
              <span style={{ fontWeight: 700, color: p.rank <= 3 ? medalColors[p.rank] : "#7aaac8" }}>#{p.rank}</span>
              <span style={{ fontWeight: 600 }}>{p.name}</span>
              <span style={{ color: "#00C8FF", fontWeight: 700 }}>{p.rating}</span>
              <span style={{ color: "#00ff88" }}>{p.wins}</span>
              <span style={{ color: "#ff6060" }}>{p.losses}</span>
              <span>{p.winRate}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
