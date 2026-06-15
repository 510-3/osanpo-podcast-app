"use client";

const STEPS = [
  { key: "CONVERTING",      label: "音声を変換中",     icon: "🔄" },
  { key: "TRANSCRIBING",    label: "文字起こし中",     icon: "📝" },
  { key: "DIARIZING",       label: "話者を識別中",     icon: "👥" },
  { key: "SCRIPTING",       label: "台本を生成中",     icon: "✨" },
  { key: "GENERATING_TTS",  label: "音声を合成中",     icon: "🔊" },
  { key: "MIXING",          label: "Podcastに仕上げ中", icon: "🎧" },
];

const STATUS_ORDER = ["CONVERTING", "TRANSCRIBING", "DIARIZING", "SCRIPTING", "AWAITING_REVIEW", "GENERATING_TTS", "MIXING", "DONE"];

interface Props {
  status: string;
}

export default function ProgressSteps({ status }: Props) {
  const currentIdx = STATUS_ORDER.indexOf(status);

  return (
    <div className="space-y-3">
      {STEPS.map((step, i) => {
        const stepStatusIdx = STATUS_ORDER.indexOf(step.key);
        const isDone = currentIdx > stepStatusIdx;
        const isActive = currentIdx === stepStatusIdx;

        return (
          <div key={step.key} className={`flex items-center gap-4 p-4 rounded-2xl transition-all duration-300
            ${isActive ? "glass-card bg-purple-500/20 border-purple-400/40" : "bg-white/5"}
          `}>
            <div className="w-10 h-10 flex items-center justify-center rounded-full shrink-0
              bg-white/10 text-lg">
              {isDone ? "✅" : isActive ? <Spinner /> : step.icon}
            </div>
            <span className={`font-medium ${isDone ? "text-white/60 line-through" : isActive ? "text-white" : "text-white/40"}`}>
              {step.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}

function Spinner() {
  return (
    <div className="w-5 h-5 border-2 border-purple-400 border-t-transparent rounded-full animate-spin" />
  );
}
