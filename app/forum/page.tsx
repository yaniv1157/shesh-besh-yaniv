"use client";
const posts = [
  { title: "🏆 תוצאות אליפות ישראל — חגיגות!", author: "יניב מ.", time: "לפני שעה", replies: 24, category: "חדשות טורנירים" },
  { title: "טיפ: איך לשחק עם הגמל ב-hit and run", author: "דני כ.", time: "לפני 3 שעות", replies: 11, category: "אסטרטגיה" },
  { title: "הצטרפו לטורניר מהיר ביום שישי!", author: "Admin", time: "לפני 5 שעות", replies: 37, category: "אירועים" },
  { title: "שאלה: מה עדיף — לתפוס מוקדם או לברוח?", author: "שרה ל.", time: "אתמול", replies: 8, category: "שאלות" },
  { title: "📊 סיכום חודש מרץ — נתוני שחקנים", author: "Admin", time: "אתמול", replies: 5, category: "חדשות" },
];

const categories = ["הכל", "חדשות טורנירים", "אסטרטגיה", "אירועים", "שאלות", "חדשות"];

export default function ForumPage() {
  return (
    <div style={{ minHeight: "100vh", padding: "50px 24px" }}>
      <div style={{ maxWidth: 900, margin: "0 auto" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 30 }}>
          <div>
            <h1 style={{ fontSize: 36, fontWeight: 900, marginBottom: 4 }}>פורום קהילתי</h1>
            <p style={{ color: "#7aaac8", fontSize: 14 }}>חדשות טורנירים, אסטרטגיות ודיונים</p>
          </div>
          <button style={{
            background: "linear-gradient(135deg,#0080AA,#00C8FF)", color: "white",
            border: "none", padding: "11px 22px", borderRadius: 8, fontSize: 14,
            fontWeight: 700, cursor: "pointer", fontFamily: "Rubik, sans-serif",
          }}>
            + פוסט חדש
          </button>
        </div>

        {/* Category filter */}
        <div style={{ display: "flex", gap: 8, marginBottom: 28, flexWrap: "wrap" }}>
          {categories.map((cat, i) => (
            <button key={cat} style={{
              background: i === 0 ? "rgba(0,200,255,0.15)" : "rgba(255,255,255,0.05)",
              border: `1px solid ${i === 0 ? "rgba(0,200,255,0.4)" : "rgba(255,255,255,0.1)"}`,
              color: i === 0 ? "#00C8FF" : "#7aaac8",
              padding: "7px 16px", borderRadius: 20, fontSize: 13,
              fontWeight: i === 0 ? 700 : 400, cursor: "pointer", fontFamily: "Rubik, sans-serif",
            }}>
              {cat}
            </button>
          ))}
        </div>

        {/* Posts */}
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {posts.map((post, i) => (
            <div key={i} style={{
              background: "#162e48", border: "1px solid rgba(0,200,255,0.1)",
              borderRadius: 10, padding: "18px 22px",
              display: "flex", alignItems: "center", justifyContent: "space-between",
              cursor: "pointer", transition: "border-color 0.2s",
            }}
              onMouseEnter={e => (e.currentTarget.style.borderColor = "rgba(0,200,255,0.35)")}
              onMouseLeave={e => (e.currentTarget.style.borderColor = "rgba(0,200,255,0.1)")}
            >
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}>
                  <span style={{
                    fontSize: 10, padding: "2px 8px", borderRadius: 20,
                    background: "rgba(0,200,255,0.1)", color: "#00C8FF",
                    border: "1px solid rgba(0,200,255,0.25)", fontWeight: 600,
                  }}>
                    {post.category}
                  </span>
                </div>
                <h3 style={{ fontSize: 15, fontWeight: 600, marginBottom: 4 }}>{post.title}</h3>
                <div style={{ fontSize: 12, color: "#3a6080" }}>
                  {post.author} · {post.time}
                </div>
              </div>
              <div style={{ textAlign: "center", flexShrink: 0 }}>
                <div style={{ fontSize: 18, fontWeight: 800, color: "#00C8FF" }}>{post.replies}</div>
                <div style={{ fontSize: 11, color: "#3a6080" }}>תגובות</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
