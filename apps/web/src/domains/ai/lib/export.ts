/** Takes a trained network out of the browser: as JSON, as a Python program, as a PyTorch training job and as an ONNX file. */
import type { Recipe, Task } from "./data.ts";
import type { Mlp, Setup } from "./models.ts";
import { table } from "./tensor.ts";

export interface Saved { recipe: Recipe[]; task: Task; mlp: Mlp }
const round = (m: number[][]) => m.map((r) => r.map((v) => +v.toPrecision(7)));
export const asJson = ({ recipe, task, mlp }: Saved) => JSON.stringify({ format: "nudge-model-1", inputs: recipe, output: task, activation: mlp.act, layers: mlp.W.map((w, l) => ({ weights: round(table(w)), bias: round(table(mlp.B[l]))[0] })) });

const READ = `

def read_table(path):
    """Reads a CSV file whose columns are separated by commas, semicolons or tabs."""
    with open(path, newline="", encoding="utf-8-sig") as f:
        first = f.readline()
        f.seek(0)
        return list(csv.DictReader(f, delimiter=max(",;\\t", key=first.count)))
`;
/** JSON is also valid Python, apart from true, false and null, which never occur in a saved model. */
export const asPython = (s: Saved) => `"""Predicts "${s.task.target.replace(/["\\\n]/g, " ")}". Needs only numpy. Made with Nudge."""
import csv
import json
import sys
import numpy as np

MODEL = json.loads(r'''${asJson(s).replace(/'/g, "\\u0027")}''')
ACT = {
    "relu": lambda z: np.maximum(z, 0),
    "tanh": np.tanh,
    "sigmoid": lambda z: 1 / (1 + np.exp(-z)),
    "gelu": lambda z: 0.5 * z * (1 + np.tanh(np.sqrt(2 / np.pi) * (z + 0.044715 * z**3))),
    "linear": lambda z: z,
}[MODEL["activation"]]


def number(value):
    try:
        return float(value)
    except (TypeError, ValueError):
        return None


def predict(row):
    """row: a dictionary with one entry per column, such as a line read by csv.DictReader."""
    x = []
    for c in MODEL["inputs"]:
        value = row.get(c["from"], "")
        if c["kind"] == "number":
            v = number(value)
            x.append(0.0 if v is None else (v - c["mid"]) / c["spread"])
        else:
            x += [float(str(value) == w) for w in c["values"]]
    x = np.array(x)
    for i, layer in enumerate(MODEL["layers"]):
        x = x @ np.array(layer["weights"]) + np.array(layer["bias"])
        if i < len(MODEL["layers"]) - 1:
            x = ACT(x)
    out = MODEL["output"]
    if out["kind"] == "number":
        return float(x[0] * out["spread"] + out["mid"])
    p = np.exp(x - x.max())
    return dict(zip(out["classes"], (p / p.sum()).round(4).tolist()))
${READ}

if __name__ == "__main__":
    for row in read_table(sys.argv[1]):
        print(predict(row))
`;

/** The same training as a PyTorch program, for a computer with a graphics card. */
export const asJob = (s: Saved, o: Setup, epochs: number) => {
  const inputs = s.recipe.reduce((n, q) => n + (q.kind === "number" ? 1 : q.values.length), 0);
  const act = { relu: "nn.ReLU()", tanh: "nn.Tanh()", sigmoid: "nn.Sigmoid()", gelu: 'nn.GELU(approximate="tanh")', linear: "nn.Identity()" }[s.mlp.act];
  const sizes = [inputs, ...s.mlp.W.map((w) => w.cols)];
  const classes = s.task.kind === "class";
  return `"""Trains the same model with PyTorch, on a graphics card if there is one. Usage: python train.py data.csv"""
import csv, json, random, sys
import torch
from torch import nn

INPUTS = json.loads(r'''${JSON.stringify(s.recipe).replace(/'/g, "\\u0027")}''')
OUTPUT = json.loads(r'''${JSON.stringify(s.task).replace(/'/g, "\\u0027")}''')
device = "cuda" if torch.cuda.is_available() else "mps" if torch.backends.mps.is_available() else "cpu"


def number(v):
    try:
        return float(v)
    except ValueError:
        return None


def encode(row):
    x = []
    for c in INPUTS:
        if c["kind"] == "number":
            v = number(row[c["from"]])
            x.append(0.0 if v is None else (v - c["mid"]) / c["spread"])
        else:
            x += [float(row[c["from"]] == w) for w in c["values"]]
    return x
${READ}

rows = [r for r in read_table(sys.argv[1]) if ${classes ? 'r[OUTPUT["target"]] in OUTPUT["classes"]' : 'number(r[OUTPUT["target"]]) is not None'}]
random.Random(1).shuffle(rows)
X = torch.tensor([encode(r) for r in rows], device=device)
${classes ? 'Y = torch.tensor([OUTPUT["classes"].index(r[OUTPUT["target"]]) for r in rows], device=device)' : 'Y = torch.tensor([[(float(r[OUTPUT["target"]]) - OUTPUT["mid"]) / OUTPUT["spread"]] for r in rows], device=device)'}
cut = int(len(rows) * 0.85)

model = nn.Sequential(
${sizes.slice(1).map((n, i) => `    nn.Linear(${sizes[i]}, ${n}),${i < sizes.length - 2 ? ` ${act},${o.dropout ? ` nn.Dropout(${o.dropout}),` : ""}` : ""}`).join("\n")}
).to(device)
loss_fn = ${classes ? "nn.CrossEntropyLoss()" : "nn.MSELoss()"}
optimizer = torch.optim.Adam(model.parameters(), lr=${+o.rate.toPrecision(3)}, weight_decay=${o.decay})

for epoch in range(${epochs}):
    model.train()
    for part in torch.randperm(cut, device=device).split(${o.batch}):
        optimizer.zero_grad()
        loss_fn(model(X[part]), Y[part]).backward()
        optimizer.step()
    if epoch % 10 == 9:
        model.eval()
        with torch.no_grad():
            out = model(X[cut:])
            print(epoch + 1, "loss on held-out rows", round(loss_fn(out, Y[cut:]).item(), 4)${classes ? ', "right", round((out.argmax(1) == Y[cut:]).float().mean().item(), 4)' : ""})
torch.save(model.state_dict(), "model.pt")
`;
};

/* ------------------------------------------------------------------ ONNX */
/** Just enough of the protobuf format to write an ONNX file. Field numbers come from onnx.proto. */
const varint = (n: number): number[] => { const o = []; while (n > 127) { o.push((n & 127) | 128); n = Math.floor(n / 128); } return [...o, n]; };
const whole = (field: number, n: number) => [...varint(field * 8), ...varint(n)];
const chunk = (field: number, b: ArrayLike<number>) => [...varint(field * 8 + 2), ...varint(b.length), ...Array.from(b)];
const text = (field: number, s: string) => chunk(field, new TextEncoder().encode(s));
const floats = (v: ArrayLike<number>) => new Uint8Array(Float32Array.from(v).buffer);
const initial = (name: string, dims: number[], v: ArrayLike<number>) => chunk(5, [...dims.flatMap((d) => whole(1, d)), ...whole(2, 1), ...text(8, name), ...chunk(9, floats(v))]);
const node = (op: string, input: string[], output: string, attribute: number[] = []) => chunk(1, [...input.flatMap((s) => text(1, s)), ...text(2, output), ...text(4, op), ...attribute]);
const shape = (field: number, name: string, width: number) => chunk(field, [...text(1, name), ...chunk(2, chunk(1, [...whole(1, 1), ...chunk(2, [...chunk(1, text(2, "rows")), ...chunk(1, whole(1, width))])]))]);
/** The network as an ONNX file. Its input is the prepared table: scaled numbers and one column per word. */
export function asOnnx({ task, mlp }: Saved): Uint8Array<ArrayBuffer> {
  const last = mlp.W.length - 1;
  const nodes: number[] = [];
  const starts: number[] = [];
  const op = { relu: "Relu", tanh: "Tanh", sigmoid: "Sigmoid", linear: "Identity", gelu: "Gelu" }[mlp.act];
  mlp.W.forEach((w, l) => {
    starts.push(...initial(`W${l}`, [w.rows, w.cols], w.v), ...initial(`B${l}`, [w.cols], mlp.B[l].v));
    nodes.push(...node("Gemm", [l ? `a${l}` : "input", `W${l}`, `B${l}`], l === last ? (task.kind === "class" ? "scores" : "output") : `z${l}`));
    if (l < last) nodes.push(...node(op, [`z${l}`], `a${l + 1}`, mlp.act === "gelu" ? chunk(5, [...text(1, "approximate"), ...text(4, "tanh"), ...whole(20, 3)]) : []));
  });
  if (task.kind === "class") nodes.push(...node("Softmax", ["scores"], "output", chunk(5, [...text(1, "axis"), ...whole(3, 1), ...whole(20, 2)])));
  const graph = [...nodes, ...text(2, "nudge"), ...starts, ...shape(11, "input", mlp.W[0].rows), ...shape(12, "output", mlp.W[last].cols)];
  return Uint8Array.from([...whole(1, 9), ...text(2, "nudge"), ...chunk(7, graph), ...chunk(8, whole(2, 20))]);
}
