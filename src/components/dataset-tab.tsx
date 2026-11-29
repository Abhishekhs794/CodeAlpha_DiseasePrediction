"use client";

import * as React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Database,
  Fingerprint,
  Layers,
  Percent,
  Rows3,
  ShieldAlert,
  ShieldCheck,
  Table2,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import {
  CLASS_COUNTS,
  correlationMatrix,
  DATASET,
  FEATURE_STATS,
  FEATURES,
  histogram,
} from "@/lib/ml";

const BENIGN = "#10b981";
const MALIGNANT = "#f43f5e";

function fmt(value: number, max: number): string {
  if (max > 500) return value.toFixed(1);
  if (max > 100) return value.toFixed(2);
  if (max > 10) return value.toFixed(3);
  return value.toFixed(4);
}

export function DatasetTab() {
  const [featureIndex, setFeatureIndex] = React.useState(0);
  const total = CLASS_COUNTS.benign + CLASS_COUNTS.malignant;

  const classData = [
    { name: "Benign", value: CLASS_COUNTS.benign, color: BENIGN },
    { name: "Malignant", value: CLASS_COUNTS.malignant, color: MALIGNANT },
  ];

  const active = FEATURE_STATS[featureIndex];
  const histogramData = React.useMemo(
    () => histogram(featureIndex),
    [featureIndex]
  );
  const corr = React.useMemo(() => correlationMatrix(), []);

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          icon={<Database className="size-4" />}
          label="Total samples"
          value={total.toLocaleString()}
          hint="Fine needle aspirate images"
          tone="teal"
        />
        <KpiCard
          icon={<Fingerprint className="size-4" />}
          label="Mean features"
          value={String(FEATURES.length)}
          hint="Selected from 30 measurements"
          tone="sky"
        />
        <KpiCard
          icon={<ShieldCheck className="size-4" />}
          label="Benign cases"
          value={CLASS_COUNTS.benign.toLocaleString()}
          hint={`${((CLASS_COUNTS.benign / total) * 100).toFixed(1)}% of cohort`}
          tone="emerald"
        />
        <KpiCard
          icon={<ShieldAlert className="size-4" />}
          label="Malignant cases"
          value={CLASS_COUNTS.malignant.toLocaleString()}
          hint={`${((CLASS_COUNTS.malignant / total) * 100).toFixed(1)}% of cohort`}
          tone="rose"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-[340px_minmax(0,1fr)]">
        <Card className="border-border shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <Percent className="size-4 text-teal-600 dark:text-teal-400" />
              Class balance
            </CardTitle>
            <p className="text-xs text-muted-foreground">
              Diagnosis distribution across all samples.
            </p>
          </CardHeader>
          <CardContent>
            <div className="relative h-[210px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={classData}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={58}
                    outerRadius={82}
                    paddingAngle={3}
                    strokeWidth={0}
                  >
                    {classData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value, name) => [
                      `${Number(value)} samples`,
                      String(name),
                    ]}
                    contentStyle={tooltipStyle}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-2xl font-semibold tabular-nums text-foreground">
                  {total}
                </span>
                <span className="text-[10px] uppercase tracking-wider text-muted-foreground/70">
                  samples
                </span>
              </div>
            </div>
            <div className="mt-2 space-y-2">
              {classData.map((c) => (
                <div
                  key={c.name}
                  className="flex items-center justify-between rounded-lg border border-border/70 bg-muted/50 px-3 py-2 text-xs"
                >
                  <span className="flex items-center gap-2 text-muted-foreground">
                    <span
                      className="size-2 rounded-full"
                      style={{ backgroundColor: c.color }}
                    />
                    {c.name}
                  </span>
                  <span className="font-medium tabular-nums text-foreground">
                    {c.value}{" "}
                    <span className="font-normal text-muted-foreground/70">
                      ({((c.value / total) * 100).toFixed(1)}%)
                    </span>
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="border-border shadow-sm">
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2 text-base">
                <Layers className="size-4 text-teal-600 dark:text-teal-400" />
                Feature distribution
              </CardTitle>
              <Badge variant="outline" className="border-border text-muted-foreground">
                {active.unit || "ratio"}
              </Badge>
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {FEATURE_STATS.map((f, i) => (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => setFeatureIndex(i)}
                  className={cn(
                    "rounded-full border px-2.5 py-1 text-[11px] font-medium transition",
                    i === featureIndex
                      ? "border-teal-600 bg-teal-600 text-white"
                      : "border-border bg-card text-muted-foreground hover:border-teal-400/60 hover:text-teal-700 dark:hover:text-teal-300"
                  )}
                >
                  {f.short}
                </button>
              ))}
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-3 gap-2">
              <StatChip label="Benign mean" value={fmt(active.benignMean, active.max)} tone="emerald" />
              <StatChip label="Malignant mean" value={fmt(active.malignantMean, active.max)} tone="rose" />
              <StatChip label="Observed range" value={`${fmt(active.min, active.max)}–${fmt(active.max, active.max)}`} />
            </div>
            <div className="mt-4 h-[250px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={histogramData} barCategoryGap={2}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--chart-grid)" />
                  <XAxis
                    dataKey="range"
                    tick={{ fontSize: 10, fill: "var(--chart-tick)" }}
                    tickLine={false}
                    axisLine={false}
                    interval="preserveStartEnd"
                  />
                  <YAxis
                    tick={{ fontSize: 10, fill: "var(--chart-tick)" }}
                    tickLine={false}
                    axisLine={false}
                    width={26}
                    allowDecimals={false}
                  />
                  <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "var(--chart-cursor)" }} />
                  <Legend
                    iconType="circle"
                    iconSize={7}
                    wrapperStyle={{ fontSize: 11, color: "var(--chart-tick-strong)" }}
                  />
                  <Bar dataKey="benign" name="Benign" stackId="a" fill={BENIGN} radius={[0, 0, 0, 0]} />
                  <Bar dataKey="malignant" name="Malignant" stackId="a" fill={MALIGNANT} radius={[2, 2, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
              {active.description}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card className="border-border shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Rows3 className="size-4 text-teal-600 dark:text-teal-400" />
            Descriptive statistics
          </CardTitle>
          <p className="text-xs text-muted-foreground">
            Summary of each feature across the full cohort, split by diagnosis.
          </p>
        </CardHeader>
        <CardContent className="px-0 pb-1">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-sm">
              <thead>
                <tr className="border-y border-border/70 bg-muted/50 text-[11px] uppercase tracking-wide text-muted-foreground">
                  <th className="px-5 py-2.5 text-left font-medium">Feature</th>
                  <th className="px-3 py-2.5 text-right font-medium text-emerald-700 dark:text-emerald-400">Benign average</th>
                  <th className="px-3 py-2.5 text-right font-medium text-rose-700 dark:text-rose-400">Malignant average</th>
                  <th className="px-5 py-2.5 text-right font-medium">Observed range</th>
                </tr>
              </thead>
              <tbody>
                {FEATURE_STATS.map((f) => (
                  <tr key={f.key} className="border-b border-border/40 last:border-0 hover:bg-muted/40">
                    <td className="px-5 py-2.5">
                      <div className="flex items-center gap-2">
                        <span className="text-[13px] font-medium text-foreground/90">{f.label}</span>
                        {f.unit ? <span className="text-[10px] text-muted-foreground/70">{f.unit}</span> : null}
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono text-xs tabular-nums text-emerald-700 dark:text-emerald-400">
                      {fmt(f.benignMean, f.max)}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono text-xs tabular-nums text-rose-700 dark:text-rose-400">
                      {fmt(f.malignantMean, f.max)}
                    </td>
                    <td className="px-5 py-2.5 text-right font-mono text-xs tabular-nums text-muted-foreground">
                      {fmt(f.min, f.max)} – {fmt(f.max, f.max)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <Card className="border-border bg-muted/30 shadow-none">
        <CardContent className="flex gap-3 p-4">
          <Database className="mt-0.5 size-4 shrink-0 text-teal-600 dark:text-teal-400" />
          <div className="text-xs leading-relaxed text-muted-foreground">
            <p className="font-medium text-foreground/80">How to read this overview</p>
            <p className="mt-1">
              Benign and malignant cells have noticeably different average measurements,
              especially radius, perimeter, area and concavity. These are the same seven
              measurements used by the prediction form and the three models.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

const tooltipStyle: React.CSSProperties = {
  borderRadius: 10,
  border: "1px solid var(--chart-tooltip-border)",
  background: "var(--chart-tooltip-bg)",
  color: "var(--foreground)",
  fontSize: 12,
  boxShadow: "0 8px 24px rgba(15,23,42,0.08)",
};

function corrColor(v: number): string {
  const alpha = Math.min(0.9, Math.abs(v) * 0.95);
  if (Math.abs(v) < 0.02) return "var(--muted)";
  return v >= 0 ? `rgba(244,63,94,${alpha})` : `rgba(14,165,233,${alpha})`;
}

const TONES = {
  teal: "bg-teal-50 text-teal-600 dark:bg-teal-500/10 dark:text-teal-300",
  sky: "bg-sky-50 text-sky-600 dark:bg-sky-500/10 dark:text-sky-300",
  emerald: "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-300",
  rose: "bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-300",
} as const;

function KpiCard({
  icon,
  label,
  value,
  hint,
  tone,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  hint: string;
  tone: keyof typeof TONES;
}) {
  return (
    <Card className="gap-0 border-border py-0 shadow-sm">
      <CardContent className="p-5">
        <div className="flex items-start justify-between">
          <span className={cn("flex size-9 items-center justify-center rounded-lg", TONES[tone])}>
            {icon}
          </span>
        </div>
        <div className="mt-4 text-2xl font-semibold tracking-tight tabular-nums text-foreground">
          {value}
        </div>
        <div className="mt-0.5 text-xs font-medium text-muted-foreground">{label}</div>
        <div className="mt-1 text-[11px] text-muted-foreground/70">{hint}</div>
      </CardContent>
    </Card>
  );
}

function StatChip({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone?: "emerald" | "rose";
}) {
  return (
    <div className="rounded-lg border border-border/70 bg-muted/50 px-2.5 py-2">
      <div className="text-[9px] uppercase tracking-wide text-muted-foreground/70">{label}</div>
      <div
        className={cn(
          "mt-0.5 font-mono text-[11px] font-medium tabular-nums",
          tone === "emerald" && "text-emerald-700 dark:text-emerald-400",
          tone === "rose" && "text-rose-700 dark:text-rose-400",
          !tone && "text-foreground/90"
        )}
      >
        {value}
      </div>
    </div>
  );
}
