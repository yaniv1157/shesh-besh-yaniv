"use client";

import { useSearchParams, useRouter } from "next/navigation";
import { Suspense, useState, useEffect } from "react";
import { BackgammonBoard } from "@/components/game/BackgammonBoard";
import { VideoBar } from "@/components/game/VideoPanel";
import { useWebRTC } from "@/hooks/useWebRTC";
import { createClient } from "@/lib/supabase/client";
import styles from "./page.module.css";

function GameContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const winsNeeded = Number(searchParams.get("wins") ?? "5");
  const vsComputer = searchParams.get("vs") === "computer";
  const roomId = searchParams.get("room");
  const isHost = searchParams.get("host") === "true";
  const enableVideo = !vsComputer && roomId !== null;

  const [matchScore, setMatchScore] = useState({ p1: 0, p2: 0 });
  const [matchWinner, setMatchWinner] = useState<1 | 2 | null>(null);
  const [playerName, setPlayerName] = useState<string>("שחקן");

  const { localStream, remoteStream, status, isMuted, isCamOff, toggleMute, toggleCam, mediaError } =
    useWebRTC(enableVideo ? roomId : null, isHost);

  useEffect(() => {
    const fetchUser = async () => {
      const supabase = createClient();
      const { data } = await supabase.auth.getUser();
      const name =
        data.user?.user_metadata?.username ??
        data.user?.email?.split("@")[0] ??
        "שחקן";
      setPlayerName(name);
    };
    fetchUser();
  }, []);

  const handleResign = () => {
    const confirmed = window.confirm("האם אתה בטוח שברצונך לכנוע?");
    if (confirmed) router.push("/play");
  };

  const handleGameOver = (winner: 1 | 2, points: number) => {
    setMatchScore((prev) => {
      const next = {
        p1: prev.p1 + (winner === 1 ? points : 0),
        p2: prev.p2 + (winner === 2 ? points : 0),
      };
      if (next.p1 >= winsNeeded) setMatchWinner(1);
      if (next.p2 >= winsNeeded) setMatchWinner(2);
      return next;
    });
  };

  if (matchWinner !== null) {
    const label = matchWinner === 1 ? playerName : vsComputer ? "המחשב" : "שחקן 2";
    return (
      <div className={styles.matchOver}>
        <div className={styles.matchOverTitle}>🏆 {label} ניצח את הטורניר!</div>
        <div className={styles.matchOverScore}>
          תוצאה סופית: {matchScore.p1} – {matchScore.p2}
        </div>
        <div className={styles.matchOverButtons}>
          <button
            type="button"
            className={styles.btnNewTournament}
            onClick={() => { setMatchScore({ p1: 0, p2: 0 }); setMatchWinner(null); }}
          >
            טורניר חדש
          </button>
          <button
            type="button"
            className={styles.btnExit}
            onClick={() => router.push("/play")}
          >
            יציאה
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.pageWrapper}>
      {enableVideo && (
        <VideoBar
          stream={remoteStream}
          label="יריב"
          status={status}
        />
      )}

      <BackgammonBoard
        winsNeeded={winsNeeded}
        matchScore={matchScore}
        vsComputer={vsComputer}
        playerName={playerName}
        onResign={handleResign}
        onGameOver={handleGameOver}
      />

      {enableVideo && (
        <VideoBar
          stream={localStream}
          label={playerName}
          isMirrored
          isMuted={isMuted}
          isCamOff={isCamOff}
          onToggleMute={toggleMute}
          onToggleCam={toggleCam}
          status={status}
        />
      )}
    </div>
  );
}

export default function GamePage() {
  return (
    <Suspense fallback={
      <div className={styles.suspenseFallback}>
        טוען משחק...
      </div>
    }>
      <GameContent />
    </Suspense>
  );
}
