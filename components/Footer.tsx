import Link from "next/link";

export function Footer() {
  return (
    <footer style={{ background: "#2a5a82", borderTop: "1px solid rgba(0,200,255,0.25)" }}>
      <div style={{ maxWidth: 1200, margin: "0 auto", padding: "20px 24px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16 }}>

        <div style={{ fontSize: 18, fontWeight: 900, color: "white", letterSpacing: 2 }}>
          שש בש <span style={{ color: "#00C8FF" }}>יניב</span>
        </div>

        <div style={{ display: "flex", gap: 24 }}>
          <Link href="/privacy" style={{ color: "rgba(255,255,255,0.5)", fontSize: 13, textDecoration: "none" }}>פרטיות</Link>
          <Link href="/terms" style={{ color: "rgba(255,255,255,0.5)", fontSize: 13, textDecoration: "none" }}>תנאי שימוש</Link>
          <Link href="/contact" style={{ color: "rgba(255,255,255,0.5)", fontSize: 13, textDecoration: "none" }}>צור קשר</Link>
        </div>

        <div style={{ fontSize: 12, color: "rgba(255,255,255,0.4)" }}>
          © {new Date().getFullYear()} שש בש יניב · כל הזכויות שמורות
        </div>

      </div>
    </footer>
  );
}
