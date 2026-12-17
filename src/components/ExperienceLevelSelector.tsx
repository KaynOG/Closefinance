import { BookOpen, Check, ChartNoAxesColumnIncreasing, TrendingUp } from "lucide-react";
import { EXPERIENCE_LEVELS, type ExperienceLevel } from "@/lib/experience-levels";

const LEVEL_ICONS = {
  beginner: BookOpen,
  intermediate: ChartNoAxesColumnIncreasing,
  advanced: TrendingUp,
} as const;

export function ExperienceLevelSelector({ value, onChange, idPrefix = "experience" }: {
  value: ExperienceLevel | undefined;
  onChange: (level: ExperienceLevel) => void;
  idPrefix?: string;
}) {
  return (
    <div className="grid gap-2 sm:grid-cols-3" role="radiogroup" aria-label="Nível de experiência com organização financeira">
      {EXPERIENCE_LEVELS.map(level => {
        const active = value === level.id;
        const Icon = LEVEL_ICONS[level.id];
        return (
          <button
            key={level.id}
            id={`${idPrefix}-${level.id}`}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(level.id)}
            className={`relative rounded-xl border p-3 text-left transition-all duration-200 active:scale-[0.98] ${active ? "border-primary bg-primary/15 text-foreground shadow-[var(--shadow-glow-violet)]" : "border-border bg-muted/20 text-muted-foreground hover:border-primary/40 hover:bg-primary/5"}`}
          >
            <span className="flex items-center gap-2">
              <span className={`grid size-8 shrink-0 place-items-center rounded-lg ${active ? "bg-primary text-primary-foreground" : "bg-primary/10 text-primary"}`}>
                <Icon className="size-4" />
              </span>
              <span className="text-sm font-semibold text-foreground">{level.name}</span>
              {active && <Check className="ml-auto size-4 shrink-0 text-primary" aria-hidden="true" />}
            </span>
            <span className="mt-2 block text-[11px] font-mono leading-relaxed">{level.description}</span>
          </button>
        );
      })}
    </div>
  );
}
