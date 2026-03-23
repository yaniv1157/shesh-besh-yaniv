"use client";

import { useEffect, useRef } from "react";
import styles from "./VideoPanel.module.css";

interface VideoBarProps {
  stream: MediaStream | null;
  label: string;
  isMirrored?: boolean;
  isMuted?: boolean;
  isCamOff?: boolean;
  onToggleMute?: () => void;
  onToggleCam?: () => void;
  status: "idle" | "connecting" | "connected" | "error";
}

export function VideoBar({
  stream,
  label,
  isMirrored,
  isMuted,
  isCamOff,
  onToggleMute,
  onToggleCam,
  status,
}: VideoBarProps) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.srcObject = stream;
    }
  }, [stream]);

  const hasVideo = stream !== null && !isCamOff;
  const firstLetter = label[0]?.toUpperCase() ?? "?";

  return (
    <div className={styles.bar}>
      {hasVideo ? (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted={!!isMirrored}
          className={`${styles.barVideo} ${isMirrored ? styles.barMirrored : ""}`}
        />
      ) : (
        <div className={styles.barNoVideo}>
          <div className={styles.barAvatar}>{firstLetter}</div>
          <span className={styles.barNoVideoText}>
            {status === "connecting" ? "מתחבר..." : status === "error" ? "אין מצלמה" : "ממתין..."}
          </span>
        </div>
      )}

      <div className={styles.barLabel}>
        <span className={styles.barName}>{label}</span>
        <div className={styles.barStatus}>
          {status === "connecting" && (
            <><span className={styles.dotConnecting} /><span className={styles.barStatusText}>מתחבר</span></>
          )}
          {status === "connected" && <span className={styles.dotConnected} />}
          {status === "error" && (
            <><span className={styles.dotError} /><span className={styles.barStatusText}>שגיאה</span></>
          )}
        </div>
      </div>

      {onToggleMute && (
        <div className={styles.barControls}>
          <button
            type="button"
            onClick={onToggleMute}
            className={`${styles.ctrlBtn} ${isMuted ? styles.ctrlBtnActive : ""}`}
            title={isMuted ? "בטל השתקה" : "השתק"}
          >
            {isMuted ? "🔇" : "🎤"}
          </button>
          {onToggleCam && (
            <button
              type="button"
              onClick={onToggleCam}
              className={`${styles.ctrlBtn} ${isCamOff ? styles.ctrlBtnActive : ""}`}
              title={isCamOff ? "הפעל מצלמה" : "כבה מצלמה"}
            >
              {isCamOff ? "📷" : "🎥"}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
