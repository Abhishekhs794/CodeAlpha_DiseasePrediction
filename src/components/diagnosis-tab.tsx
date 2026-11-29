"use client";

import * as React from "react";
import {
  ArrowLeftRight,
  ArrowRight,
  CheckCircle2,
  FlaskConical,
  Info,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Stethoscope,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { cn } from "@/lib/utils";
import {
  FEATURE_STATS,
  predictPatient,
  riskTier,
  type Artifact,
  type Prediction,
} from "@/lib/ml";

const BENIGN = "#10b981";
const MALIGNANT = "#f43f5e";

function inputStep(max: number): number {
  if (max > 500) return 1;
  if (max > 100) return 0.1;
  if (max > 10) return 0.01;
  return 0.0001;
}

function fmt(value: number, max: number): string {
  if (max > 500) return value.toFixed(0);
  if (max > 100) return value.toFixed(1);
  if (max > 10) return value.toFixed(2);
  return value.toFixed(4);
}

export function DiagnosisTab({ artifact }: { artifact: Artifact }) {
  const defaults = React.useMemo(
    () => FEATURE_STATS.map((f) => Number(f.benignMean.toFixed(4))),
    []
  );
  const [values, setValues] = React.useState<number[]>(defaults);
  const [result, setResult] = React.useState<Prediction | null>(null);
  const [submitted, setSubmitted] = React.useState<number[] | null>(null);

  const dirty =
    submitted !== null && submitted.some((v, i) => Math.abs(v - values[i]) > 1e-9);

  const setValue = (index: number, raw: number) => {
    const stat = FEATURE_STATS[index];
    if (Number.isNaN(raw)) return;
    const clamped = Math.min(stat.max, Math.max(stat.min, raw));
    setValues((prev) => prev.map((v, i) => (i === index ? clamped : v)));
  };

  const applyPreset = (preset: "benign" | "malignant" | "reset") => {
    if (preset === "reset") {
      setValues(defaults);
      setResult(null);
      setSubmitted(null);
      return;
    }
    setValues(
      FEATURE_STATS.map((f) =>
        Number((preset === "benign" ? f.benignMean : f.malignantMean).toFixed(4))
      )
    );
  };

  const analyze = () => {
    setResult(predictPatient(values));
    setSubmitted([...values]);
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_420px]">
      <Card className="gap-0 overflow-hidden border-border shadow-sm">
        <CardHeader className="border-b border-border/70 pb-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <CardTitle className="flex items-center gap-2 text-base">
                <Stethoscope className="size-4 text-teal-600 dark:text-teal-400" />
                Patient diagnostic inputs
              </CardTitle>
              <p className="mt-1.5 text-xs text-muted-foreground">
                Seven mean nuclear features from the FNA sample. Ranges match the
                training cohort.
              </p>
            </div>
            <Badge
              variant="outline"
              className="border-teal-200 bg-teal-50 text-teal-700 dark:border-teal-500/30 dark:bg-teal-500/10 dark:text-teal-300"
            >
              7 features
            </Badge>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button size="sm" variant="outline" onClick={() => applyPreset("benign")}>
              <ShieldCheck className="size-3.5 text-emerald-600 dark:text-emerald-400" />
              Benign profile
            </Button>
            <Button size="sm" variant="outline" onClick={() => applyPreset("malignant")}>
              <ShieldAlert className="size-3.5 text-rose-600 dark:text-rose-400" />
              Malignant profile
            </Button>
            <Button size="sm" variant="ghost" onClick={() => applyPreset("reset")}>
              <RotateCcw className="size-3.5" />
              Reset
            </Button>
          </div>
        </CardHeader>
        <CardContent className="pt-6">
          <div className="grid grid-cols-1 gap-x-8 gap-y-6 sm:grid-cols-2">
            {FEATURE_STATS.map((f, i) => {
              const step = inputStep(f.max);
              return (
                <div key={f.key} className="min-w-0 space-y-2.5">
                  <div className="flex items-end justify-between gap-2">
                    <Label
                      htmlFor={`feature-${f.key}`}
                      className="flex-col items-start gap-0.5"
                    >
                      <span className="text-[13px] text-foreground/90">{f.label}</span>
                      {f.unit ? (
                        <span className="text-[10px] font-normal uppercase tracking-wide text-muted-foreground/70">
                          {f.unit}
                        </span>
                      ) : null}
                    </Label>
                    <Input
                      id={`feature-${f.key}`}
                      type="number"
                      inputMode="decimal"
                      value={Number(values[i].toFixed(4))}
                      min={f.min}
                      max={f.max}
                      step={step}
                      onChange={(e) => setValue(i, e.target.valueAsNumber)}
                      className="h-8 w-[88px] shrink-0 px-2 text-right font-mono text-[11px] tabular-nums [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                    />
                  </div>
                  <Slider
                    value={[values[i]]}
                    min={f.min}
                    max={f.max}
                    step={f.step}
                    onValueChange={(v) => setValue(i, v[0])}
                    aria-label={f.label}
                  />
                  <div className="flex items-center justify-between gap-2 text-[10px] text-muted-foreground/70">
                    <span className="shrink-0 tabular-nums">{fmt(f.min, f.max)}</span>
                    <span className="min-w-0 flex-1 truncate px-1 text-center text-muted-foreground">
                      {f.description}
                    </span>
                    <span className="shrink-0 tabular-nums">{fmt(f.max, f.max)}</span>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-7 flex flex-col gap-3 border-t border-border/70 pt-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <FlaskConical className="size-3.5 text-muted-foreground/70" />
              Predictions run locally in your browser.
            </p>
            <div className="flex items-center gap-2">
              {dirty ? (
                <Badge
                  variant="outline"
                  className="border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300"
                >
                  Inputs changed
                </Badge>
              ) : null}
              <Button onClick={analyze} className="gap-2 bg-primary text-primary-foreground hover:bg-primary/90">
                <Sparkles className="size-4" />
                Run prediction
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="lg:sticky lg:top-24 lg:self-start">
        {result ? (
          <ResultPanel result={result} dirty={dirty} onRerun={analyze} />
        ) : (
          <EmptyResult />
        )}
      </div>
    </div>
  );
}

function EmptyResult() {
  return (
    <Card className="border-dashed border-border bg-card/70 shadow-none">
      <CardContent className="flex flex-col items-center px-8 py-14 text-center">
        <div className="flex size-14 items-center justify-center rounded-2xl bg-muted text-muted-foreground/70">
          <Stethoscope className="size-7" />
        </div>
        <h3 className="mt-4 text-sm font-semibold text-foreground">
          No analysis yet
        </h3>
        <p className="mt-1.5 max-w-[260px] text-xs leading-relaxed text-muted-foreground">
          Adjust the seven measurements and run a prediction to see the ensemble
          verdict, confidence and per-model votes.
        </p>
        <div className="mt-6 w-full space-y-2 text-left">
          {[
            "Benign vs. malignant classification",
            "Confidence % and risk tier",
            "Feature-level risk contribution",
          ].map((item) => (
            <div
              key={item}
              className="flex items-center gap-2 rounded-lg border border-border/70 bg-muted/50 px-3 py-2 text-xs text-muted-foreground"
            >
              <CheckCircle2 className="size-3.5 text-muted-foreground/70" />
              {item}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

function Gauge({ probability }: { probability: number }) {
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const filled = Math.min(1, Math.max(0, probability));
  return (
    <div className="relative size-28 shrink-0">
      <svg viewBox="0 0 100 100" className="size-full -rotate-90">
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.22)"
          strokeWidth="9"
        />
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          stroke="white"
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={`${circumference * filled} ${circumference}`}
          className="transition-all duration-700 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-white">
        <span className="text-[26px] font-semibold leading-none tabular-nums">
          {(probability * 100).toFixed(0)}%
        </span>
        <span className="mt-1 text-[9px] uppercase tracking-[0.14em] text-white/75">
          risk
        </span>
      </div>
    </div>
  );
}

function ResultPanel({
  result,
  dirty,
  onRerun,
}: {
  result: Prediction;
  dirty: boolean;
  onRerun: () => void;
}) {
  const malignant = result.label === "Malignant";
  const tier = riskTier(result.probability);
  const maxImpact = Math.max(
    0.001,
    ...result.contributions.map((c) => Math.abs(c.impact))
  );

  return (
    <Card className="gap-0 overflow-hidden border-border shadow-lg shadow-black/5 dark:shadow-black/30">
      <div
        className={cn(
          "relative px-6 pb-6 pt-5 text-white",
          malignant
            ? "bg-gradient-to-br from-rose-500 via-rose-600 to-red-600"
            : "bg-gradient-to-br from-emerald-500 via-teal-600 to-teal-700"
        )}
      >
        <div className="flex items-center justify-between gap-3">
          <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-white/75">
            Ensemble diagnosis
          </span>
          <span className="rounded-full bg-white/15 px-2.5 py-1 text-[10px] font-medium text-white ring-1 ring-inset ring-white/25">
            {Math.round(result.agreement * 100)}% model agreement
          </span>
        </div>
        <div className="mt-4 flex items-center gap-5">
          <Gauge probability={result.probability} />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              {malignant ? (
                <ShieldAlert className="size-5" />
              ) : (
                <ShieldCheck className="size-5" />
              )}
              <span className="text-2xl font-semibold tracking-tight">
                {result.label}
              </span>
            </div>
            <p className="mt-1 text-sm text-white/85">
              {result.confidence.toFixed(1)}% confidence
            </p>
            <span className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-medium ring-1 ring-inset ring-white/25">
              <span className="size-1.5 rounded-full bg-white" />
              {tier.label}
            </span>
          </div>
        </div>
        {dirty ? (
          <button
            type="button"
            onClick={onRerun}
            className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-lg bg-white/15 px-3 py-2 text-xs font-medium text-white ring-1 ring-inset ring-white/25 transition hover:bg-white/25"
          >
            Inputs changed — re-run prediction
            <ArrowRight className="size-3.5" />
          </button>
        ) : null}
      </div>

      <CardContent className="space-y-6 px-6 py-5">
        <div>
          <div className="mb-3 flex items-center justify-between">
            <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Model votes
            </h4>
            <span className="text-[10px] text-muted-foreground/70">P(malignant)</span>
          </div>
          <div className="space-y-2.5">
            {result.perModel.map((m) => (
              <div key={m.key} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-1.5 text-muted-foreground">
                    <span
                      className="size-1.5 rounded-full"
                      style={{ backgroundColor: m.color }}
                    />
                    {m.name}
                  </span>
                  <span className="font-mono tabular-nums text-foreground/90">
                    {(m.probability * 100).toFixed(1)}%
                  </span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${Math.max(2, m.probability * 100)}%`,
                      backgroundColor: m.color,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div>
          <div className="mb-3 flex items-center justify-between">
            <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Feature contribution
            </h4>
            <span className="text-[10px] text-muted-foreground/70">log-odds</span>
          </div>
          <div className="space-y-2">
            {result.contributions.map((c) => {
              const width = (Math.abs(c.impact) / maxImpact) * 50;
              const positive = c.impact >= 0;
              return (
                <div
                  key={c.key}
                  className="grid grid-cols-[76px_1fr_46px] items-center gap-2"
                >
                  <span className="truncate text-[11px] text-muted-foreground">
                    {c.label}
                  </span>
                  <div className="relative h-2 rounded-full bg-muted">
                    <span className="absolute left-1/2 top-1/2 h-3 w-px -translate-y-1/2 bg-border" />
                    <span
                      className="absolute top-0 h-full rounded-full transition-all duration-500"
                      style={{
                        left: positive ? "50%" : `${50 - width}%`,
                        width: `${width}%`,
                        backgroundColor: positive ? MALIGNANT : BENIGN,
                      }}
                    />
                  </div>
                  <span
                    className={cn(
                      "text-right font-mono text-[10px] tabular-nums",
                      positive ? "text-rose-600 dark:text-rose-400" : "text-emerald-600 dark:text-emerald-400"
                    )}
                  >
                    {positive ? "+" : ""}
                    {c.impact.toFixed(2)}
                  </span>
                </div>
              );
            })}
          </div>
          <div className="mt-2 flex items-center justify-between text-[10px] text-muted-foreground/70">
            <span className="flex items-center gap-1">
              <ArrowLeftRight className="size-3" /> lowers risk
            </span>
            <span>raises risk</span>
          </div>
        </div>

        <div className="flex gap-2 rounded-lg bg-muted/50 p-3 text-[11px] leading-relaxed text-muted-foreground">
          <Info className="mt-0.5 size-3.5 shrink-0 text-muted-foreground/70" />
          <p>
            Ensemble probability is the mean of the three calibrated models.
            Confidence reflects how far that probability is from the 50%
            decision boundary.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
