import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceDot,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { DESKTOP_QUERY, useMediaQuery } from "../../hooks/useMediaQuery";
import {
  formatBalance,
  formatShortDate,
  formatWholeBalance,
} from "../../lib/format";

interface SpendingChartPoint {
  /** YYYY-MM-DD */
  date: string;
  /** Running total. Null for days that haven't happened yet. */
  current: number | null;
  /** Running total on the same day of the period before, when there is one. */
  previous: number | null;
}

interface SpendingChartProps {
  data: SpendingChartPoint[];
  /** Makes days clickable. */
  onSelectDay?: (date: string) => void;
  /** Sets the height, such as "h-60 md:h-80". */
  className?: string;
}

const AXIS_TICK = { fill: "var(--color-muted)", fontSize: 12 };

/**
 * Round steps that clear the data on both sides of $0. It only goes below when
 * refunds outweigh spending.
 */
function pickMoneyTicks(data: SpendingChartPoint[]): number[] {
  const values = data.flatMap((point) => [
    point.current ?? 0,
    point.previous ?? 0,
  ]);
  const min = Math.min(0, ...values);
  const max = Math.max(min < 0 ? 0 : 1, ...values);
  const range = max - min;
  const magnitude = 10 ** Math.floor(Math.log10(range / 4));
  const step =
    [1, 2, 2.5, 5, 10]
      .map((factor) => factor * magnitude)
      .find((size) => size * 5 >= range) ?? range;
  const first = Math.floor(min / step);
  const count = Math.ceil(max / step) - first + 1;
  return Array.from({ length: count }, (_, i) => (first + i) * step);
}

function formatAxisMoney(value: number): string {
  if (Math.abs(value) < 1000) return formatWholeBalance(value);
  const thousands = Math.abs(value / 1000).toLocaleString(undefined, {
    maximumFractionDigits: 1,
  });
  return `${value < 0 ? "-" : ""}$${thousands}k`;
}

/** Evenly spread dates that always include the first and last day. */
function pickDateTicks(data: SpendingChartPoint[], max: number): string[] {
  const count = Math.min(max, data.length);
  if (count < 2) return data.map((point) => point.date);
  return Array.from(
    { length: count },
    (_, i) => data[Math.round((i * (data.length - 1)) / (count - 1))].date,
  );
}

function describe(latest?: SpendingChartPoint): string {
  if (!latest) return "Running total of spending";
  const total = `Running total of spending: ${formatWholeBalance(latest.current ?? 0)} by ${formatShortDate(latest.date)}`;
  return latest.previous == null
    ? total
    : `${total}, against ${formatWholeBalance(latest.previous)} at the same point in the period before`;
}

/** Running total of spending, over the same stretch of the period before. */
export function SpendingChart({
  data,
  onSelectDay,
  className = "h-60 md:h-80",
}: SpendingChartProps) {
  const isWide = useMediaQuery(DESKTOP_QUERY);
  const dateTicks = pickDateTicks(data, isWide ? 5 : 3);
  const moneyTicks = pickMoneyTicks(data);
  const latest = [...data].reverse().find((point) => point.current != null);

  return (
    <div role="img" aria-label={describe(latest)} className={className}>
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart
          data={data}
          margin={{ top: 8, right: 8, bottom: 0, left: 0 }}
          // Picking a day is a shortcut for the time frame filter, which is
          // what keyboard and screen reader users get instead.
          accessibilityLayer={false}
          className={onSelectDay && "cursor-pointer"}
          onClick={({ activeLabel }) => {
            const day = data.find((point) => point.date === activeLabel);
            if (day && day.current != null) onSelectDay?.(day.date);
          }}
        >
          <CartesianGrid vertical={false} stroke="var(--color-line-soft)" />
          <XAxis
            dataKey="date"
            ticks={dateTicks}
            tick={({ x, y, payload, index }) => (
              // The outer labels line up with the ends of the plot.
              <text
                {...AXIS_TICK}
                x={x}
                y={y}
                dy="0.71em"
                textAnchor={
                  index === 0
                    ? "start"
                    : index === dateTicks.length - 1
                      ? "end"
                      : "middle"
                }
              >
                {formatShortDate(payload.value)}
              </text>
            )}
            tickLine={false}
            axisLine={false}
            tickMargin={10}
            interval={0}
          />
          <YAxis
            width={44}
            ticks={moneyTicks}
            domain={[moneyTicks[0], moneyTicks[moneyTicks.length - 1]]}
            interval={0}
            tickFormatter={formatAxisMoney}
            tick={{ ...AXIS_TICK, textAnchor: "start", dx: -36 }}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip
            content={({ active, payload }) => (
              <ChartTooltip point={active ? payload[0]?.payload : undefined} />
            )}
            cursor={{ stroke: "var(--color-line)" }}
            isAnimationActive={false}
          />
          <Line
            dataKey="previous"
            type="linear"
            stroke="var(--color-muted)"
            strokeWidth={1.5}
            strokeDasharray="3 5"
            dot={false}
            activeDot={false}
            isAnimationActive={false}
          />
          <Area
            dataKey="current"
            type="linear"
            stroke="var(--color-accent)"
            strokeWidth={2.5}
            strokeLinejoin="round"
            fill="var(--color-accent)"
            fillOpacity={0.07}
            dot={false}
            activeDot={{ r: 4.5, fill: "var(--color-accent)", stroke: "none" }}
            isAnimationActive={false}
          />
          {latest && (
            <ReferenceDot
              x={latest.date}
              y={latest.current ?? 0}
              r={4.5}
              fill="var(--color-accent)"
              stroke="none"
            />
          )}
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

function ChartTooltip({ point }: { point?: SpendingChartPoint }) {
  if (!point) return null;
  return (
    <div className="flex flex-col gap-1 rounded-field border border-line bg-sheet px-4 py-3 text-[13px] text-muted shadow-2xl">
      <p>{formatShortDate(point.date)}</p>
      {point.current != null && (
        <p>
          Spent so far{" "}
          <span className="font-medium text-ink">
            {formatBalance(point.current)}
          </span>
        </p>
      )}
      {point.previous != null && (
        <p>
          Period before{" "}
          <span className="font-medium text-ink">
            {formatBalance(point.previous)}
          </span>
        </p>
      )}
    </div>
  );
}
