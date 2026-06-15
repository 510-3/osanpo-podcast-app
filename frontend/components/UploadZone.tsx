"use client";

import { useRef, useState, useCallback } from "react";

interface Props {
  onFileSelect: (file: File) => void;
  disabled?: boolean;
}

export default function UploadZone({ onFileSelect, disabled }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const handleFile = useCallback((file: File) => {
    const ext = file.name.split(".").pop()?.toLowerCase();
    if (!["m4a", "mp3", "wav", "aac", "ogg"].includes(ext ?? "")) {
      alert("対応フォーマット: m4a, mp3, wav, aac, ogg");
      return;
    }
    if (file.size > 500 * 1024 * 1024) {
      alert("ファイルサイズは500MB以下にしてください");
      return;
    }
    onFileSelect(file);
  }, [onFileSelect]);

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }, [handleFile]);

  return (
    <div
      className={`relative border-2 border-dashed rounded-3xl p-10 text-center transition-all duration-200 cursor-pointer
        ${dragging ? "border-purple-400 bg-purple-500/20" : "border-white/30 bg-white/5"}
        ${disabled ? "pointer-events-none opacity-50" : "active:scale-98"}
      `}
      onClick={() => inputRef.current?.click()}
      onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={onDrop}
    >
      <input
        ref={inputRef}
        type="file"
        accept="audio/*,.m4a,.mp3,.wav,.aac"
        className="hidden"
        onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); }}
        disabled={disabled}
      />
      <div className="text-6xl mb-4">🎙️</div>
      <p className="text-white font-semibold text-lg mb-1">タップして音声ファイルを選択</p>
      <p className="text-white/50 text-sm">またはここにドラッグ＆ドロップ</p>
      <p className="text-white/30 text-xs mt-3">m4a / mp3 / wav &nbsp;•&nbsp; 最大500MB</p>
    </div>
  );
}
