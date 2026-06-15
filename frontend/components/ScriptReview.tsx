"use client";

import { useState } from "react";

interface ScriptLine {
  speaker: string;
  line: string;
}

interface Props {
  jobId: string;
  script: ScriptLine[];
  onConfirm: () => void;
}

export default function ScriptReview({ jobId, script, onConfirm }: Props) {
  const [lines, setLines] = useState<ScriptLine[]>(script);
  const [editingIdx, setEditingIdx] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);

  const updateLine = (i: number, text: string) => {
    setLines(prev => prev.map((l, idx) => idx === i ? { ...l, line: text } : l));
  };

  const handleConfirm = async () => {
    setLoading(true);
    try {
      await fetch(`/api/jobs/${jobId}/script`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ script: lines }),
      });
      await fetch(`/api/jobs/${jobId}/generate-tts`, { method: "POST" });
      onConfirm();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="glass-card p-4">
        <h2 className="font-bold text-lg mb-1">台本を確認してください</h2>
        <p className="text-white/60 text-sm">行をタップして編集できます</p>
      </div>

      <div className="space-y-2 max-h-[50vh] overflow-y-auto pr-1">
        {lines.map((item, i) => {
          const isA = item.speaker === "SPEAKER_A";
          return (
            <div key={i} className={`flex ${isA ? "justify-end" : "justify-start"}`}>
              <div
                className={`max-w-[80%] px-4 py-3 rounded-2xl cursor-pointer transition-all
                  ${isA
                    ? "bg-gradient-to-br from-purple-500 to-pink-500 rounded-br-sm"
                    : "bg-white/15 rounded-bl-sm"
                  }
                  ${editingIdx === i ? "ring-2 ring-white/50" : ""}
                `}
                onClick={() => setEditingIdx(editingIdx === i ? null : i)}
              >
                <p className="text-xs text-white/60 mb-1">
                  {isA ? "話者A" : "話者B"}
                </p>
                {editingIdx === i ? (
                  <textarea
                    className="bg-transparent text-white text-sm w-full resize-none outline-none min-h-[60px]"
                    value={item.line}
                    onChange={(e) => updateLine(i, e.target.value)}
                    autoFocus
                    onClick={(e) => e.stopPropagation()}
                  />
                ) : (
                  <p className="text-sm leading-relaxed">{item.line}</p>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="space-y-3 pt-2">
        <button className="btn-primary" onClick={handleConfirm} disabled={loading}>
          {loading ? "生成中..." : "🎙️ この台本でPodcastを作る"}
        </button>
      </div>
    </div>
  );
}
