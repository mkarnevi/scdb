"use client";

import { formatTimecode } from "@/shared/timecode";
import {
  Alert,
  Button,
  ButtonGroup,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  Typography,
} from "@mui/material";
import { useRef, useState } from "react";

/** One frame at 25 fps, which covers PAL VHS and DVD sources */
const FRAME_SECONDS = 1 / 25;

const STEPS = [
  { label: "−5s", seconds: -5 },
  { label: "−1s", seconds: -1 },
  { label: "−1 frame", seconds: -FRAME_SECONDS },
  { label: "+1 frame", seconds: FRAME_SECONDS },
  { label: "+1s", seconds: 1 },
  { label: "+5s", seconds: 5 },
];

interface VideoFrameDialogProps {
  open: boolean;
  src: string;
  startSeconds: number;
  onClose: () => void;
  onCapture: (file: File) => Promise<void>;
}

/** Pick a frame of a local video and hand it back as a JPEG file */
export default function VideoFrameDialog({
  open,
  src,
  startSeconds,
  onClose,
  onCapture,
}: VideoFrameDialogProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [ready, setReady] = useState(false);
  const [currentTime, setCurrentTime] = useState(startSeconds);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function handleLoadedMetadata() {
    const video = videoRef.current;
    if (!video) return;
    const end = isFinite(video.duration) ? video.duration : startSeconds;
    video.currentTime = Math.min(Math.max(0, startSeconds), end);
  }

  function step(seconds: number) {
    const video = videoRef.current;
    if (!video) return;
    video.pause();
    video.currentTime = Math.max(0, video.currentTime + seconds);
  }

  async function handleUseFrame() {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    video.pause();
    setSaving(true);
    setError(null);

    try {
      // videoWidth/videoHeight are the display size, so non-square pixels
      // in SD sources come out at the right aspect ratio
      const canvas = document.createElement("canvas");
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Canvas isn't available in this browser");
      context.drawImage(video, 0, 0, canvas.width, canvas.height);

      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, "image/jpeg", 0.9),
      );
      if (!blob) throw new Error("Couldn't capture the frame");

      const seconds = Math.floor(video.currentTime);
      const file = new File([blob], `frame-${seconds}s.jpg`, {
        type: "image/jpeg",
      });
      await onCapture(file);
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>Grab a frame</DialogTitle>
      <DialogContent>
        <Stack spacing={2}>
          <video
            ref={videoRef}
            src={src}
            controls
            muted
            playsInline
            preload="metadata"
            onLoadedMetadata={handleLoadedMetadata}
            onSeeked={() => setReady(true)}
            // Starting at 0:00 may not need a seek
            onLoadedData={() => startSeconds <= 0 && setReady(true)}
            onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
            onError={() =>
              setError("Couldn't load the video. Check the video URL.")
            }
            style={{
              width: "100%",
              maxHeight: "60vh",
              background: "#000",
              borderRadius: 8,
            }}
          />
          <Stack
            direction="row"
            spacing={2}
            sx={{ alignItems: "center", flexWrap: "wrap", rowGap: 1 }}
          >
            <ButtonGroup size="small" disabled={!ready || saving}>
              {STEPS.map((s) => (
                <Button key={s.label} onClick={() => step(s.seconds)}>
                  {s.label}
                </Button>
              ))}
            </ButtonGroup>
            <Typography variant="body2" color="text.secondary">
              {formatTimecode(currentTime)}
            </Typography>
          </Stack>
          {error && <Alert severity="error">{error}</Alert>}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={saving}>
          Cancel
        </Button>
        <Button
          variant="contained"
          onClick={() => void handleUseFrame()}
          disabled={!ready || saving}
        >
          {saving ? "Uploading..." : "Use this frame"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
