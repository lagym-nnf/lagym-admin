"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Tables } from "@/lib/supabase/types";
import {
  ArrowDown,
  ArrowUp,
  Dumbbell,
  Link2,
  Plus,
  Search,
  TrendingDown,
  Trash2,
  Unlink2,
} from "lucide-react";

type Exercise = Tables<"exercises">;

export type BuilderExercise = {
  entryId?: string; // existing db row id when editing
  exercise: Exercise;
  sets: number;
  reps: number;
  reps_max: number | null; // upper bound when a range like 10-15 is set
  rep_unit: "reps" | "seconds" | "meters" | "calories" | "minutes"; // what the reps value counts (seconds for timed holds, meters for distance)
  duration_seconds: number | null;
  rest_seconds: number;
  notes: string;
  linkedWithPrevious: boolean; // superset chain with the row above
  set_type: "normal" | "dropset" | "amrap" | "emom" | "on_time" | "rep_dropset";
  dropset_count: number | null;
  rep_scheme: string | null; // descending reps like "21-15-9" for rep_dropset
};

// Maximal runs of >=2 rows connected via linkedWithPrevious share an
// incrementing group number; standalone rows get null.
export function computeSupersetGroups(
  rows: BuilderExercise[]
): (number | null)[] {
  const groups: (number | null)[] = rows.map(() => null);
  let nextGroup = 1;
  let runStart = 0;
  for (let i = 1; i <= rows.length; i++) {
    const linked = i < rows.length && rows[i].linkedWithPrevious;
    if (!linked) {
      if (i - runStart >= 2) {
        for (let j = runStart; j < i; j++) groups[j] = nextGroup;
        nextGroup++;
      }
      runStart = i;
    }
  }
  return groups;
}

// Map db rows (joined with exercise) back to builder state; linkedWithPrevious
// is true when the previous row shares the same non-null superset_group.
export function toBuilderExercises(
  dbRows: Array<{
    id: string;
    exercise?: Exercise | null;
    sets: number | null;
    reps: number | null;
    reps_max?: number | null;
    rep_unit?: "reps" | "seconds" | "meters" | "calories" | "minutes" | null;
    duration_seconds?: number | null;
    rest_seconds: number | null;
    notes?: string | null;
    superset_group?: number | null;
    set_type?: "normal" | "dropset" | "amrap" | "emom" | "on_time" | "rep_dropset";
    dropset_count?: number | null;
    rep_scheme?: string | null;
  }>
): BuilderExercise[] {
  return dbRows
    .filter((r) => r.exercise)
    .map((r, i, arr) => ({
      entryId: r.id,
      exercise: r.exercise as Exercise,
      sets: r.sets ?? 3,
      reps: r.reps ?? 12,
      reps_max: r.reps_max ?? null,
      rep_unit: r.rep_unit ?? "reps",
      duration_seconds: r.duration_seconds ?? null,
      rest_seconds: r.rest_seconds ?? 60,
      notes: r.notes || "",
      linkedWithPrevious:
        i > 0 &&
        r.superset_group != null &&
        arr[i - 1].superset_group === r.superset_group,
      set_type: r.set_type || "normal",
      dropset_count: r.dropset_count ?? null,
      rep_scheme: r.rep_scheme ?? null,
    }));
}

export function ExerciseListBuilder({
  exercises,
  value,
  onChange,
}: {
  exercises: Exercise[];
  value: BuilderExercise[];
  onChange: (value: BuilderExercise[]) => void;
}) {
  const [search, setSearch] = useState("");

  const filtered = exercises.filter(
    (e) =>
      e.name.toLowerCase().includes(search.toLowerCase()) &&
      !value.some((v) => v.exercise.id === e.id)
  );

  const addExercise = (exercise: Exercise) => {
    onChange([
      ...value,
      {
        exercise,
        sets: 3,
        reps: 12,
        reps_max: null,
        rep_unit: "reps",
        duration_seconds: null,
        rest_seconds: 60,
        notes: "",
        linkedWithPrevious: false,
        set_type: "normal",
        dropset_count: null,
        rep_scheme: null,
      },
    ]);
    setSearch("");
  };

  const updateRow = (index: number, patch: Partial<BuilderExercise>) => {
    onChange(value.map((row, i) => (i === index ? { ...row, ...patch } : row)));
  };

  const removeRow = (index: number) => {
    const next = value.filter((_, i) => i !== index);
    // The row after the removed one can no longer be linked to a row it never followed
    if (index < next.length && index === 0) {
      next[0] = { ...next[0], linkedWithPrevious: false };
    }
    onChange(next);
  };

  const moveRow = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= value.length) return;
    // Superset chains are positional: swapping rows keeps each position's
    // link flag so group shapes stay put while exercises move through them.
    const flags = value.map((r) => r.linkedWithPrevious);
    const next = [...value];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(
      next.map((row, i) => ({
        ...row,
        linkedWithPrevious: i === 0 ? false : flags[i],
      }))
    );
  };

  // Split into segments: standalone rows or superset runs of >=2
  const segments: { rows: { row: BuilderExercise; index: number }[] }[] = [];
  value.forEach((row, index) => {
    if (index === 0 || !row.linkedWithPrevious) {
      segments.push({ rows: [{ row, index }] });
    } else {
      segments[segments.length - 1].rows.push({ row, index });
    }
  });

  return (
    <div className="space-y-4">
      <div>
        <Label className="mb-3 block">Exercises ({value.length})</Label>
        {value.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No exercises added yet. Search below to add exercises.
          </p>
        ) : (
          <div>
            {segments.map((segment, segIndex) => {
              const isSuperset = segment.rows.length >= 2;
              const firstIndex = segment.rows[0].index;
              return (
                <div key={`seg-${segment.rows[0].row.exercise.id}`}>
                  {segIndex > 0 && (
                    <LinkToggle
                      linked={false}
                      onClick={() =>
                        updateRow(firstIndex, { linkedWithPrevious: true })
                      }
                    />
                  )}
                  <div
                    className={
                      isSuperset
                        ? "border-l-4 border-primary rounded-lg bg-primary/5 pl-2 py-2 pr-0"
                        : undefined
                    }
                  >
                    {isSuperset && (
                      <p className="text-[10px] font-bold tracking-widest text-primary mb-2 pl-1">
                        SUPERSET
                      </p>
                    )}
                    {segment.rows.map(({ row, index }, i) => (
                      <div key={row.exercise.id}>
                        {i > 0 && (
                          <LinkToggle
                            linked
                            onClick={() =>
                              updateRow(index, { linkedWithPrevious: false })
                            }
                          />
                        )}
                        <ExerciseRow
                          row={row}
                          canMoveUp={index > 0}
                          canMoveDown={index < value.length - 1}
                          onMove={(dir) => moveRow(index, dir)}
                          onUpdate={(patch) => updateRow(index, patch)}
                          onRemove={() => removeRow(index)}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
        {value.length >= 2 && (
          <p className="text-xs text-muted-foreground mt-2">
            Use the link button between two exercises to group them into a
            superset.
          </p>
        )}
      </div>

      <div>
        <Label className="mb-2 block">Add Exercise</Label>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search exercises..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        {search && (
          <div className="mt-2 max-h-48 overflow-y-auto border rounded-lg">
            {filtered.slice(0, 10).map((ex) => (
              <button
                key={ex.id}
                type="button"
                onClick={() => addExercise(ex)}
                className="w-full flex items-center gap-3 p-2 hover:bg-muted text-left"
              >
                <Dumbbell className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm">{ex.name}</span>
                <Plus className="h-4 w-4 ml-auto text-primary" />
              </button>
            ))}
            {filtered.length === 0 && (
              <p className="text-sm text-muted-foreground p-3">
                No matching exercises.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// Reps (or seconds/meters, per the unit toggle): accepts a single number
// ("12") or a range ("10-15"). While typing, the last valid value stays
// committed; the text normalizes on blur.
function RepsInput({
  reps,
  repsMax,
  onCommit,
}: {
  reps: number;
  repsMax: number | null;
  onCommit: (reps: number, repsMax: number | null) => void;
}) {
  const format = (r: number, m: number | null) =>
    m != null ? `${r}-${m}` : `${r}`;
  const [text, setText] = useState(format(reps, repsMax));
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!focused) setText(format(reps, repsMax));
  }, [reps, repsMax, focused]);

  const handleChange = (raw: string) => {
    setText(raw);
    const match = raw.trim().match(/^(\d+)(?:\s*-\s*(\d+))?$/);
    if (!match) return;
    const lo = parseInt(match[1], 10);
    const hi = match[2] ? parseInt(match[2], 10) : null;
    if (lo < 1) return;
    if (hi == null || hi === lo) onCommit(lo, null);
    else onCommit(Math.min(lo, hi), Math.max(lo, hi));
  };

  return (
    <Input
      value={text}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      onChange={(e) => handleChange(e.target.value)}
      className="w-16 h-8 text-center"
      title='Reps, seconds, or meters — a number ("12") or a range ("10-15")'
      placeholder="10-15"
      inputMode="numeric"
    />
  );
}

function LinkToggle({
  linked,
  onClick,
}: {
  linked: boolean;
  onClick: () => void;
}) {
  return (
    <div className="flex justify-center py-0.5">
      <button
        type="button"
        onClick={onClick}
        title={
          linked ? "Remove from superset" : "Link with previous (superset)"
        }
        className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold transition-colors ${
          linked
            ? "bg-primary text-primary-foreground hover:bg-primary/80"
            : "bg-slate-100 text-slate-400 hover:bg-primary/10 hover:text-primary"
        }`}
      >
        {linked ? (
          <>
            <Unlink2 className="h-3 w-3" /> unlink
          </>
        ) : (
          <>
            <Link2 className="h-3 w-3" /> superset
          </>
        )}
      </button>
    </div>
  );
}

function ExerciseRow({
  row,
  canMoveUp,
  canMoveDown,
  onMove,
  onUpdate,
  onRemove,
}: {
  row: BuilderExercise;
  canMoveUp: boolean;
  canMoveDown: boolean;
  onMove: (direction: -1 | 1) => void;
  onUpdate: (patch: Partial<BuilderExercise>) => void;
  onRemove: () => void;
}) {
  const isDropset = row.set_type === "dropset";
  const isRepDropset = row.set_type === "rep_dropset";
  const isAmrap = row.set_type === "amrap";
  const isEmom = row.set_type === "emom";
  const specialLabel = isDropset
    ? `DROPSET${row.dropset_count ? ` ×${row.dropset_count}` : ""}`
    : isRepDropset
      ? `DROPSET ${row.rep_scheme || "21-15-9"}`
      : isAmrap
        ? `AMRAP ${Math.round((row.duration_seconds ?? 600) / 60)} min`
        : isEmom
          ? `EMOM ${row.sets} min × ${row.reps}`
          : row.set_type === "on_time"
            ? "ON TIME"
            : null;

  return (
    <div className="flex items-center gap-2 p-3 bg-muted rounded-lg">
      <div className="flex flex-col">
        <button
          type="button"
          onClick={() => onMove(-1)}
          disabled={!canMoveUp}
          className="text-muted-foreground hover:text-foreground disabled:opacity-30"
        >
          <ArrowUp className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => onMove(1)}
          disabled={!canMoveDown}
          className="text-muted-foreground hover:text-foreground disabled:opacity-30"
        >
          <ArrowDown className="h-3.5 w-3.5" />
        </button>
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-medium text-sm truncate">{row.exercise.name}</p>
        {specialLabel && (
          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-orange-600">
            <TrendingDown className="h-3 w-3" />
            {specialLabel}
          </span>
        )}
        <input
          value={row.notes}
          onChange={(e) => onUpdate({ notes: e.target.value })}
          placeholder="Notes (optional)"
          className="mt-1 w-full bg-transparent text-xs text-muted-foreground placeholder:text-muted-foreground/50 outline-none border-b border-transparent focus:border-slate-300"
        />
      </div>
      <div className="flex items-center gap-1.5">
        {isAmrap ? (
          <>
            <Input
              type="number"
              min={1}
              value={Math.round((row.duration_seconds ?? 600) / 60)}
              onChange={(e) =>
                onUpdate({
                  duration_seconds: (parseInt(e.target.value) || 1) * 60,
                })
              }
              className="w-14 h-8 text-center"
              title="Time cap in minutes"
            />
            <span className="text-xs text-muted-foreground">min cap</span>
          </>
        ) : isRepDropset ? (
          <Input
            value={row.rep_scheme ?? ""}
            onChange={(e) =>
              onUpdate({ rep_scheme: e.target.value.replace(/[^\d-]/g, "") })
            }
            placeholder="21-15-9"
            className="w-28 h-8 text-center"
            title="Descending reps separated by dashes, e.g. 21-15-9"
          />
        ) : (
          <>
            <Input
              type="number"
              min={1}
              value={row.sets}
              onChange={(e) => onUpdate({ sets: parseInt(e.target.value) || 1 })}
              className="w-14 h-8 text-center"
              title={isEmom ? "Total minutes (one round every minute)" : "Sets"}
            />
            <span className="text-xs text-muted-foreground">
              {isEmom ? "min ×" : "×"}
            </span>
            <RepsInput
              reps={row.reps}
              repsMax={row.reps_max}
              onCommit={(reps, reps_max) => onUpdate({ reps, reps_max })}
            />
            <button
              type="button"
              title="Cycle the unit: repetitions, seconds (timed holds like planks), meters (distance like sled pushes), calories (cardio machines), or minutes"
              onClick={() =>
                onUpdate({
                  rep_unit:
                    row.rep_unit === "reps"
                      ? "seconds"
                      : row.rep_unit === "seconds"
                        ? "meters"
                        : row.rep_unit === "meters"
                          ? "calories"
                          : row.rep_unit === "calories"
                            ? "minutes"
                            : "reps",
                })
              }
              className={`h-8 px-1.5 rounded-md text-[10px] font-semibold transition-colors ${
                row.rep_unit !== "reps"
                  ? "bg-primary/10 text-primary hover:bg-primary/20"
                  : "text-muted-foreground hover:bg-slate-200"
              }`}
            >
              {row.rep_unit === "seconds"
                ? "sec"
                : row.rep_unit === "meters"
                  ? "m"
                  : row.rep_unit === "calories"
                    ? "cal"
                    : row.rep_unit === "minutes"
                      ? "min"
                      : "reps"}
            </button>
          </>
        )}
        {!isEmom && !isAmrap && (
          <>
            <Input
              type="number"
              min={0}
              value={row.rest_seconds}
              onChange={(e) =>
                onUpdate({ rest_seconds: parseInt(e.target.value) || 0 })
              }
              className="w-16 h-8 text-center"
            />
            <span className="text-xs text-muted-foreground">s</span>
          </>
        )}
        <select
          value={row.set_type}
          onChange={(e) => {
            const set_type = e.target.value as BuilderExercise["set_type"];
            onUpdate({
              set_type,
              dropset_count:
                set_type === "dropset" ? (row.dropset_count ?? 2) : null,
              rep_scheme:
                set_type === "rep_dropset"
                  ? row.rep_scheme || "21-15-9"
                  : null,
              duration_seconds:
                set_type === "amrap"
                  ? (row.duration_seconds ?? 600)
                  : row.duration_seconds,
            });
          }}
          title="Set type: normal / dropset (drop the weight) / 21-15-9 (drop the reps) / AMRAP (as many reps as possible in the time cap) / EMOM (reps at the top of every minute, rest of the minute is rest) / on time (finish as fast as possible)"
          className={`h-8 rounded-md border-0 px-1 text-[10px] font-semibold outline-none transition-colors ${
            row.set_type !== "normal"
              ? "bg-orange-100 text-orange-600"
              : "bg-transparent text-muted-foreground hover:bg-slate-200"
          }`}
        >
          <option value="normal">normal</option>
          <option value="dropset">dropset</option>
          <option value="rep_dropset">21-15-9</option>
          <option value="amrap">AMRAP</option>
          <option value="emom">EMOM</option>
          <option value="on_time">on time</option>
        </select>
        {isDropset && (
          <Input
            type="number"
            min={1}
            max={5}
            value={row.dropset_count ?? 2}
            onChange={(e) =>
              onUpdate({ dropset_count: parseInt(e.target.value) || 1 })
            }
            className="w-12 h-8 text-center"
            title="Number of weight drops"
          />
        )}
        <Button
          variant="ghost"
          size="sm"
          type="button"
          onClick={onRemove}
          className="text-red-500 hover:text-red-600 hover:bg-red-50"
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
