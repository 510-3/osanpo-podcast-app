"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import UploadZone from "@/components/UploadZone";

export default function Home() {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");

  const handleUpload = async () => {
    if (!file) return;
    setUploading(true);
    setError("");

    try {
      const formData = new FormData();
      formData.append("file", file);

      const xhr = new XMLHttpRequest();
      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable) setProgress(Math.round((e.loaded / e.total) * 100));
      };

      const jobId = await new Promise<string>((resolve, reject) => {
        xhr.onload = () => {
          if (xhr.status === 200) {
            resolve(JSON.parse(xhr.responseText).job_id);
          } else {
            reject(new Error(JSON.parse(xhr.responseText).detail || "アップロードに失敗しました"));
          }
        };
        xhr.onerror = () => reject(new Error("ネットワークエラーが発生しました"));
        xhr.open("POST", "/api/upload");
        xhr.send(formData);
      });

      router.push(`/jobs/${jobId}`);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "エラーが発生しました");
      setUploading(false);
    }
  };

  return (
    <div className="flex flex-col min-h-screen min-h-dvh py-12">
      <div className="flex-1 flex flex-col justify-center space-y-8">
        <div className="text-center">
          <div className="text-5xl mb-4">🎙️</div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
            おさんぽPodcast
          </h1>
          <p className="text-white/60 mt-2 text-sm">声の記録を、聴かせたいPodcastに</p>
        </div>

        <UploadZone onFileSelect={setFile} disabled={uploading} />

        {file && !uploading && (
          <div className="glass-card p-4 flex items-center gap-3">
            <div className="text-2xl">🎵</div>
            <div className="flex-1 min-w-0">
              <p className="font-medium truncate">{file.name}</p>
              <p className="text-white/50 text-sm">{(file.size / 1024 / 1024).toFixed(1)} MB</p>
            </div>
            <button onClick={() => setFile(null)} className="text-white/40 text-xl p-1">✕</button>
          </div>
        )}

        {uploading && (
          <div className="glass-card p-4 space-y-2">
            <div className="flex justify-between text-sm">
              <span>アップロード中...</span>
              <span>{progress}%</span>
            </div>
            <div className="w-full bg-white/10 rounded-full h-2">
              <div
                className="h-2 rounded-full bg-gradient-to-r from-purple-500 to-pink-500 transition-all duration-200"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        )}

        {error && (
          <div className="glass-card p-4 border-red-400/40 bg-red-500/10">
            <p className="text-red-400 text-sm">{error}</p>
          </div>
        )}

        {file && !uploading && (
          <button className="btn-primary" onClick={handleUpload}>
            🚀 変換を開始する
          </button>
        )}
      </div>

      <p className="text-center text-white/20 text-xs pb-4">
        音声ファイルは24時間後に自動削除されます
      </p>
    </div>
  );
}
