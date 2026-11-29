"use client";

import * as React from "react";
import {
  Activity,
  BarChart3,
  Database,
  Microscope,
  ShieldCheck,
  Stethoscope,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { ThemeToggle } from "@/components/theme-toggle";
import { DiagnosisTab } from "@/components/diagnosis-tab";
import { DatasetTab } from "@/components/dataset-tab";
import { EvaluationTab } from "@/components/evaluation-tab";
import { cn } from "@/lib/utils";
import { CLASS_COUNTS, FEATURES, getArtifact, type Artifact } from "@/lib/ml";

const TABS = [
  { id: "diagnosis", label: "Diagnosis", icon: Stethoscope },
  { id: "dataset", label: "Dataset Overview", icon: Database },
  { id: "evaluation", label: "Model Evaluation", icon: BarChart3 },
] as const;

type TabId = (typeof TABS)[number]["id"];

export function Dashboard() {
  const [tab, setTab] = React.useState<TabId>("diagnosis");
  const [artifact, setArtifact] = React.useState<Artifact | null>(null);

  React.useEffect(() => {
    const id = window.setTimeout(() => setArtifact(getArtifact()), 60);
    return () => window.clearTimeout(id);
  }, []);

  return (
    <div className="min-h-screen text-foreground">
      <header className="sticky top-0 z-30 border-b border-border/70 bg-background/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-teal-500 to-emerald-600 text-white shadow-lg shadow-emerald-600/25 dark:shadow-emerald-900/40">
              <Activity className="size-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-semibold tracking-tight">
                  OncoPredict
                </span>
                <Badge
                  variant="outline"
                  className="hidden border-emerald-200 bg-emerald-50 text-[10px] text-emerald-700 sm:inline-flex dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300"
                >
                  Research build
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground">
                Breast cancer risk · clinical decision support
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="hidden items-center gap-2 md:flex">
              <Badge variant="outline" className="border-border bg-card/60 text-muted-foreground">
                UCI WDBC
              </Badge>
              <Badge variant="outline" className="border-border bg-card/60 text-muted-foreground">
                {CLASS_COUNTS.benign + CLASS_COUNTS.malignant} samples
              </Badge>
              <Badge variant="outline" className="border-border bg-card/60 text-muted-foreground">
                {FEATURES.length} features
              </Badge>
            </div>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="relative mx-auto max-w-7xl px-4 pb-16 pt-8 sm:px-6">
        <section className="flex flex-col gap-6">
          <div className="max-w-3xl">
            <div className="mb-3 flex items-center gap-2 text-xs font-medium uppercase tracking-[0.16em] text-teal-700 dark:text-teal-300">
              <Microscope className="size-4" />
              Diagnostic intelligence
            </div>
            <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
              Breast Cancer Risk Prediction
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
              Enter seven nuclear morphometry measurements from a fine needle
              aspirate. A three-model ensemble — Logistic Regression, Random
              Forest and SVM — estimates malignancy risk with calibrated
              confidence, trained on the UCI Breast Cancer Wisconsin dataset.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex w-full gap-1 overflow-x-auto rounded-xl border border-border bg-card/70 p-1 shadow-sm sm:w-auto">
              {TABS.map((t) => {
                const Icon = t.icon;
                const active = tab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTab(t.id)}
                    className={cn(
                      "flex flex-1 shrink-0 items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-[13px] font-medium transition-all sm:flex-none sm:gap-2 sm:px-4 sm:text-sm",
                      active
                        ? "bg-primary text-primary-foreground shadow-sm"
                        : "text-muted-foreground hover:bg-muted hover:text-foreground"
                    )}
                    aria-pressed={active}
                  >
                    <Icon className="size-4 shrink-0" />
                    <span className="whitespace-nowrap">{t.label}</span>
                  </button>
                );
              })}
            </div>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <ShieldCheck className="size-4 text-emerald-600 dark:text-emerald-400" />
              {artifact
                ? `Trained on ${artifact.trainSize} samples · evaluated on ${artifact.testSize}`
                : "Training ensemble on the cohort…"}
            </div>
          </div>
        </section>

        <div className="mt-6">
          {!artifact ? (
            <TrainingSkeleton />
          ) : tab === "diagnosis" ? (
            <DiagnosisTab artifact={artifact} />
          ) : tab === "dataset" ? (
            <DatasetTab />
          ) : (
            <EvaluationTab artifact={artifact} />
          )}
        </div>

        <footer className="mt-12 border-t border-border pt-6 text-xs leading-relaxed text-muted-foreground">
          <p>
            OncoPredict is an educational and research prototype. Predictions
            are generated by models trained on a public dataset and must not be
            used as a substitute for professional medical diagnosis, biopsy or
            clinical judgement.
          </p>
          <p className="mt-2">
            Data: UCI Machine Learning Repository — Breast Cancer Wisconsin
            (Diagnostic), 569 samples, 7 of 30 features. Models trained in-browser
            with a stratified 80/20 train–test split.
          </p>
        </footer>
      </main>
    </div>
  );
}

function TrainingSkeleton() {
  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_400px]">
      <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
        <div className="h-5 w-48 animate-pulse rounded bg-muted" />
        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          {Array.from({ length: 7 }).map((_, i) => (
            <div key={i} className="space-y-3">
              <div className="h-3 w-28 animate-pulse rounded bg-muted" />
              <div className="h-2 w-full animate-pulse rounded bg-muted/70" />
              <div className="h-2 w-2/3 animate-pulse rounded bg-muted/70" />
            </div>
          ))}
        </div>
      </div>
      <div className="flex min-h-72 items-center justify-center rounded-2xl border border-border bg-card shadow-sm">
        <div className="flex flex-col items-center gap-3 text-sm text-muted-foreground">
          <span className="size-8 animate-spin rounded-full border-2 border-border border-t-teal-600" />
          Fitting models…
        </div>
      </div>
    </div>
  );
}
