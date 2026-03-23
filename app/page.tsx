"use client";
import Link from "next/link";

const stats = [
  { value: "12,400+", label: "שחקנים רשומים" },
  { value: "340", label: "משחקים פעילים כעת" },
  { value: "48", label: "טורנירים הושלמו" },
  { value: "🥇", label: "דירוג מקצועי" },
];

const features = [
  { icon: "⚔️", title: "1v1 אחד על אחד", desc: "בחר עד 3, 5 או 7 ניצחונות וצא לקרב" },
  { icon: "🏆", title: "טורנירים", desc: "הצטרף לטורנירים רב-משתתפים ותתחרה על המקום הראשון" },
  { icon: "📰", title: "פורום וחדשות", desc: "חדשות טורנירים, אסטרטגיות ודיונים קהילתיים" },
  { icon: "📊", title: "דירוג שחקנים", desc: "מערכת דירוג חיה — ראה היכן אתה עומד בין כל השחקנים" },
];

export default function HomePage() {
  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>

      {/* HERO */}
      <section className="grid-bg" style={{
        background: "radial-gradient(ellipse at 70% 50%, rgba(0,150,255,0.18) 0%, #1e3a58 60%)",
        padding: "80px 24px 70px",
        position: "relative",
        overflow: "hidden",
      }}>
        {/* Scan line */}
        <div style={{
          position: "absolute", left: 0, right: 0, height: 2,
          background: "linear-gradient(90deg,transparent,rgba(0,200,255,0.6),transparent)",
          animation: "scan 6s linear infinite",
        }} />

        <div style={{ maxWidth: 1200, margin: "0 auto", display: "grid", gridTemplateColumns: "1fr auto", gap: 60, alignItems: "center" }}>
          {/* Text */}
          <div className="animate-fade-up">
            <div style={{
              display: "inline-flex", alignItems: "center", gap: 8,
              background: "rgba(0,200,255,0.1)", border: "1px solid rgba(0,200,255,0.35)",
              color: "#00C8FF", fontSize: 11, padding: "7px 16px",
              borderRadius: 4, letterSpacing: 2, textTransform: "uppercase",
              marginBottom: 24,
            }}>
              <span className="animate-live" style={{ fontSize: 8, color: "#00ff88" }}>●</span>
              340 משחקים פעילים עכשיו
            </div>

            <h1 style={{ fontSize: "clamp(42px, 5vw, 64px)", fontWeight: 900, lineHeight: 1.05, marginBottom: 20 }}>
              הזירה הדיגיטלית<br />
              של{" "}
              <span style={{ color: "#00C8FF", textShadow: "0 0 30px rgba(0,200,255,0.5)" }}>
                שש בש יניב
              </span>
            </h1>

            <p style={{ color: "#7aaac8", fontSize: 16, lineHeight: 1.7, marginBottom: 36, maxWidth: 460 }}>
              תחרות אמיתית. משחקי 1v1. טורנירים. דירוג חי.
              הפלטפורמה הישראלית המובילה לשחקני שש בש — לכל הרמות.
            </p>

            <div style={{ display: "flex", gap: 14, flexWrap: "wrap" }}>
              <Link href="/play" style={{
                background: "linear-gradient(135deg, #0080AA, #00C8FF)",
                color: "white", padding: "14px 36px", borderRadius: 6,
                fontSize: 15, fontWeight: 700, textDecoration: "none",
                boxShadow: "0 0 30px rgba(0,200,255,0.35)",
              }}>
                ⚡ שחק עכשיו
              </Link>
              <Link href="/tournaments" style={{
                background: "rgba(255,255,255,0.08)",
                border: "1px solid rgba(255,255,255,0.15)",
                color: "#cce4f4", padding: "14px 28px", borderRadius: 6,
                fontSize: 15, fontWeight: 600, textDecoration: "none",
              }}>
                צפה בטורנירים
              </Link>
            </div>
          </div>

          {/* Board Preview */}
          <div style={{
            width: 320, height: 260, borderRadius: 10,
            border: "1px solid rgba(0,200,255,0.35)",
            background: "#0f2035", position: "relative", overflow: "hidden",
            boxShadow: "0 0 50px rgba(0,200,255,0.15)",
            flexShrink: 0,
          }}>
            <div className="grid-bg" style={{ position: "absolute", inset: 0, opacity: 0.8 }} />
            <div style={{
              position: "absolute", top: 0, left: 0, right: 0, height: 2,
              background: "linear-gradient(90deg,transparent,rgba(0,200,255,0.9),transparent)",
              animation: "scan 3s linear infinite",
            }} />
            {/* Triangles */}
            <div style={{ position: "absolute", inset: 12, border: "1px solid rgba(0,200,255,0.2)", borderRadius: 4, display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 8 }}>
              <div style={{ display: "flex", justifyContent: "space-between", height: 96 }}>
                {[...Array(12)].map((_, i) => (
                  <div key={i} style={{
                    width: 20, height: 90,
                    clipPath: "polygon(50% 100%,0% 0%,100% 0%)",
                    background: i % 2 === 0
                      ? "linear-gradient(to bottom,rgba(0,200,255,0.8),rgba(0,200,255,0.05))"
                      : "linear-gradient(to bottom,rgba(30,80,180,0.9),rgba(30,80,180,0.05))",
                    ...(i === 5 ? { marginLeft: 12 } : {}),
                  }} />
                ))}
              </div>
              <div style={{ height: 22, background: "rgba(0,200,255,0.07)", borderTop: "1px solid rgba(0,200,255,0.18)", borderBottom: "1px solid rgba(0,200,255,0.18)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 9, letterSpacing: 4, color: "rgba(0,200,255,0.6)" }}>
                ● LIVE ●
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", height: 96, alignItems: "flex-start" }}>
                {[...Array(12)].map((_, i) => (
                  <div key={i} style={{
                    width: 20, height: 90,
                    clipPath: "polygon(50% 0%,0% 100%,100% 100%)",
                    background: i % 2 === 0
                      ? "linear-gradient(to top,rgba(0,200,255,0.8),rgba(0,200,255,0.05))"
                      : "linear-gradient(to top,rgba(30,80,180,0.9),rgba(30,80,180,0.05))",
                    ...(i === 5 ? { marginLeft: 12 } : {}),
                  }} />
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* STATS */}
      <section style={{ background: "#162e48", borderTop: "1px solid rgba(0,200,255,0.1)", borderBottom: "1px solid rgba(0,200,255,0.1)" }}>
        <div style={{ maxWidth: 1200, margin: "0 auto", display: "grid", gridTemplateColumns: "repeat(4,1fr)" }}>
          {stats.map((s, i) => (
            <div key={i} style={{
              padding: "28px 24px", textAlign: "center",
              borderLeft: i > 0 ? "1px solid rgba(0,200,255,0.08)" : "none",
            }}>
              <div style={{ fontSize: 32, fontWeight: 900, color: "#00C8FF", marginBottom: 4 }}>{s.value}</div>
              <div style={{ fontSize: 13, color: "#3a6080" }}>{s.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* FEATURES */}
      <section style={{ padding: "70px 24px", maxWidth: 1200, margin: "0 auto", width: "100%" }}>
        <h2 style={{ fontSize: 34, fontWeight: 900, textAlign: "center", marginBottom: 10 }}>
          כל מה שצריך לשחק שש בש
        </h2>
        <p style={{ color: "#7aaac8", textAlign: "center", marginBottom: 50, fontSize: 15 }}>
          פלטפורמה מלאה לשחקנים ישראלים — מתחילים ועד מקצוענים
        </p>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(2,1fr)", gap: 20 }}>
          {features.map((f, i) => (
            <div key={i} className="animate-fade-up" style={{
              background: "#162e48",
              border: "1px solid rgba(0,200,255,0.12)",
              borderRadius: 12, padding: "28px 24px",
              display: "flex", gap: 18, alignItems: "flex-start",
              transition: "border-color 0.2s",
            }}
              onMouseEnter={e => (e.currentTarget.style.borderColor = "rgba(0,200,255,0.4)")}
              onMouseLeave={e => (e.currentTarget.style.borderColor = "rgba(0,200,255,0.12)")}
            >
              <div style={{
                width: 50, height: 50, borderRadius: 10, flexShrink: 0,
                background: "rgba(0,200,255,0.12)", border: "1px solid rgba(0,200,255,0.25)",
                display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22,
              }}>
                {f.icon}
              </div>
              <div>
                <h3 style={{ fontSize: 17, fontWeight: 700, marginBottom: 6 }}>{f.title}</h3>
                <p style={{ color: "#7aaac8", fontSize: 14, lineHeight: 1.6 }}>{f.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* CTA BANNER */}
      <section style={{
        margin: "0 24px 70px",
        background: "linear-gradient(135deg, #0f2035, #162e48)",
        border: "1px solid rgba(0,200,255,0.2)",
        borderRadius: 16, padding: "50px 40px",
        textAlign: "center",
        maxWidth: 1200, marginLeft: "auto", marginRight: "auto",
        position: "relative", overflow: "hidden",
      }}>
        <div style={{ position: "absolute", top: "50%", left: "50%", transform: "translate(-50%,-50%)", width: 400, height: 300, borderRadius: "50%", background: "radial-gradient(circle,rgba(0,200,255,0.08) 0%,transparent 70%)" }} />
        <h2 style={{ fontSize: 36, fontWeight: 900, marginBottom: 12, position: "relative" }}>
          מוכן לשחק? 🎲
        </h2>
        <p style={{ color: "#7aaac8", fontSize: 16, marginBottom: 30, position: "relative" }}>
          הצטרף לאלפי שחקנים ישראלים — ההרשמה חינמית לגמרי
        </p>
        <Link href="/register" style={{
          background: "linear-gradient(135deg, #0080AA, #00C8FF)",
          color: "white", padding: "15px 44px", borderRadius: 8,
          fontSize: 16, fontWeight: 700, textDecoration: "none",
          boxShadow: "0 0 40px rgba(0,200,255,0.4)",
          position: "relative",
        }}>
          ⚡ הרשמה חינם — שחק עכשיו
        </Link>
      </section>

    </div>
  );
}
