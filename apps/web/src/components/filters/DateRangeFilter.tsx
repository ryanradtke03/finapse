import { Check, ChevronLeft, ChevronRight } from "lucide-react";
import {
  detectPeriod,
  isPeriodPreset,
  presetRange,
  shiftPeriod,
  TIME_FRAME_OPTIONS,
  todayISO,
} from "../../lib/dateRanges";
import { formatMonth, formatShortDate } from "../../lib/format";
import { TextField } from "../ui/Field";
import { IconButton } from "../ui/IconButton";
import { FilterMenu } from "./FilterMenu";

export interface DateRangeValue {
  /** Preset key for a rolling range (7d/30d/3m). Absent for periods/custom. */
  range?: string;
  /** Concrete range (YYYY-MM-DD), for period presets and custom ranges. */
  startDate?: string;
  endDate?: string;
}

interface DateRangeFilterProps {
  value: DateRangeValue;
  onChange: (value: DateRangeValue) => void;
  includeAllTime?: boolean;
}

/** The value a preset stands for. "" is all time. */
function presetValue(key: string): DateRangeValue {
  if (!key) return {};
  return isPeriodPreset(key) ? presetRange(key) : { range: key };
}

function isSameValue(a: DateRangeValue, b: DateRangeValue): boolean {
  return (
    a.range === b.range &&
    a.startDate === b.startDate &&
    a.endDate === b.endDate
  );
}

function summarize(
  value: DateRangeValue,
  presets: { value: string; label: string }[],
): string {
  const preset = presets.find((p) => isSameValue(value, presetValue(p.value)));
  if (preset) return preset.label;

  const { startDate, endDate } = value;
  if (startDate && endDate) {
    if (detectPeriod(startDate, endDate) === "month")
      return formatMonth(startDate);
    if (startDate === endDate) return formatShortDate(startDate);
    return `${formatShortDate(startDate)} – ${formatShortDate(endDate)}`;
  }
  if (startDate) return `From ${formatShortDate(startDate)}`;
  if (endDate) return `Until ${formatShortDate(endDate)}`;
  return "Time frame";
}

/**
 * Presets, a custom from/to range, and arrows to step through whole days,
 * weeks or months.
 */
export function DateRangeFilter({
  value,
  onChange,
  includeAllTime = false,
}: DateRangeFilterProps) {
  const presets = includeAllTime
    ? [{ value: "", label: "All time" }, ...TIME_FRAME_OPTIONS]
    : TIME_FRAME_OPTIONS;
  const summary = summarize(value, presets);

  return (
    <FilterMenu
      title="Time frame"
      summary={summary}
      shortSummary={summary.replace(/^Last /, "")}
    >
      {(close) => (
        <>
          <PeriodStepper value={value} summary={summary} onChange={onChange} />
          {presets.map((preset) => {
            const selected = isSameValue(value, presetValue(preset.value));
            return (
              <button
                key={preset.value}
                type="button"
                aria-pressed={selected}
                onClick={() => {
                  onChange(presetValue(preset.value));
                  close();
                }}
                className={`flex min-h-12 w-full items-center justify-between rounded-full px-5 text-left text-base md:min-h-11 md:px-4 md:text-sm ${
                  selected
                    ? "bg-accent-soft font-semibold text-accent"
                    : "hover:bg-hover"
                }`}
              >
                {preset.label}
                {selected && <Check className="size-4" />}
              </button>
            );
          })}
          <fieldset className="mt-2 grid grid-cols-2 gap-3 border-t border-line-soft px-1 pt-4 pb-1">
            <legend className="sr-only">Custom range</legend>
            <TextField
              label="From"
              type="date"
              value={value.startDate ?? ""}
              max={value.endDate}
              onChange={(e) =>
                onChange({
                  startDate: e.target.value || undefined,
                  endDate: value.endDate,
                })
              }
            />
            <TextField
              label="To"
              type="date"
              value={value.endDate ?? ""}
              min={value.startDate}
              onChange={(e) =>
                onChange({
                  startDate: value.startDate,
                  endDate: e.target.value || undefined,
                })
              }
            />
          </fieldset>
        </>
      )}
    </FilterMenu>
  );
}

interface PeriodStepperProps {
  value: DateRangeValue;
  summary: string;
  onChange: (value: DateRangeValue) => void;
}

/** Only shown when the range is exactly one day, week or month. */
function PeriodStepper({ value, summary, onChange }: PeriodStepperProps) {
  const { range, startDate, endDate } = value;
  if (range || !startDate || !endDate || !detectPeriod(startDate, endDate)) {
    return null;
  }

  const next = shiftPeriod(startDate, endDate, 1);

  return (
    <div className="mb-2 flex items-center justify-between border-b border-line-soft pb-2 text-sm font-medium">
      <IconButton
        label="Previous period"
        onClick={() => onChange(shiftPeriod(startDate, endDate, -1))}
      >
        <ChevronLeft className="size-4.5" />
      </IconButton>
      <span aria-live="polite">{summary}</span>
      <IconButton
        label="Next period"
        disabled={next.startDate > todayISO()}
        onClick={() => onChange(next)}
      >
        <ChevronRight className="size-4.5" />
      </IconButton>
    </div>
  );
}
