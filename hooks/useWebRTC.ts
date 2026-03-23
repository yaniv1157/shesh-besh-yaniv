"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";

const ICE_SERVERS = [
  { urls: "stun:stun.l.google.com:19302" },
  { urls: "stun:stun1.l.google.com:19302" },
];

export type WebRTCStatus = "idle" | "connecting" | "connected" | "error";

export function useWebRTC(roomId: string | null, isHost: boolean) {
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const [status, setStatus] = useState<WebRTCStatus>("idle");
  const [isMuted, setIsMuted] = useState(false);
  const [isCamOff, setIsCamOff] = useState(false);
  const [mediaError, setMediaError] = useState<string | null>(null);

  const pcRef = useRef<RTCPeerConnection | null>(null);
  const channelRef = useRef<ReturnType<
    ReturnType<typeof createClient>["channel"]
  > | null>(null);

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      localStream?.getAudioTracks().forEach((t) => {
        t.enabled = !next;
      });
      return next;
    });
  }, [localStream]);

  const toggleCam = useCallback(() => {
    setIsCamOff((prev) => {
      const next = !prev;
      localStream?.getVideoTracks().forEach((t) => {
        t.enabled = !next;
      });
      return next;
    });
  }, [localStream]);

  useEffect(() => {
    if (!roomId) return;

    let cancelled = false;

    async function init() {
      // Check for browser support
      if (
        typeof navigator === "undefined" ||
        !navigator.mediaDevices?.getUserMedia
      ) {
        setMediaError("הדפדפן שלך אינו תומך בשיחות וידאו");
        setStatus("error");
        return;
      }

      try {
        // Get local media — graceful fallback if denied
        let stream: MediaStream;
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: true,
          });
        } catch (mediaErr) {
          const errName =
            mediaErr instanceof Error ? mediaErr.name : "UnknownError";
          if (
            errName === "NotAllowedError" ||
            errName === "PermissionDeniedError"
          ) {
            setMediaError("אנא אשר גישה למצלמה ולמיקרופון בדפדפן");
          } else if (errName === "NotFoundError") {
            setMediaError("לא נמצאה מצלמה או מיקרופון במכשיר");
          } else {
            setMediaError("לא ניתן לגשת למצלמה — בדוק הרשאות");
          }
          setStatus("error");
          return;
        }

        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        setLocalStream(stream);
        setStatus("connecting");

        // Create peer connection
        const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
        pcRef.current = pc;

        // Add local tracks to the peer connection
        stream.getTracks().forEach((track) => pc.addTrack(track, stream));

        // Set up remote stream receiver
        const remote = new MediaStream();
        setRemoteStream(remote);
        pc.ontrack = (e) => {
          e.streams[0]?.getTracks().forEach((t) => remote.addTrack(t));
          setStatus("connected");
        };

        // Supabase Realtime as signaling channel
        const supabase = createClient();
        const channel = supabase.channel(`webrtc:${roomId}`, {
          config: { broadcast: { self: false } },
        });
        channelRef.current = channel;

        // Send ICE candidates to the other peer
        pc.onicecandidate = ({ candidate }) => {
          if (candidate) {
            channel.send({
              type: "broadcast",
              event: "ice",
              payload: {
                from: isHost ? "host" : "guest",
                candidate: candidate.toJSON(),
              },
            });
          }
        };

        // Guest receives offer from host → creates answer
        channel.on("broadcast", { event: "offer" }, async ({ payload }) => {
          if (isHost) return;
          try {
            await pc.setRemoteDescription(
              new RTCSessionDescription(payload.sdp)
            );
            const answer = await pc.createAnswer();
            await pc.setLocalDescription(answer);
            channel.send({
              type: "broadcast",
              event: "answer",
              payload: { sdp: pc.localDescription },
            });
          } catch (err) {
            console.error("[WebRTC] Failed to handle offer:", err);
          }
        });

        // Host receives answer from guest
        channel.on("broadcast", { event: "answer" }, async ({ payload }) => {
          if (!isHost) return;
          try {
            await pc.setRemoteDescription(
              new RTCSessionDescription(payload.sdp)
            );
          } catch (err) {
            console.error("[WebRTC] Failed to handle answer:", err);
          }
        });

        // Exchange ICE candidates
        channel.on("broadcast", { event: "ice" }, async ({ payload }) => {
          const expectedFrom = isHost ? "guest" : "host";
          if (payload.from !== expectedFrom) return;
          try {
            await pc.addIceCandidate(new RTCIceCandidate(payload.candidate));
          } catch {
            // Stale candidates are safe to ignore
          }
        });

        await channel.subscribe();

        // Host initiates the offer after the channel is ready
        if (isHost) {
          const offer = await pc.createOffer();
          await pc.setLocalDescription(offer);
          channel.send({
            type: "broadcast",
            event: "offer",
            payload: { sdp: pc.localDescription },
          });
        }
      } catch (err) {
        console.error("[WebRTC] Unexpected init error:", err);
        if (!cancelled) {
          setMediaError("שגיאה לא צפויה — נסה לרענן את הדף");
          setStatus("error");
        }
      }
    }

    init();

    return () => {
      cancelled = true;
      pcRef.current?.close();
      pcRef.current = null;
      channelRef.current?.unsubscribe();
      channelRef.current = null;
      // Stop all local tracks to release camera/mic
      localStream?.getTracks().forEach((t) => t.stop());
      setLocalStream(null);
      setRemoteStream(null);
      setStatus("idle");
      setMediaError(null);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomId, isHost]);

  return {
    localStream,
    remoteStream,
    status,
    isMuted,
    isCamOff,
    toggleMute,
    toggleCam,
    mediaError,
  };
}
