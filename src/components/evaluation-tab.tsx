"use client";

import * as React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Award,
  BarChart3,
  CheckCircle2,
  Crosshair,
  Gauge,
  Info,
  LineChart as LineChartIcon,
  Target,
  Trophy,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { Artifact, ModelResult } from "@/lib/ml";

const METRIC_KEYS = ["accuracy", "precision", "recall", "f1", "auc"] as const;
const METRIC_LABELS: Record<(typeof METRIC_KEYS)[number], string> = {
  accuracy: "Accuracy",
  precision: "Precision",
  recall: "Recall",
  f1: "F1-Score",
  auc: "ROC-AUC",
};

const tooltipStyle: React.CSSProperties = {
  borderRadius: 10,
  border: "1px solid var(--chart-tooltip-border)",
  background: "var(--chart-tooltip-bg)",
  color: "var(--foreground)",
  fontSize: 12,
  boxShadow: "0 8px 24px rgba(15,23,42,0.12)",
};

function pct(value: number): string {
  return `${(value * 100).toFixed(1)}%`;
}

function rocSeries(models: ModelResult[]) {
  return Array.from({ length: 51 }, (_, i) => {
    const fpr = i / 50;
    const row: Record<string, number> = { fpr, diagonal: fpr };
    for (const m of models) {
      let tpr = 0;
      for (const p of m.roc) {
        if (p.fpr <= fpr + 1e-9) tpr = p.tpr;
        else break;
      }
      row[m.key] = tpr;
    }
    return row;
  });
}

export function EvaluationTab({ artifact }: { artifact: Artifact }) {
  const { models, bestModel, testSize, testLabels } = artifact;
  const best = models.find((m) => m.key === bestModel) ?? models[0];

  const chartData = METRIC_KEYS.map((key) => {
    const row: Record<string, string | number> = { metric: METRIC_LABELS[key] };
    for (const m of models) row[m.key] = Number((m.metrics[key] * 100).toFixed(1));
    return row;
  });

  const bestByMetric = Object.fromEntries(
    METRIC_KEYS.map((key) => [
      key,
      models.reduce((a, b) => (b.metrics[key] > a.metrics[key] ? b : a)).key,
    ])
  ) as Record<(typeof METRIC_KEYS)[number], string>;

  const rocData = React.useMemo(() => rocSeries(models), [models]);
  const positives = testLabels.filter((y) => y === 1).length;

  return (
    <div className="space-y-4">
      <Card className="overflow-hidden border-white/10 bg-gradient-to-br from-slate-900 via-slate-900 to-teal-950 py-0 text-white shadow-lg shadow-slate-900/20 dark:border-white/10 dark:shadow-black/40">
        <CardContent className="flex flex-col gap-5 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-white/10 ring-1 ring-inset ring-white/20">
              <Trophy className="size-5 text-amber-300" />
            </div>
            <div>
              <div className="text-[11px] uppercase tracking-[0.16em] text-teal-300/90">
                Top performer on hold-out set
              </div>
              <div className="mt-1 text-xl font-semibold">{best.name}</div>
              <p className="mt-1 max-w-xl text-xs leading-relaxed text-slate-300">
                Highest F1-score ({pct(best.metrics.f1)}) with {pct(best.metrics.accuracy)}{" "}
                accuracy and {pct(best.metrics.auc)} ROC-AUC across {testSize} held-out
                samples.
              </p>
            </div>
          </div>
          <div className="grid grid-cols-4 gap-2 sm:gap-4">
            {METRIC_KEYS.slice(0, 4).map((key) => (
              <div key={key} className="text-center sm:text-right">
                <div className="font-mono text-lg font-semibold tabular-nums">
                  {(best.metrics[key] * 100).toFixed(1)}
                </div>
                <div className="text-[10px] uppercase tracking-wide text-slate-400">
                  {METRIC_LABELS[key]}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <Card className="border-border shadow-sm">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2 text-base">
                <BarChart3 className="size-4 text-teal-600 dark:text-teal-400" />
                Metric comparison
              </CardTitle>
              <Badge variant="outline" className="border-border text-muted-foreground">
                5 metrics · 3 models
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground">
              Held-out test performance, malignant treated as the positive class.
            </p>
          </CardHeader>
          <CardContent>
            <div className="h-[290px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} barGap={4} barCategoryGap="22%">
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--chart-grid)" />
                  <XAxis
                    dataKey="metric"
                    tick={{ fontSize: 11, fill: "var(--chart-tick-strong)" }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    domain={[0, 100]}
                    ticks={[0, 25, 50, 75, 100]}
                    tick={{ fontSize: 10, fill: "var(--chart-tick)" }}
                    tickLine={false}
                    axisLine={false}
                    width={34}
                    tickFormatter={(v: number) => `${v}%`}
                  />
                  <Tooltip
                    contentStyle={tooltipStyle}
                    cursor={{ fill: "var(--chart-cursor)" }}
                    formatter={(value) => `${Number(value).toFixed(1)}%`}
                  />
                  <Legend
                    iconType="circle"
                    iconSize={7}
                    wrapperStyle={{ fontSize: 11, color: "var(--chart-tick-strong)" }}
                  />
                  {models.map((m) => (
                    <Bar
                      key={m.key}
                      dataKey={m.key}
                      name={m.name}
                      fill={m.color}
                      radius={[3, 3, 0, 0]}
                      maxBarSize={22}
                    />
                  ))}
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <LineChartIcon className="size-4 text-teal-600 dark:text-teal-400" />
              ROC curves
            </CardTitle>
            <p className="text-xs text-muted-foreground">
              True-positive rate vs. false-positive rate at all thresholds.
            </p>
          </CardHeader>
          <CardContent>
            <div className="h-[290px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={rocData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
                  <XAxis
                    dataKey="fpr"
                    type="number"
                    domain={[0, 1]}
                    ticks={[0, 0.25, 0.5, 0.75, 1]}
                    tick={{ fontSize: 10, fill: "var(--chart-tick)" }}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v: number) => v.toFixed(2)}
                  />
                  <YAxis
                    domain={[0, 1]}
                    ticks={[0, 0.25, 0.5, 0.75, 1]}
                    tick={{ fontSize: 10, fill: "var(--chart-tick)" }}
                    tickLine={false}
                    axisLine={false}
                    width={34}
                    tickFormatter={(v: number) => v.toFixed(2)}
                  />
                  <Tooltip
                    contentStyle={tooltipStyle}
                    formatter={(value) => Number(value).toFixed(3)}
                    labelFormatter={(v) => `FPR ${Number(v).toFixed(2)}`}
                  />
                  <Legend
                    iconType="circle"
                    iconSize={7}
                    wrapperStyle={{ fontSize: 11, color: "var(--chart-tick-strong)" }}
                  />
                  <Line
                    type="linear"
                    dataKey="diagonal"
                    name="Chance"
                    stroke="var(--chart-tick)"
                    strokeDasharray="4 4"
                    strokeWidth={1}
                    dot={false}
                    legendType="none"
                  />
                  {models.map((m) => (
                    <Line
                      key={m.key}
                      type="linear"
                      dataKey={m.key}
                      name={`${m.name} · ${m.metrics.auc.toFixed(3)}`}
                      stroke={m.color}
                      strokeWidth={2}
                      dot={false}
                      activeDot={{ r: 3 }}
                    />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="border-border shadow-sm">
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <Gauge className="size-4 text-teal-600 dark:text-teal-400" />
              Evaluation summary
            </CardTitle>
            <span className="text-[11px] text-muted-foreground/70">
              Decision threshold 0.50 · {positives} malignant / {testSize - positives}{" "}
              benign in test set
            </span>
          </div>
        </CardHeader>
        <CardContent className="px-0 pb-1">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-sm">
              <thead>
                <tr className="border-y border-border/70 bg-muted/50 text-[11px] uppercase tracking-wide text-muted-foreground">
                  <th className="px-5 py-2.5 text-left font-medium">Model</th>
                  {METRIC_KEYS.map((key) => (
                    <th key={key} className="px-4 py-2.5 text-right font-medium">
                      {METRIC_LABELS[key]}
                    </th>
                  ))}
                  <th className="px-5 py-2.5 text-right font-medium">Rank</th>
                </tr>
              </thead>
              <tbody>
                {[...models]
                  .sort((a, b) => b.metrics.f1 - a.metrics.f1)
                  .map((m, index) => (
                    <tr
                      key={m.key}
                      className="border-b border-border/40 last:border-0 hover:bg-muted/40"
                    >
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-2">
                          <span
                            className="size-2 rounded-full"
                            style={{ backgroundColor: m.color }}
                          />
                          <span className="text-[13px] font-medium text-foreground">
                            {m.name}
                          </span>
                          {m.key === bestModel ? (
                            <Badge className="gap-1 bg-amber-50 text-[10px] text-amber-700 ring-1 ring-inset ring-amber-200 dark:bg-amber-500/10 dark:text-amber-300 dark:ring-amber-500/30">
                              <Award className="size-2.5" />
                              Best
                            </Badge>
                          ) : null}
                        </div>
                      </td>
                      {METRIC_KEYS.map((key) => {
                        const isBest = bestByMetric[key] === m.key;
                        return (
                          <td key={key} className="px-4 py-3 text-right">
                            <span
                              className={cn(
                                "inline-flex min-w-[58px] justify-end rounded-md px-1.5 py-0.5 font-mono text-xs tabular-nums",
                                isBest
                                  ? "bg-emerald-50 font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-500/30"
                                  : "text-muted-foreground"
                              )}
                            >
                              {pct(m.metrics[key])}
                            </span>
                          </td>
                        );
                      })}
                      <td className="px-5 py-3 text-right">
                        <span className="text-xs font-medium text-muted-foreground/70">
                          #{index + 1}
                        </span>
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
          <Info className="mt-0.5 size-4 shrink-0 text-muted-foreground/70" />
          <div className="text-xs leading-relaxed text-muted-foreground">
            <p className="font-medium text-foreground/80">What these metrics mean</p>
            <p className="mt-1">
              Accuracy is the overall percentage correct. Precision asks how often a
              malignant prediction is right. Recall asks how many malignant cases were
              found. F1 balances precision and recall. ROC-AUC measures how well each
              model separates the two groups across every threshold.
            </p>
          </div>
        </CardContent>
      </Card>

    </div>
  );
}

function ConfusionCell({
  label,
  abbr,
  value,
  tone,
}: {
  label: string;
  abbr: string;
  value: number;
  tone: "good" | "bad" | "warn";
}) {
  return (
    <div
      className={cn(
        "rounded-lg border px-2 py-1.5",
        tone === "good" && "border-emerald-100 bg-emerald-50/70 dark:border-emerald-500/25 dark:bg-emerald-500/10",
        tone === "bad" && "border-rose-100 bg-rose-50/70 dark:border-rose-500/25 dark:bg-rose-500/10",
        tone === "warn" && "border-amber-100 bg-amber-50/70 dark:border-amber-500/25 dark:bg-amber-500/10"
      )}
      title={label}
    >
      <div className="flex items-center justify-between">
        <span className="text-[9px] font-medium uppercase tracking-wide text-muted-foreground/70">
          {abbr}
        </span>
        <span
          className={cn(
            "font-mono text-sm font-semibold tabular-nums",
            tone === "good" && "text-emerald-700 dark:text-emerald-400",
            tone === "bad" && "text-rose-700 dark:text-rose-400",
            tone === "warn" && "text-amber-700 dark:text-amber-400"
          )}
        >
          {value}
        </span>
      </div>
      <div className="mt-0.5 text-[9px] leading-tight text-muted-foreground">{label}</div>
    </div>
  );
}
