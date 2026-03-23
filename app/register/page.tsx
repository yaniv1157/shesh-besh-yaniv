"use client";
import { useState } from "react";
import Link from "next/link";
import { Player } from "@remotion/player";
import { RegisterAnimation } from "@/components/remotion/RegisterAnimation";
import { createClient } from "@/lib/supabase/client";

type RegisterStatus = "idle" | "loading" | "success" | "error";

export default function RegisterPage() {
  const [form, setForm] = useState({ name: "", email: "", password: "", confirm: "" });
  const [status, setStatus] = useState<RegisterStatus>("idle");
  const [errorMessage, setErrorMessage] = useState("");

  const set = (field: string) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm(prev => ({ ...prev, [field]: e.target.value }));

  const getHebrewError = (message: string): string => {
    if (message.includes("already registered") || message.includes("already exists") || message.includes("User already registered")) {
      return "האימייל כבר רשום, נסה להתחבר";
    }
    if (message.includes("Password should be")) {
      return "הסיסמה חייבת להכיל לפחות 6 תווים";
    }
    if (message.includes("invalid") && message.includes("email")) {
      return "כתובת האימייל אינה תקינה";
    }
    return "שגיאה, נסה שוב מאוחר יותר";
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (form.password !== form.confirm) return;

    setStatus("loading");
    setErrorMessage("");

    const supabase = createClient();

    const { error } = await supabase.auth.signUp({
      email: form.email,
      password: form.password,
      options: {
        data: {
          username: form.name,
        },
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    });

    if (error) {
      setErrorMessage(getHebrewError(error.message));
      setStatus("error");
      return;
    }

    setStatus("success");
  };

  const loading = status === "loading";

  const inputStyle = {
    width: "100%",
    padding: "13px 16px",
    background: "rgba(255,255,255,0.06)",
    border: "1px solid rgba(0,200,255,0.2)",
    borderRadius: 8,
    color: "white",
    fontSize: 15,
    outline: "none",
    fontFamily: "Rubik, sans-serif",
    direction: "rtl" as const,
    transition: "border-color 0.2s",
    boxSizing: "border-box" as const,
  };

  const labelStyle = {
    display: "block" as const,
    fontSize: 13,
    fontWeight: 600 as const,
    color: "#7aaac8",
    marginBottom: 7,
  };

  return (
    <div style={{ minHeight: "100vh", position: "relative", overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center" }}>

      {/* Remotion animated background — full screen */}
      <div style={{ position: "absolute", inset: 0, zIndex: 0 }}>
        <Player
          component={RegisterAnimation}
          durationInFrames={120}
          fps={30}
          compositionWidth={960}
          compositionHeight={600}
          loop
          autoPlay
          controls={false}
          style={{ width: "100%", height: "100%" }}
        />
      </div>

      {/* Light overlay — keep bg visible */}
      <div style={{
        position: "absolute", inset: 0, zIndex: 1,
        background: "rgba(4,10,20,0.35)",
      }} />

      {/* Centered form card */}
      <div style={{
        position: "relative", zIndex: 2,
        width: "100%", maxWidth: 440,
        margin: "40px 16px",
        background: "rgba(20,50,82,0.97)",
        border: "1px solid rgba(0,200,255,0.45)",
        borderRadius: 18,
        padding: "44px 48px",
        boxShadow: "0 0 0 1px rgba(0,200,255,0.1), 0 24px 60px rgba(0,0,0,0.7), 0 0 40px rgba(0,200,255,0.12)",
        direction: "rtl",
        fontFamily: "Rubik, sans-serif",
      }}>

        {/* Corner brackets */}
        {[
          { top: -1, right: -1, borderTop: "2px solid #00C8FF", borderRight: "2px solid #00C8FF", borderRadius: "0 14px 0 0" },
          { top: -1, left: -1, borderTop: "2px solid #00C8FF", borderLeft: "2px solid #00C8FF", borderRadius: "14px 0 0 0" },
          { bottom: -1, right: -1, borderBottom: "2px solid #00C8FF", borderRight: "2px solid #00C8FF", borderRadius: "0 0 14px 0" },
          { bottom: -1, left: -1, borderBottom: "2px solid #00C8FF", borderLeft: "2px solid #00C8FF", borderRadius: "0 0 0 14px" },
        ].map((s, i) => (
          <div key={i} style={{ position: "absolute", width: 20, height: 20, ...s }} />
        ))}

        {/* Header */}
        <div style={{ textAlign: "center", marginBottom: 30 }}>
          <div style={{ fontSize: 12, color: "#00C8FF", letterSpacing: 3, textTransform: "uppercase", marginBottom: 8 }}>
            ● הרשמה חינם ●
          </div>
          <Link href="/" style={{ textDecoration: "none" }}>
            <div style={{ fontSize: 26, fontWeight: 900, color: "white" }}>
              שש בש <span style={{ color: "#00C8FF" }}>יניב</span>
            </div>
          </Link>
          <p style={{ color: "#7aaac8", fontSize: 13, marginTop: 8 }}>
            הצטרף לאלפי שחקנים ישראלים
          </p>
        </div>

        {/* Success state */}
        {status === "success" ? (
          <div style={{
            textAlign: "center",
            padding: "24px 0",
          }}>
            <div style={{ fontSize: 48, marginBottom: 16 }}>📧</div>
            <p style={{ color: "#00C8FF", fontSize: 18, fontWeight: 700, marginBottom: 10 }}>
              נשלח אימות לאימייל שלך
            </p>
            <p style={{ color: "#7aaac8", fontSize: 14, lineHeight: 1.6 }}>
              בדוק את תיבת הדואר שלך ולחץ על הקישור לאישור החשבון
            </p>
            <Link href="/login" style={{
              display: "block",
              marginTop: 24,
              color: "#00C8FF",
              fontWeight: 700,
              fontSize: 14,
              textDecoration: "none",
            }}>
              חזרה לכניסה
            </Link>
          </div>
        ) : (
          /* Form */
          <form onSubmit={handleSubmit}>
            {/* Error message */}
            {status === "error" && errorMessage && (
              <div style={{
                background: "rgba(255,60,60,0.12)",
                border: "1px solid rgba(255,60,60,0.4)",
                borderRadius: 8,
                padding: "10px 14px",
                marginBottom: 16,
                color: "#ff8080",
                fontSize: 13,
                textAlign: "center",
              }}>
                {errorMessage}
              </div>
            )}

            <div style={{ marginBottom: 15 }}>
              <label style={labelStyle}>שם משתמש</label>
              <input
                type="text" required
                value={form.name} onChange={set("name")}
                placeholder="הכנס שם שחקן"
                style={inputStyle}
                onFocus={e => (e.target.style.borderColor = "#00C8FF")}
                onBlur={e => (e.target.style.borderColor = "rgba(0,200,255,0.2)")}
              />
            </div>

            <div style={{ marginBottom: 15 }}>
              <label style={labelStyle}>אימייל</label>
              <input
                type="email" required
                value={form.email} onChange={set("email")}
                placeholder="your@email.com"
                style={inputStyle}
                onFocus={e => (e.target.style.borderColor = "#00C8FF")}
                onBlur={e => (e.target.style.borderColor = "rgba(0,200,255,0.2)")}
              />
            </div>

            <div style={{ marginBottom: 15 }}>
              <label style={labelStyle}>סיסמה</label>
              <input
                type="password" required
                value={form.password} onChange={set("password")}
                placeholder="לפחות 8 תווים"
                style={inputStyle}
                onFocus={e => (e.target.style.borderColor = "#00C8FF")}
                onBlur={e => (e.target.style.borderColor = "rgba(0,200,255,0.2)")}
              />
            </div>

            <div style={{ marginBottom: 24 }}>
              <label style={labelStyle}>אימות סיסמה</label>
              <input
                type="password" required
                value={form.confirm} onChange={set("confirm")}
                placeholder="הכנס שוב את הסיסמה"
                style={{
                  ...inputStyle,
                  borderColor: form.confirm && form.confirm !== form.password
                    ? "rgba(255,100,100,0.5)" : "rgba(0,200,255,0.2)",
                }}
                onFocus={e => (e.target.style.borderColor = "#00C8FF")}
                onBlur={e => (e.target.style.borderColor = "rgba(0,200,255,0.2)")}
              />
              {form.confirm && form.confirm !== form.password && (
                <p style={{ color: "#ff6060", fontSize: 12, marginTop: 5 }}>הסיסמאות אינן תואמות</p>
              )}
            </div>

            <button type="submit" disabled={loading} style={{
              width: "100%", padding: "14px",
              background: loading ? "rgba(0,200,255,0.3)" : "linear-gradient(135deg,#0080AA,#00C8FF)",
              color: "white", border: "none", borderRadius: 8,
              fontSize: 16, fontWeight: 700,
              cursor: loading ? "not-allowed" : "pointer",
              fontFamily: "Rubik, sans-serif",
              boxShadow: loading ? "none" : "0 0 28px rgba(0,200,255,0.4)",
              transition: "all 0.2s",
            }}>
              {loading ? "נרשם..." : "⚡ הרשמה — בחינם"}
            </button>
          </form>
        )}

        <div style={{ display: "flex", alignItems: "center", gap: 12, margin: "22px 0" }}>
          <div style={{ flex: 1, height: 1, background: "rgba(255,255,255,0.08)" }} />
          <span style={{ color: "#3a6080", fontSize: 12 }}>או</span>
          <div style={{ flex: 1, height: 1, background: "rgba(255,255,255,0.08)" }} />
        </div>

        <p style={{ textAlign: "center", color: "#7aaac8", fontSize: 14 }}>
          כבר רשום?{" "}
          <Link href="/login" style={{ color: "#00C8FF", fontWeight: 700, textDecoration: "none" }}>
            כניסה לחשבון
          </Link>
        </p>
      </div>
    </div>
  );
}
