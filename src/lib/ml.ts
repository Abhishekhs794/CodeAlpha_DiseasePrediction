import { RAW_DATA, type Diagnosis } from "./wdbc-data";

export const FEATURES = [
  {
    key: "meanRadius",
    label: "Mean Radius",
    short: "Radius",
    unit: "mm",
    description: "Mean of distances from center to points on the perimeter.",
  },
  {
    key: "meanTexture",
    label: "Mean Texture",
    short: "Texture",
    unit: "σ",
    description: "Standard deviation of gray-scale values in the cell image.",
  },
  {
    key: "meanPerimeter",
    label: "Mean Perimeter",
    short: "Perimeter",
    unit: "mm",
    description: "Mean size of the cell nucleus perimeter.",
  },
  {
    key: "meanArea",
    label: "Mean Area",
    short: "Area",
    unit: "mm²",
    description: "Mean area of the cell nucleus.",
  },
  {
    key: "meanSmoothness",
    label: "Mean Smoothness",
    short: "Smoothness",
    unit: "",
    description: "Local variation in radius lengths.",
  },
  {
    key: "meanCompactness",
    label: "Mean Compactness",
    short: "Compactness",
    unit: "",
    description: "Perimeter² / area − 1.0, a measure of shape regularity.",
  },
  {
    key: "meanConcavity",
    label: "Mean Concavity",
    short: "Concavity",
    unit: "",
    description: "Severity of concave portions of the nucleus contour.",
  },
] as const;

export type FeatureKey = (typeof FEATURES)[number]["key"];

export type DatasetRow = {
  id: number;
  diagnosis: Diagnosis;
  label: 0 | 1;
  features: number[];
};

export type FeatureStat = {
  key: FeatureKey;
  label: string;
  short: string;
  unit: string;
  description: string;
  min: number;
  max: number;
  mean: number;
  median: number;
  std: number;
  benignMean: number;
  malignantMean: number;
  step: number;
};

export type Metrics = {
  accuracy: number;
  precision: number;
  recall: number;
  f1: number;
  auc: number;
};

export type RocPoint = { fpr: number; tpr: number };

export type ConfusionMatrix = {
  truePositive: number;
  trueNegative: number;
  falsePositive: number;
  falseNegative: number;
};

export type ModelKey = "logistic" | "forest" | "svm";

export type ModelResult = {
  key: ModelKey;
  name: string;
  family: string;
  summary: string;
  hyperparams: { label: string; value: string }[];
  metrics: Metrics;
  confusion: ConfusionMatrix;
  roc: RocPoint[];
  probabilities: number[];
  color: string;
};

export type Predictors = {
  logistic: { w: number[]; b: number };
  forest: TreeNode[];
  svm: { w: number[]; b: number };
  platt: { a: number; b: number };
};

export type Artifact = {
  scaler: { mean: number[]; std: number[] };
  models: ModelResult[];
  predictors: Predictors;
  testLabels: number[];
  testSize: number;
  trainSize: number;
  bestModel: ModelKey;
};

export const DATASET: DatasetRow[] = RAW_DATA.map((row, i) => {
  const [diagnosis, ...features] = row;
  return {
    id: i + 1,
    diagnosis,
    label: diagnosis === "M" ? 1 : 0,
    features,
  };
});

const round = (v: number, d = 4) => Number(v.toFixed(d));

function mean(values: number[]): number {
  return values.reduce((a, b) => a + b, 0) / values.length;
}

function std(values: number[]): number {
  const m = mean(values);
  return Math.sqrt(
    values.reduce((acc, v) => acc + (v - m) ** 2, 0) / values.length
  );
}

function median(values: number[]): number {
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

export const FEATURE_STATS: FeatureStat[] = FEATURES.map((f, idx) => {
  const all = DATASET.map((r) => r.features[idx]);
  const benign = DATASET.filter((r) => r.label === 0).map((r) => r.features[idx]);
  const malignant = DATASET.filter((r) => r.label === 1).map((r) => r.features[idx]);
  const min = Math.min(...all);
  const max = Math.max(...all);
  return {
    key: f.key,
    label: f.label,
    short: f.short,
    unit: f.unit,
    description: f.description,
    min: round(min),
    max: round(max),
    mean: round(mean(all)),
    median: round(median(all)),
    std: round(std(all)),
    benignMean: round(mean(benign)),
    malignantMean: round(mean(malignant)),
    step: (max - min) / 200,
  };
});

export const CLASS_COUNTS = {
  benign: DATASET.filter((r) => r.label === 0).length,
  malignant: DATASET.filter((r) => r.label === 1).length,
};

export function correlationMatrix(): number[][] {
  const n = FEATURES.length;
  const cols = FEATURES.map((_, i) => DATASET.map((r) => r.features[i]));
  const matrix: number[][] = [];
  for (let i = 0; i < n; i++) {
    matrix[i] = [];
    for (let j = 0; j < n; j++) {
      const a = cols[i];
      const b = cols[j];
      const ma = mean(a);
      const mb = mean(b);
      let num = 0;
      let da = 0;
      let db = 0;
      for (let k = 0; k < a.length; k++) {
        const x = a[k] - ma;
        const y = b[k] - mb;
        num += x * y;
        da += x * x;
        db += y * y;
      }
      matrix[i][j] = da && db ? num / Math.sqrt(da * db) : 0;
    }
  }
  return matrix;
}

export function histogram(featureIndex: number, bins = 18) {
  const stat = FEATURE_STATS[featureIndex];
  const width = (stat.max - stat.min) / bins || 1;
  const buckets = Array.from({ length: bins }, (_, i) => ({
    from: stat.min + i * width,
    to: stat.min + (i + 1) * width,
    benign: 0,
    malignant: 0,
  }));
  for (const row of DATASET) {
    const v = row.features[featureIndex];
    let idx = Math.floor((v - stat.min) / width);
    if (idx >= bins) idx = bins - 1;
    if (idx < 0) idx = 0;
    if (row.label === 1) buckets[idx].malignant += 1;
    else buckets[idx].benign += 1;
  }
  return buckets.map((b) => ({
    range: `${round((b.from + b.to) / 2, stat.max > 100 ? 0 : 3)}`,
    benign: b.benign,
    malignant: b.malignant,
  }));
}

/* ------------------------------------------------------------------ */
/* Deterministic RNG + data splitting                                  */
/* ------------------------------------------------------------------ */

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle<T>(arr: T[], rand: () => number): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function buildSplit(seed = 42) {
  const rand = mulberry32(seed);
  const train: number[] = [];
  const test: number[] = [];
  for (const cls of [0, 1]) {
    const idx = DATASET.map((r, i) => (r.label === cls ? i : -1)).filter((i) => i >= 0);
    const shuffled = shuffle(idx, rand);
    const cut = Math.round(shuffled.length * 0.8);
    train.push(...shuffled.slice(0, cut));
    test.push(...shuffled.slice(cut));
  }
  return { train: shuffle(train, rand), test: shuffle(test, rand) };
}

/* ------------------------------------------------------------------ */
/* Metrics                                                             */
/* ------------------------------------------------------------------ */

function confusionAt(labels: number[], probs: number[], threshold: number): ConfusionMatrix {
  const cm = { truePositive: 0, trueNegative: 0, falsePositive: 0, falseNegative: 0 };
  for (let i = 0; i < labels.length; i++) {
    const pred = probs[i] >= threshold ? 1 : 0;
    if (pred === 1 && labels[i] === 1) cm.truePositive++;
    else if (pred === 0 && labels[i] === 0) cm.trueNegative++;
    else if (pred === 1 && labels[i] === 0) cm.falsePositive++;
    else cm.falseNegative++;
  }
  return cm;
}

function metricsFromConfusion(cm: ConfusionMatrix): Omit<Metrics, "auc"> {
  const { truePositive: tp, trueNegative: tn, falsePositive: fp, falseNegative: fn } = cm;
  const accuracy = (tp + tn) / (tp + tn + fp + fn);
  const precision = tp + fp === 0 ? 0 : tp / (tp + fp);
  const recall = tp + fn === 0 ? 0 : tp / (tp + fn);
  const f1 = precision + recall === 0 ? 0 : (2 * precision * recall) / (precision + recall);
  return { accuracy, precision, recall, f1 };
}

function rocCurve(labels: number[], probs: number[]): { points: RocPoint[]; auc: number } {
  const pairs = labels.map((y, i) => ({ y, p: probs[i] }));
  const thresholds = [...new Set(probs)].sort((a, b) => b - a);
  const pos = labels.filter((y) => y === 1).length;
  const neg = labels.length - pos;
  const points: RocPoint[] = [{ fpr: 0, tpr: 0 }];
  let auc = 0;
  let prevFpr = 0;
  let prevTpr = 0;
  for (const t of thresholds) {
    let tp = 0;
    let fp = 0;
    for (const pair of pairs) {
      if (pair.p >= t) {
        if (pair.y === 1) tp++;
        else fp++;
      }
    }
    const tpr = tp / pos;
    const fpr = fp / neg;
    auc += ((fpr - prevFpr) * (tpr + prevTpr)) / 2;
    points.push({ fpr, tpr });
    prevFpr = fpr;
    prevTpr = tpr;
  }
  points.push({ fpr: 1, tpr: 1 });
  return { points, auc };
}

/* ------------------------------------------------------------------ */
/* Logistic regression (full-batch gradient descent, L2)               */
/* ------------------------------------------------------------------ */

function sigmoid(z: number): number {
  if (z >= 0) return 1 / (1 + Math.exp(-z));
  const e = Math.exp(z);
  return e / (1 + e);
}

function trainLogistic(
  X: number[][],
  y: number[],
  opts = { lr: 0.5, epochs: 800, l2: 0.01 }
): { w: number[]; b: number } {
  const n = X.length;
  const d = X[0].length;
  const w = new Array(d).fill(0);
  let b = 0;
  for (let epoch = 0; epoch < opts.epochs; epoch++) {
    const gw = new Array(d).fill(0);
    let gb = 0;
    for (let i = 0; i < n; i++) {
      let z = b;
      for (let j = 0; j < d; j++) z += w[j] * X[i][j];
      const err = sigmoid(z) - y[i];
      for (let j = 0; j < d; j++) gw[j] += err * X[i][j];
      gb += err;
    }
    for (let j = 0; j < d; j++) w[j] -= opts.lr * (gw[j] / n + opts.l2 * w[j]);
    b -= opts.lr * (gb / n);
  }
  return { w, b };
}

function logisticProb(model: { w: number[]; b: number }, x: number[]): number {
  let z = model.b;
  for (let j = 0; j < x.length; j++) z += model.w[j] * x[j];
  return sigmoid(z);
}

/* ------------------------------------------------------------------ */
/* Random forest (CART, gini, bootstrap + feature subsampling)         */
/* ------------------------------------------------------------------ */

type TreeNode = {
  value: number;
  feature?: number;
  threshold?: number;
  left?: TreeNode;
  right?: TreeNode;
};

function gini(y: number[]): number {
  if (!y.length) return 0;
  const p = y.reduce((a, b) => a + b, 0) / y.length;
  return 2 * p * (1 - p);
}

function buildTree(
  X: number[][],
  y: number[],
  idx: number[],
  depth: number,
  rand: () => number,
  maxDepth: number,
  minLeaf: number,
  features: number[]
): TreeNode {
  const labels = idx.map((i) => y[i]);
  const p = labels.reduce((a, b) => a + b, 0) / labels.length;
  if (depth >= maxDepth || labels.length <= minLeaf || p === 0 || p === 1) {
    return { value: p };
  }

  let bestGain = 0;
  let bestFeature = -1;
  let bestThreshold = 0;
  const parentImpurity = gini(labels);

  const candidateFeatures = shuffle(features, rand).slice(
    0,
    Math.max(2, Math.round(Math.sqrt(features.length)))
  );

  for (const f of candidateFeatures) {
    const values = idx.map((i) => X[i][f]).sort((a, b) => a - b);
    const unique = [...new Set(values)];
    if (unique.length < 2) continue;
    const maxCandidates = Math.min(24, unique.length - 1);
    for (let c = 1; c <= maxCandidates; c++) {
      const pos = Math.floor((c * unique.length) / (maxCandidates + 1));
      const threshold = (unique[pos - 1] + unique[pos]) / 2;
      const left: number[] = [];
      const right: number[] = [];
      for (const i of idx) (X[i][f] <= threshold ? left : right).push(i);
      if (left.length < minLeaf || right.length < minLeaf) continue;
      const weighted =
        (left.length / idx.length) * gini(left.map((i) => y[i])) +
        (right.length / idx.length) * gini(right.map((i) => y[i]));
      const gain = parentImpurity - weighted;
      if (gain > bestGain) {
        bestGain = gain;
        bestFeature = f;
        bestThreshold = threshold;
      }
    }
  }

  if (bestFeature === -1) return { value: p };
  const leftIdx = idx.filter((i) => X[i][bestFeature] <= bestThreshold);
  const rightIdx = idx.filter((i) => X[i][bestFeature] > bestThreshold);
  if (!leftIdx.length || !rightIdx.length) return { value: p };
  return {
    value: p,
    feature: bestFeature,
    threshold: bestThreshold,
    left: buildTree(X, y, leftIdx, depth + 1, rand, maxDepth, minLeaf, features),
    right: buildTree(X, y, rightIdx, depth + 1, rand, maxDepth, minLeaf, features),
  };
}

function treePredict(node: TreeNode, x: number[]): number {
  if (node.feature === undefined) return node.value;
  return x[node.feature] <= (node.threshold as number)
    ? treePredict(node.left as TreeNode, x)
    : treePredict(node.right as TreeNode, x);
}

function trainForest(
  X: number[][],
  y: number[],
  rand: () => number,
  opts = { trees: 60, maxDepth: 7, minLeaf: 2 }
): TreeNode[] {
  const trees: TreeNode[] = [];
  const allIdx = X.map((_, i) => i);
  const features = X[0].map((_, i) => i);
  for (let t = 0; t < opts.trees; t++) {
    const bootstrap = Array.from({ length: X.length }, () => allIdx[Math.floor(rand() * allIdx.length)]);
    trees.push(
      buildTree(X, y, bootstrap, 0, rand, opts.maxDepth, opts.minLeaf, features)
    );
  }
  return trees;
}

function forestProb(trees: TreeNode[], x: number[]): number {
  return trees.reduce((acc, t) => acc + treePredict(t, x), 0) / trees.length;
}

/* ------------------------------------------------------------------ */
/* Linear SVM (hinge-loss SGD) + Platt calibration                     */
/* ------------------------------------------------------------------ */

function trainSvm(
  X: number[][],
  y: number[],
  rand: () => number,
  opts = { epochs: 120, lambda: 0.001 }
): { w: number[]; b: number } {
  const d = X[0].length;
  const w = new Array(d).fill(0);
  let b = 0;
  const order = X.map((_, i) => i);
  let lr = 0.05;
  for (let epoch = 0; epoch < opts.epochs; epoch++) {
    const shuffled = shuffle(order, rand);
    lr = 0.05 / (1 + 0.02 * epoch);
    for (const i of shuffled) {
      const sign = y[i] === 1 ? 1 : -1;
      let dot = b;
      for (let j = 0; j < d; j++) dot += w[j] * X[i][j];
      const margin = sign * dot;
      for (let j = 0; j < d; j++) {
        const grad = opts.lambda * w[j] - (margin < 1 ? sign * X[i][j] : 0);
        w[j] -= lr * grad;
      }
      if (margin < 1) b += lr * sign;
    }
  }
  return { w, b };
}

function svmDecision(model: { w: number[]; b: number }, x: number[]): number {
  let z = model.b;
  for (let j = 0; j < x.length; j++) z += model.w[j] * x[j];
  return z;
}

function fitPlatt(scores: number[], labels: number[]): { a: number; b: number } {
  let a = 1;
  let b = 0;
  for (let iter = 0; iter < 300; iter++) {
    let ga = 0;
    let gb = 0;
    for (let i = 0; i < scores.length; i++) {
      const p = sigmoid(a * scores[i] + b);
      ga += (p - labels[i]) * scores[i];
      gb += p - labels[i];
    }
    a -= 0.1 * (ga / scores.length);
    b -= 0.1 * (gb / scores.length);
  }
  return { a, b };
}

/* ------------------------------------------------------------------ */
/* Training pipeline                                                   */
/* ------------------------------------------------------------------ */

const MODEL_META: Record<
  ModelKey,
  { name: string; family: string; summary: string; hyperparams: { label: string; value: string }[]; color: string }
> = {
  logistic: {
    name: "Logistic Regression",
    family: "Linear · L2 regularised",
    summary:
      "Fits a linear decision boundary on standardised features. Fast, fully interpretable, and a strong clinical baseline.",
    hyperparams: [
      { label: "Solver", value: "Batch gradient descent" },
      { label: "Regularisation", value: "L2 · λ = 0.01" },
      { label: "Epochs", value: "800" },
      { label: "Threshold", value: "0.50" },
    ],
    color: "#0ea5e9",
  },
  forest: {
    name: "Random Forest",
    family: "Ensemble · 60 trees",
    summary:
      "Bootstrapped CART trees with gini splits and random feature subsets. Captures non-linear interactions between cell geometry features.",
    hyperparams: [
      { label: "Estimators", value: "60 trees" },
      { label: "Max depth", value: "7" },
      { label: "Max features", value: "√p ≈ 3" },
      { label: "Threshold", value: "0.50" },
    ],
    color: "#8b5cf6",
  },
  svm: {
    name: "Support Vector Machine",
    family: "Linear · hinge loss",
    summary:
      "Maximises the margin between classes with hinge-loss SGD. Scores are Platt-calibrated so they can be read as probabilities.",
    hyperparams: [
      { label: "Kernel", value: "Linear" },
      { label: "Loss", value: "Hinge · SGD" },
      { label: "L2 penalty", value: "0.001" },
      { label: "Calibration", value: "Platt scaling" },
    ],
    color: "#f59e0b",
  },
};

function evaluate(
  key: ModelKey,
  labels: number[],
  probs: number[]
): ModelResult {
  const cm = confusionAt(labels, probs, 0.5);
  const base = metricsFromConfusion(cm);
  const { points, auc } = rocCurve(labels, probs);
  const meta = MODEL_META[key];
  return {
    key,
    name: meta.name,
    family: meta.family,
    summary: meta.summary,
    hyperparams: meta.hyperparams,
    color: meta.color,
    confusion: cm,
    roc: points,
    probabilities: probs,
    metrics: {
      accuracy: base.accuracy,
      precision: base.precision,
      recall: base.recall,
      f1: base.f1,
      auc,
    },
  };
}

let cachedArtifact: Artifact | null = null;

export function getArtifact(): Artifact {
  if (cachedArtifact) return cachedArtifact;

  const { train, test } = buildSplit(42);
  const rawTrain = train.map((i) => DATASET[i].features);
  const yTrain = train.map((i) => DATASET[i].label);
  const rawTest = test.map((i) => DATASET[i].features);
  const yTest = test.map((i) => DATASET[i].label);

  const d = FEATURES.length;
  const meanVec = Array.from({ length: d }, (_, j) => mean(rawTrain.map((r) => r[j])));
  const stdVec = Array.from({ length: d }, (_, j) => {
    const s = std(rawTrain.map((r) => r[j]));
    return s === 0 ? 1 : s;
  });

  const scale = (rows: number[][]) =>
    rows.map((r) => r.map((v, j) => (v - meanVec[j]) / stdVec[j]));

  const XTrain = scale(rawTrain);
  const XTest = scale(rawTest);

  const lrModel = trainLogistic(XTrain, yTrain);
  const lrTrain = XTrain.map((x) => logisticProb(lrModel, x));
  const lrTest = XTest.map((x) => logisticProb(lrModel, x));

  const rand = mulberry32(7);
  const forest = trainForest(XTrain, yTrain, rand);
  const rfTest = XTest.map((x) => forestProb(forest, x));

  const svmModel = trainSvm(XTrain, yTrain, mulberry32(11));
  const svmTrainScores = XTrain.map((x) => svmDecision(svmModel, x));
  const platt = fitPlatt(svmTrainScores, yTrain);
  const svmTest = XTest.map((x) => sigmoid(platt.a * svmDecision(svmModel, x) + platt.b));

  const models = [
    evaluate("logistic", yTest, lrTest),
    evaluate("forest", yTest, rfTest),
    evaluate("svm", yTest, svmTest),
  ];

  const bestModel = models.reduce((best, m) =>
    m.metrics.f1 > best.metrics.f1 ? m : best
  ).key;

  cachedArtifact = {
    scaler: { mean: meanVec, std: stdVec },
    models,
    predictors: { logistic: lrModel, forest, svm: svmModel, platt },
    testLabels: yTest,
    testSize: test.length,
    trainSize: train.length,
    bestModel,
  };
  return cachedArtifact;
}

export type Prediction = {
  probability: number;
  label: "Benign" | "Malignant";
  confidence: number;
  perModel: { key: ModelKey; name: string; color: string; probability: number }[];
  contributions: { key: FeatureKey; label: string; value: number; z: number; impact: number }[];
  agreement: number;
};

export function predictPatient(values: number[]): Prediction {
  const artifact = getArtifact();
  const z = values.map((v, j) => (v - artifact.scaler.mean[j]) / artifact.scaler.std[j]);
  const { logistic, forest, svm, platt } = artifact.predictors;

  const probs: Record<ModelKey, number> = {
    logistic: logisticProb(logistic, z),
    forest: forestProb(forest, z),
    svm: sigmoid(platt.a * svmDecision(svm, z) + platt.b),
  };

  const probability =
    (probs.logistic + probs.forest + probs.svm) / artifact.models.length;
  const label: "Benign" | "Malignant" = probability >= 0.5 ? "Malignant" : "Benign";
  const confidence = Math.max(probability, 1 - probability) * 100;

  const contributions = FEATURES.map((f, j) => ({
    key: f.key,
    label: f.short,
    value: values[j],
    z: z[j],
    impact: logistic.w[j] * z[j],
  })).sort((a, b) => Math.abs(b.impact) - Math.abs(a.impact));

  const perModel = artifact.models.map((m) => ({
    key: m.key,
    name: m.name,
    color: m.color,
    probability: probs[m.key],
  }));

  const agreement =
    perModel.filter((m) => (m.probability >= 0.5 ? "Malignant" : "Benign") === label).length /
    perModel.length;

  return { probability, label, confidence, perModel, contributions, agreement };
}

export function riskTier(probability: number): {
  label: string;
  tone: "low" | "moderate" | "high";
} {
  if (probability < 0.25) return { label: "Low risk", tone: "low" };
  if (probability < 0.5) return { label: "Moderate risk", tone: "moderate" };
  if (probability < 0.8) return { label: "Elevated risk", tone: "high" };
  return { label: "High risk", tone: "high" };
}
