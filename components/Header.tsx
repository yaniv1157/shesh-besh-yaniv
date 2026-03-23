"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { User } from "@supabase/supabase-js";

const navLinks = [
  { href: "/play", label: "משחק" },
  { href: "/tournaments", label: "טורנירים" },
  { href: "/forum", label: "פורום" },
  { href: "/rankings", label: "דירוג שחקנים" },
];

export function Header() {
  const [user, setUser] = useState<User | null>(null);
  const router = useRouter();

  useEffect(() => {
    const supabase = createClient();

    supabase.auth.getUser().then(({ data }) => setUser(data.user));

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => listener.subscription.unsubscribe();
  }, []);

  const handleLogout = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/");
    router.refresh();
  };

  const username = user?.user_metadata?.username ?? user?.email?.split("@")[0] ?? "שחקן";

  return (
    <header style={{ background: "#2a5a82", borderBottom: "1px solid rgba(0,200,255,0.25)", position: "sticky", top: 0, zIndex: 50, boxShadow: "0 4px 20px rgba(0,0,0,0.3)" }}>
      <div style={{ maxWidth: 1200, margin: "0 auto", padding: "0 24px", height: 64, display: "flex", alignItems: "center", justifyContent: "space-between" }}>

        {/* Logo + site name */}
        <Link href="/" style={{ textDecoration: "none" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <video
              src="/logo-animation.mp4"
              autoPlay loop muted playsInline
              style={{ height: 44, width: "auto", borderRadius: 6 }}
            />
            <div style={{ fontSize: 20, fontWeight: 900, color: "white", letterSpacing: 1 }}>
              שש בש <span style={{ color: "#00C8FF" }}>יניב</span>
            </div>
          </div>
        </Link>

        {/* Nav */}
        <nav style={{ display: "flex", gap: 32, alignItems: "center" }}>
          {navLinks.map((link) => (
            <Link key={link.href} href={link.href}
              style={{ color: "#7aaac8", fontSize: 14, fontWeight: 500, textDecoration: "none", transition: "color 0.2s" }}
              onMouseEnter={e => (e.currentTarget.style.color = "#00C8FF")}
              onMouseLeave={e => (e.currentTarget.style.color = "#7aaac8")}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        {/* Auth area */}
        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          {user ? (
            <>
              {/* Avatar + username */}
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <div style={{
                  width: 34, height: 34, borderRadius: "50%",
                  background: "linear-gradient(135deg, #0080AA, #00C8FF)",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontSize: 14, fontWeight: 900, color: "white",
                }}>
                  {username[0].toUpperCase()}
                </div>
                <span style={{ color: "white", fontSize: 14, fontWeight: 600 }}>
                  {username}
                </span>
              </div>

              {/* Logout */}
              <button onClick={handleLogout} style={{
                color: "#7aaac8", fontSize: 13, fontWeight: 500,
                background: "none", border: "1px solid rgba(0,200,255,0.2)",
                padding: "7px 14px", borderRadius: 6, cursor: "pointer",
                fontFamily: "Rubik, sans-serif",
              }}>
                יציאה
              </button>
            </>
          ) : (
            <>
              <Link href="/login" style={{
                color: "#7aaac8", fontSize: 14, fontWeight: 500, textDecoration: "none",
                padding: "8px 16px", borderRadius: 6, border: "1px solid rgba(0,200,255,0.2)",
              }}>
                כניסה
              </Link>
              <Link href="/register" style={{
                background: "linear-gradient(135deg, #0080AA, #00C8FF)",
                color: "white", fontSize: 14, fontWeight: 700, textDecoration: "none",
                padding: "9px 20px", borderRadius: 6,
                boxShadow: "0 0 20px rgba(0,200,255,0.3)",
              }}>
                הרשמה חינם ⚡
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
