"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import ProgressSteps from "@/components/ProgressSteps";
import ScriptReview from "@/components/ScriptReview";
import AudioPlayer from "@/components/AudioPlayer";

interface Job {
  status: string;
  step: number;
  error?: string;
  script?: Array<{ speaker: string; line: string }>;
  filename?: string;
}

const POLLING_STATUSES = ["PENDING", "CONVERTING", "TRANSCRIBING", "DIARIZING", "SCRIPTING", "GENERATING_TTS", "MIXING"];

export default function JobPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [job, setJob] = useState<Job | null>(null);
  const [ttsTriggered, setTtsTriggered] = useState(false);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;

    const poll = async () => {
      try {
        const res = await fetch(`/api/jobs/${id}`);
        if (!res.ok) { router.push("/"); return; }
        const data: Job = await res.json();
        setJob(data);
        if (POLLING_STATUSES.includes(data.status)) {
          timer = setTimeout(poll, 2000);
        }
      } catch {
        timer = setTimeout(poll, 3000);
      }
    };

    poll();
    return () => clearTimeout(timer);
  }, [id, router]);

  if (!job) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="w-8 h-8 border-2 border-purple-400 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="py-8 space-y-6">
      <div className="flex items-center gap-3">
        <button onClick={() => router.push("/")} className="text-white/50 text-2xl p-1">←</button>
        <div>
          <h1 className="font-bold text-lg">Podcast生成中</h1>
          {job.filename && <p className="text-white/50 text-sm truncate max-w-[260px]">{job.filename}</p>}
        </div>
      </div>

      {job.status === "ERROR" && (
        <div className="glass-card p-5 border-red-400/40 bg-red-500/10 space-y-4">
          <p className="font-bold text-red-400">エラーが発生しました</p>
          <p className="text-white/70 text-sm">{job.error || "不明なエラーです"}</p>
          <button className="btn-primary" onClick={() => router.push("/")}>
            最初からやり直す
          </button>
        </div>
      )}

      {POLLING_STATUSES.includes(job.status) && (
        <div className="space-y-4">
          <div className="glass-card p-4 flex items-center gap-3">
            <div className="w-5 h-5 border-2 border-purple-400 border-t-transparent rounded-full animate-spin shrink-0" />
            <p className="text-white/80 text-sm">AIが処理中です。少々お待ちください...</p>
          </div>
          <ProgressSteps status={job.status} />
        </div>
      )}

      {job.status === "AWAITING_REVIEW" && job.script && (
        <ScriptReview
          jobId={id}
          script={job.script}
          onConfirm={() => {
            setTtsTriggered(true);
            setJob(prev => prev ? { ...prev, status: "GENERATING_TTS" } : prev);
            const poll = async () => {
              const res = await fetch(`/api/jobs/${id}`);
              const data: Job = await res.json();
              setJob(data);
              if (POLLING_STATUSES.includes(data.status)) setTimeout(poll, 2000);
            };
            setTimeout(poll, 1000);
          }}
        />
      )}

      {job.status === "DONE" && (
        <AudioPlayer jobId={id} />
      )}
    </div>
  );
}
