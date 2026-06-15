"use client";

import { useRef, useState, useEffect } from "react";

interface Props {
  jobId: string;
}

export default function AudioPlayer({ jobId }: Props) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [copied, setCopied] = useState(false);

  const downloadUrl = `/api/jobs/${jobId}/download`;

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const onTime = () => setCurrentTime(audio.currentTime);
    const onLoad = () => setDuration(audio.duration);
    const onEnd = () => setPlaying(false);
    audio.addEventListener("timeupdate", onTime);
    audio.addEventListener("loadedmetadata", onLoad);
    audio.addEventListener("ended", onEnd);
    return () => {
      audio.removeEventListener("timeupdate", onTime);
      audio.removeEventListener("loadedmetadata", onLoad);
      audio.removeEventListener("ended", onEnd);
    };
  }, []);

  const togglePlay = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (playing) { audio.pause(); setPlaying(false); }
    else { audio.play(); setPlaying(true); }
  };

  const seek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = Number(e.target.value);
    setCurrentTime(audio.currentTime);
  };

  const fmt = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = Math.floor(s % 60);
    return `${m}:${sec.toString().padStart(2, "0")}`;
  };

  const copyLink = async () => {
    const url = `${window.location.origin}${downloadUrl}`;
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className="space-y-4">
      <div className="glass-card p-6 text-center">
        <div className="text-5xl mb-4">🎧</div>
        <p className="font-bold text-lg mb-6">Podcastが完成しました！</p>

        <audio ref={audioRef} src={downloadUrl} preload="metadata" />

        <button
          onClick={togglePlay}
          className="w-20 h-20 rounded-full bg-gradient-to-br from-purple-500 to-pink-500
                     flex items-center justify-center mx-auto mb-6 text-3xl
                     active:scale-90 transition-transform duration-100 shadow-lg"
        >
          {playing ? "⏸" : "▶️"}
        </button>

        <div className="space-y-2">
          <input
            type="range"
            min={0}
            max={duration || 100}
            value={currentTime}
            onChange={seek}
            className="w-full accent-purple-400 h-2 cursor-pointer"
          />
          <div className="flex justify-between text-white/60 text-sm">
            <span>{fmt(currentTime)}</span>
            <span>{fmt(duration)}</span>
          </div>
        </div>
      </div>

      <a href={downloadUrl} download className="block">
        <button className="btn-primary">⬇️ MP3をダウンロード</button>
      </a>

      <button className="btn-secondary" onClick={copyLink}>
        {copied ? "✅ リンクをコピーしました！" : "🔗 友達にシェア（リンクをコピー）"}
      </button>
    </div>
  );
}
