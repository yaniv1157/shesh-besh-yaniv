"use client";
import { useState, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import styles from "./page.module.css";

const winsOptions = [
  { wins: 3, label: "3 ניצחונות", desc: "מהיר ותחרותי", badge: "פופולרי", badgeVariant: "cyan" as const, icon: "⚡" },
  { wins: 5, label: "5 ניצחונות", desc: "משחק רגיל", badge: null, badgeVariant: null, icon: "🎯" },
  { wins: 7, label: "7 ניצחונות", desc: "מאתגר ומעמיק", badge: "מקצועי", badgeVariant: "purple" as const, icon: "🏆" },
];

const activeGames = [
  { player1: "דני כ.", player2: "מיכאל ר.", score: "3:2", mode: "עד 7" },
  { player1: "שרה ל.", player2: "אבי מ.", score: "1:0", mode: "עד 3" },
  { player1: "יוסי ב.", player2: "רחל ש.", score: "2:2", mode: "עד 5" },
];

type GameMode = "computer" | "human";

/** Generate a short random room ID — 8 uppercase alphanumeric chars */
function generateRoomId(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let result = "";
  for (let i = 0; i < 8; i++) {
    result += chars[Math.floor(Math.random() * chars.length)];
  }
  return result;
}

export default function PlayPage() {
  const [mode, setMode] = useState<GameMode | null>(null);
  const [roomId] = useState<string>(generateRoomId);
  const [copied, setCopied] = useState(false);
  const router = useRouter();
  const modeSectionRef = useRef<HTMLDivElement>(null);

  const triggerShake = useCallback(() => {
    const el = modeSectionRef.current;
    if (!el) return;
    el.animate(
      [
        { transform: "translateX(0)" },
        { transform: "translateX(-8px)" },
        { transform: "translateX(8px)" },
        { transform: "translateX(-6px)" },
        { transform: "translateX(6px)" },
        { transform: "translateX(0)" },
      ],
      { duration: 500, easing: "ease", fill: "none" }
    );
  }, []);

  const handleStart = (selectedWins: number) => {
    if (!mode) {
      triggerShake();
      return;
    }
    if (mode === "human") {
      router.push(`/play/game?wins=${selectedWins}&vs=human&room=${roomId}&host=true`);
      return;
    }
    router.push(`/play/game?wins=${selectedWins}&vs=${mode}`);
  };

  const getInviteUrl = useCallback(
    (selectedWins: number) => {
      const origin = typeof window !== "undefined" ? window.location.origin : "";
      return `${origin}/play/game?wins=${selectedWins}&vs=human&room=${roomId}&host=false`;
    },
    [roomId]
  );

  const handleCopy = useCallback(
    (selectedWins: number) => {
      const url = getInviteUrl(selectedWins);
      navigator.clipboard.writeText(url).then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2500);
      });
    },
    [getInviteUrl]
  );

  return (
    <div className={styles.page}>
      <div className={styles.inner}>

        {/* Header */}
        <div className={styles.header}>
          <h1 className={styles.title}>🎲 בחר משחק</h1>
          <p className={styles.subtitle}>בחר יריב ואז לחץ על מספר הניצחונות כדי להתחיל</p>
        </div>

        {/* Step 1 — Mode */}
        <div ref={modeSectionRef} className={styles.modeSection}>
          <div className={`${styles.stepLabel} ${styles.stepLabelActive}`}>
            ① בחר יריב
          </div>

          <div className={styles.modeGrid}>

            {/* vs Computer */}
            <div
              onClick={() => setMode("computer")}
              className={`${styles.modeCard} ${mode === "computer" ? styles.modeCardComputerActive : styles.modeCardComputer}`}
            >
              <div className={`${styles.modeIcon} ${mode === "computer" ? styles.modeIconComputer : styles.modeIconDefault}`}>
                🤖
              </div>
              <div>
                <div className={styles.modeCardTitle}>מול המחשב</div>
                <div className={`${styles.modeCardDesc} ${mode === "computer" ? styles.modeCardDescActive : ""}`}>
                  שחק נגד בינה מלאכותית
                </div>
              </div>
              {mode === "computer" && (
                <div className={`${styles.checkBadge} ${styles.checkBadgeComputer}`}>✓</div>
              )}
            </div>

            {/* vs Human */}
            <div
              onClick={() => setMode("human")}
              className={`${styles.modeCard} ${mode === "human" ? styles.modeCardHumanActive : styles.modeCardHuman}`}
            >
              <div className={`${styles.modeIcon} ${mode === "human" ? styles.modeIconHuman : styles.modeIconDefault}`}>
                ⚔️
              </div>
              <div>
                <div className={styles.modeCardTitle}>מול שחקן</div>
                <div className={`${styles.modeCardDesc} ${mode === "human" ? styles.modeCardDescActive : ""}`}>
                  עם שיחת וידאו חיה 🎥
                </div>
              </div>
              {mode === "human" && (
                <div className={`${styles.checkBadge} ${styles.checkBadgeHuman}`}>✓</div>
              )}
            </div>


          </div>

          {/* Invite panel — shown when human mode is selected */}
          {mode === "human" && (
            <div className={styles.invitePanel}>
              <p className={styles.inviteTitle}>
                📋 שתף את הקישור הזה עם החבר שלך — הוא/היא ייכנס/תיכנס ישירות למשחק:
              </p>
              <div className={styles.inviteUrl}>
                {typeof window !== "undefined"
                  ? getInviteUrl(5)
                  : `[origin]/play/game?wins=5&vs=human&room=${roomId}&host=false`}
              </div>
              <div className={styles.inviteActions}>
                <button
                  type="button"
                  onClick={() => handleCopy(5)}
                  className={`${styles.copyBtn} ${copied ? styles.copyBtnCopied : styles.copyBtnDefault}`}
                >
                  {copied ? "✓ הועתק!" : "📋 העתק קישור"}
                </button>
                <span className={styles.roomCode}>
                  קוד חדר: <strong className={styles.roomCodeValue}>{roomId}</strong>
                </span>
              </div>
              <p className={styles.inviteNote}>
                * החיבור נוצר ישירות בין הדפדפנים (WebRTC) — ללא שרת ביניים
              </p>
            </div>
          )}
        </div>

        {/* Step 2 — Wins */}
        <div className={styles.winsSection}>
          <div className={`${styles.stepLabel} ${mode ? styles.stepLabelActive : styles.stepLabelInactive}`}>
            ② בחר עד כמה ניצחונות — לחץ להתחלה מיידית
          </div>

          <div className={styles.winsGrid}>
            {winsOptions.map((opt) => (
              <div
                key={opt.wins}
                onClick={() => handleStart(opt.wins)}
                className={`${styles.winsCard} ${mode ? styles.winsCardEnabled : styles.winsCardDisabled}`}
              >
                {mode && <div className={styles.winsGlowLine} />}

                {opt.badge && opt.badgeVariant && (
                  <div className={`${styles.winsBadge} ${styles[`winsBadge_${opt.badgeVariant}`]}`}>
                    {opt.badge}
                  </div>
                )}

                <div className={styles.winsIcon}>{opt.icon}</div>

                <div className={`${styles.winsNumber} ${mode ? styles.winsNumberEnabled : styles.winsNumberDisabled}`}>
                  {opt.wins}
                </div>

                <div className={`${styles.winsLabel} ${mode ? styles.winsLabelEnabled : styles.winsLabelDisabled}`}>
                  {opt.label}
                </div>
                <div className={`${styles.winsDesc} ${mode ? styles.winsDescEnabled : styles.winsDescDisabled}`}>
                  {opt.desc}
                </div>

                {mode && (
                  <div className={`${styles.winsCta} ${mode === "human" ? styles.winsCtaVideo : styles.winsCtaDefault}`}>
                    {mode === "human" ? "התחל משחק עם חבר ›" : "לחץ להתחלה ›"}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Active games */}
        <div className={styles.activeSection}>
          <div className={styles.activeSectionHeader}>
            <div className={styles.activeDot} />
            <h2 className={styles.activeSectionTitle}>משחקים פעילים עכשיו</h2>
          </div>
          <div className={styles.activeList}>
            {activeGames.map((g, i) => (
              <div key={i} className={styles.activeGameRow}>
                <div className={styles.activeGamePlayers}>
                  <span className={styles.activePlayerName}>{g.player1}</span>
                  <span className={styles.activeVs}>VS</span>
                  <span className={styles.activePlayerName}>{g.player2}</span>
                </div>
                <div className={styles.activeGameMeta}>
                  <span className={styles.activeScore}>{g.score}</span>
                  <span className={styles.activeMode}>{g.mode}</span>
                  <button type="button" className={styles.watchBtn}>צפה 👁</button>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}
