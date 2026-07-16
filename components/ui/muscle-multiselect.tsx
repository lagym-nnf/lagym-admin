"use client";

import { Check, X } from "lucide-react";
import { MUSCLE_GROUPS, isCanonicalMuscle } from "@/lib/muscles";

export function MuscleMultiselect({
  value,
  onChange,
}: {
  value: string[];
  onChange: (value: string[]) => void;
}) {
  const legacyValues = value.filter((v) => !isCanonicalMuscle(v));

  const toggle = (slug: string) => {
    onChange(
      value.includes(slug) ? value.filter((v) => v !== slug) : [...value, slug]
    );
  };

  return (
    <div>
      <div className="grid grid-cols-3 gap-2">
        {MUSCLE_GROUPS.map(({ slug, label }) => {
          const selected = value.includes(slug);
          return (
            <button
              key={slug}
              type="button"
              onClick={() => toggle(slug)}
              className={`flex items-center justify-center gap-1.5 px-2 py-2 rounded-xl border text-sm font-medium transition-colors ${
                selected
                  ? "bg-primary-500 border-primary-500 text-white"
                  : "bg-white border-slate-200 text-slate-600 hover:border-primary-300 hover:bg-primary-50"
              }`}
            >
              {selected && <Check className="h-3.5 w-3.5 flex-shrink-0" />}
              <span className="truncate">{label}</span>
            </button>
          );
        })}
      </div>
      {legacyValues.length > 0 && (
        <div className="mt-2">
          <p className="text-xs text-slate-400 mb-1">
            Legacy values (not shown on the app body map — remove and pick from
            the list above):
          </p>
          <div className="flex flex-wrap gap-1.5">
            {legacyValues.map((v) => (
              <span
                key={v}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-50 text-amber-700 text-xs font-medium"
              >
                {v}
                <button
                  type="button"
                  onClick={() => onChange(value.filter((x) => x !== v))}
                  className="hover:text-amber-900"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
