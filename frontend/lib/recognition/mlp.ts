export type MlpModel = {
  classes: string[];
  weights: number[][][];
  biases: number[][];
  mean: number[];
  scale: number[];
};

export type Prediction = { label: string; score: number; runnerUp: { label: string; score: number } | null };

let cached: MlpModel | null = null;

export async function loadMlp(url = "/model/mlp.json"): Promise<MlpModel> {
  if (cached) return cached;

  const response = await fetch(url);
  if (!response.ok) throw new Error(`Model MLP tidak ditemukan (${response.status}).`);
  const raw = await response.json();

  if (!Array.isArray(raw?.classes) || !Array.isArray(raw?.weights) || !Array.isArray(raw?.biases)) {
    throw new Error("Format model MLP tidak dikenali.");
  }

  cached = {
    classes: raw.classes as string[],
    weights: raw.weights as number[][][],
    biases: raw.biases as number[][],
    mean: raw.scaler?.mean as number[],
    scale: raw.scaler?.scale as number[],
  };
  return cached;
}

function dense(input: number[], weight: number[][], bias: number[]) {
  const out = new Array<number>(bias.length).fill(0);
  for (let o = 0; o < bias.length; o += 1) out[o] = bias[o];
  for (let i = 0; i < input.length; i += 1) {
    const value = input[i];
    if (value === 0) continue;
    const row = weight[i];
    for (let o = 0; o < row.length; o += 1) out[o] += value * row[o];
  }
  return out;
}

function relu(values: number[]) {
  return values.map((v) => (v > 0 ? v : 0));
}

function softmax(values: number[]) {
  const max = Math.max(...values);
  const exp = values.map((v) => Math.exp(v - max));
  const sum = exp.reduce((a, b) => a + b, 0);
  return exp.map((v) => v / sum);
}

export function predict(model: MlpModel, features: number[]): Prediction {
  if (features.length !== model.mean.length) {
    throw new Error(`Panjang fitur ${features.length} tidak cocok dengan model (${model.mean.length}).`);
  }

  const standardized = features.map((value, index) => (value - model.mean[index]) / (model.scale[index] || 1));

  let activation = standardized;
  for (let layer = 0; layer < model.weights.length; layer += 1) {
    activation = dense(activation, model.weights[layer], model.biases[layer]);
    activation = layer === model.weights.length - 1 ? softmax(activation) : relu(activation);
  }

  let best = 0;
  let second = -1;
  for (let i = 1; i < activation.length; i += 1) {
    if (activation[i] > activation[best]) {
      second = best;
      best = i;
    } else if (second === -1 || activation[i] > activation[second]) {
      second = i;
    }
  }

  return {
    label: model.classes[best] ?? "",
    score: activation[best] ?? 0,
    runnerUp: second >= 0
      ? { label: model.classes[second] ?? "", score: activation[second] ?? 0 }
      : null,
  };
}
