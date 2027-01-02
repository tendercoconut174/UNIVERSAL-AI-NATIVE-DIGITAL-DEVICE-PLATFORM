"use client";

import type { ComponentType } from "react";
import { from } from "@/labs/kit/from";


const algebra = () => import("./algebra");
const chance = () => import("./chance");
const learning = () => import("./learning");
const classifiers = () => import("./classifiers");
const networks = () => import("./networks");
const sequence = () => import("./sequence");
const language = () => import("./language");
const modern = () => import("./modern");
const llm = () => import("./llm");
const practice = () => import("./practice");
const shift = () => import("./shift");
const engineering = () => import("./engineering");
const behaviour = () => import("./behaviour");

const theory = () => import("./theory");
const generative = () => import("./generative");

const builder = () => import("./builder");
const gpt = () => import("./gpt");
const research = () => import("./research");
const frontier = () => import("./frontier");
const worlds = () => import("./worlds");

const classical = () => import("./classical");
const applied = () => import("./applied");
const clustering = () => import("./clustering");
const maths = () => import("./maths");
const programming = () => import("./programming");
const programmingAlgorithms = () => import("./programming-algorithms");
const programmingData = () => import("./programming-data");
const programmingReal = () => import("./programming-real");
const classicalNlp = () => import("./classical-nlp");
const methods = () => import("./methods");
const deep = () => import("./deep");

const opsModels = () => import("./ops-models");
const opsLive = () => import("./ops-live");
const safety = () => import("./safety");

const play = () => import("./play");
/** On the front page of the domain. */
export const Hero = from(play, "FirstNetwork");

/** Lesson slug → its lab. The large labs under /labs start with "lab-". */
export const LABS: Record<string, ComponentType> = {
  "values-and-variables": from(programming, "ValuesAndVariables"),
  "choices-and-loops": from(programming, "ChoicesAndLoops"),
  functions: from(programming, "FunctionsBench"),
  "lists-dictionaries-strings": from(programming, "ListsDictsStrings"),
  "numpy-arrays": from(programming, "NumpyArrays"),
  debugging: from(programming, "DebuggingBench"),
  "searching-and-sorting": from(programmingAlgorithms, "SearchingAndSorting"),
  "cost-of-a-program": from(programmingAlgorithms, "CostOfProgram"),
  "recursion-trees-graphs": from(programmingAlgorithms, "RecursionTreesGraphs"),
  "hashing-and-sets": from(programmingAlgorithms, "HashingAndSets"),
  "shapes-and-broadcasting": from(programmingData, "ShapesAndBroadcasting"),
  plotting: from(programmingData, "PlottingBench"),
  "tables-with-pandas": from(programmingData, "TablesWithPandas"),
  "testing-your-code": from(programmingReal, "TestingYourCode"),
  "files-and-apis": from(programmingReal, "FilesAndApis"),
  "reading-model-code": from(programmingReal, "ReadingModelCode"),
  "text-as-counts": from(classicalNlp, "TextAsCounts"),
  "ngram-language-models": from(classicalNlp, "NgramLanguageModels"),
  "text-classification": from(classicalNlp, "TextClassification"),
  "sequence-labelling": from(classicalNlp, "SequenceLabelling"),
  "topic-models": from(classicalNlp, "TopicModels"),
  "summarisation": from(classicalNlp, "Summarisation"),
  "question-answering": from(classicalNlp, "QuestionAnswering"),
  "machine-translation": from(classicalNlp, "MachineTranslation"),
  vectors: from(maths, "AddArrows"),
  "length-and-distance": from(maths, "Distances"),
  "dot-product": from(algebra, "Vectors"),
  "basis-and-span": from(maths, "Reach"),
  matrices: from(algebra, "Matrices"),
  "matrix-multiplication": from(maths, "TwoMoves"),
  "inverse-and-rank": from(maths, "Undo"),
  eigenvectors: from(classical, "Eigen"),
  "singular-values": from(maths, "Layers"),
  derivatives: from(algebra, "Derivatives"),
  gradients: from(algebra, "Gradients"),
  "chain-rule": from(algebra, "ChainRule"),
  curvature: from(maths, "Bending"),
  probability: from(maths, "Throws"),
  "bayes-rule": from(chance, "Bayes"),
  "mean-and-variance": from(maths, "Balance"),
  distributions: from(chance, "Distributions"),
  "binomial-and-poisson": from(maths, "Counting"),
  correlation: from(maths, "Together"),
  "maximum-likelihood": from(maths, "FitBell"),
  estimation: from(classical, "Estimate"),
  "hypothesis-tests": from(maths, "Shuffled"),
  "information-theory": from(maths, "Codes"),
  "cross-entropy": from(theory, "Information"),
  optimization: from(algebra, "Optimization"),
  "constrained-optimization": from(maths, "Budget"),
  "numerical-computation": from(theory, "Precision"),

  "what-is-machine-learning": from(learning, "RuleOrLearned"),
  "supervised-unsupervised": from(learning, "LabelsOrNot"),
  "linear-regression": from(learning, "LinearRegression"),
  "multiple-regression": from(methods, "ManyFeatures"),
  "loss-functions": from(learning, "LossFunctions"),
  "gradient-descent": from(learning, "GradientDescent"),
  "stochastic-gradient-descent": from(methods, "MiniBatches"),
  "logistic-regression": from(learning, "LogisticRegression"),
  "softmax-regression": from(methods, "ManyClasses"),
  "naive-bayes": from(classical, "SpamWords"),
  "train-test": from(learning, "WinnersCurse"),
  "cross-validation": from(methods, "Folds"),
  "data-leakage": from(methods, "Leaks"),
  "hyperparameter-tuning": from(methods, "Tuning"),
  overfitting: from(learning, "Overfitting"),
  "bias-variance": from(learning, "BiasVariance"),
  regularization: from(learning, "Regularization"),
  "feature-engineering": from(classical, "Features"),
  "feature-scaling": from(methods, "Scales"),
  "encoding-categories": from(methods, "Towns"),
  "missing-values": from(methods, "Holes"),
  "nearest-neighbours": from(classifiers, "NearestNeighbours"),
  "decision-trees": from(classifiers, "DecisionTree"),
  "random-forests": from(classifiers, "RandomForest"),
  "gradient-boosting": from(classical, "Boosting"),
  "support-vector-machines": from(classifiers, "SupportVectors"),
  "kernel-trick": from(methods, "Kernels"),
  clustering: from(clustering, "Clustering"),
  "k-means": from(learning, "KMeans"),
  "choosing-k": from(clustering, "ChoosingK"),
  "hierarchical-clustering": from(clustering, "Hierarchical"),
  dbscan: from(clustering, "Dbscan"),
  "gaussian-mixtures": from(clustering, "GaussianMixture"),
  "dimensionality-reduction": from(theory, "Components"),
  "t-sne-umap": from(methods, "NeighbourMap"),
  "recommender-systems": from(methods, "SimilarTaste"),
  "matrix-factorization": from(classical, "Recommend"),
  "time-series": from(methods, "SeriesParts"),
  forecasting: from(classical, "Forecasting"),
  "reinforcement-learning": from(methods, "Policies"),
  "multi-armed-bandits": from(methods, "Adverts"),
  "q-learning": from(learning, "GridWorld"),
  "policy-gradients": from(classical, "Policy"),

  perceptron: from(networks, "Perceptron"),
  "neural-networks": from(networks, "NeuralNetwork"),
  "activation-functions": from(networks, "Activations"),
  backpropagation: from(networks, "Backprop"),
  optimizers: from(networks, "Optimizers"),
  "learning-rate-schedules": from(deep, "RatePlans"),
  "weight-initialization": from(networks, "WeightInit"),
  "batch-normalization": from(networks, "BatchNorm"),
  "layer-normalization": from(deep, "NormTable"),
  "residual-connections": from(theory, "Residual"),
  dropout: from(networks, "Dropout"),
  "data-augmentation": from(deep, "Augment"),
  "convolutional-networks": from(sequence, "Convolution"),
  pooling: from(deep, "PoolingView"),
  "cnn-architectures": from(deep, "Designs"),
  "transfer-learning": from(deep, "Transfer"),
  "object-detection": from(deep, "Detector"),
  "image-segmentation": from(deep, "Masks"),
  "recurrent-networks": from(sequence, "Recurrent"),
  "lstm-gru": from(sequence, "Gates"),
  embeddings: from(sequence, "Embeddings"),
  word2vec: from(deep, "WordGame"),
  "graph-neural-networks": from(applied, "Messages"),
  autoencoders: from(generative, "Autoencoder"),
  "variational-autoencoders": from(generative, "Vae"),
  gans: from(generative, "Gan"),
  "diffusion-models": from(applied, "Diffusion"),
  "latent-diffusion": from(deep, "LatentDiffusion"),
  attention: from(sequence, "SoftLookup"),

  tokenization: from(language, "Tokenizer"),
  "self-attention": from(language, "SelfAttention"),
  "multi-head-attention": from(language, "MultiHead"),
  "efficient-attention": from(llm, "CheapAttention"),
  "positional-encoding": from(language, "Positional"),
  "rotary-embeddings": from(llm, "TurnedPositions"),
  transformers: from(language, "TransformerBlock"),
  "transformer-size": from(llm, "ModelSize"),
  "encoder-decoder": from(language, "EncoderDecoder"),
  "language-models": from(language, "LanguageModel"),
  sampling: from(llm, "DrawWords"),
  "training-data": from(llm, "CleanData"),
  "scaling-laws": from(applied, "Scaling"),
  prompting: from(applied, "InContext"),
  "chain-of-thought": from(llm, "StepByStep"),
  "structured-output": from(llm, "ForcedForm"),
  "fine-tuning": from(language, "FineTune"),
  distillation: from(modern, "Distillation"),
  quantization: from(modern, "Quantization"),
  "vector-search": from(applied, "DrawerSearch"),
  hnsw: from(llm, "GraphSearch"),
  rag: from(modern, "Retrieval"),
  chunking: from(llm, "CutDocuments"),
  reranking: from(llm, "Rerank"),
  "rag-evaluation": from(llm, "GradeRag"),
  "mixture-of-experts": from(modern, "Experts"),
  "state-space-models": from(theory, "StateSpace"),
  "vision-transformers": from(modern, "VisionTransformer"),
  "multimodal-models": from(modern, "Multimodal"),
  "speech-recognition": from(llm, "Hearing"),
  jepa: from(modern, "Jepa"),

  "self-supervised-learning": from(behaviour, "MaskedWords"),
  "contrastive-learning": from(behaviour, "Contrastive"),
  "synthetic-data": from(behaviour, "Synthetic"),
  rlhf: from(behaviour, "Rlhf"),
  "preference-optimization": from(behaviour, "Preference"),
  grpo: from(practice, "CheckedPractice"),
  evaluation: from(behaviour, "Evaluation"),
  "roc-curves": from(practice, "TwoCurves"),
  calibration: from(practice, "HonestChances"),
  "regression-errors": from(practice, "NumberErrors"),
  "llm-evaluation": from(practice, "JudgeTwo"),
  "explaining-predictions": from(applied, "Reasons"),
  fairness: from(applied, "Fairness"),
  "adversarial-examples": from(applied, "Attack"),
  "gpu-computation": from(engineering, "GpuTime"),
  "distributed-training": from(engineering, "Distributed"),
  "model-parallelism": from(practice, "SplitModel"),
  "federated-learning": from(practice, "ManyClinics"),
  lora: from(engineering, "Lora"),
  "model-compression": from(engineering, "Pruning"),
  "inference-optimization": from(engineering, "Inference"),
  "continuous-batching": from(practice, "RideTogether"),
  "speculative-decoding": from(practice, "DraftAhead"),
  "edge-ai": from(engineering, "EdgeAi"),
  deployment: from(engineering, "Deployment"),
  agents: from(behaviour, "Agents"),
  "tool-calling": from(practice, "CallTools"),
  mcp: from(practice, "OnePlug"),
  "agent-planning": from(practice, "Errands"),
  "agent-memory": from(practice, "Remember"),
  "multi-agent": from(practice, "Teamwork"),
  "agent-testing": from(practice, "TestAgent"),

  "mechanistic-interpretability": from(research, "InsideAModel"),
  "sparse-autoencoders": from(research, "SparseAutoencoder"),
  "continual-learning": from(research, "ContinualLearning"),
  "planning-search": from(research, "Planning"),
  "world-models": from(research, "WorldModel"),
  "ai-chips": from(research, "ChipLab"),
  benchmarking: from(research, "Benchmarks"),
  "activation-patching": from(frontier, "PatchLab"),
  "linear-probes": from(frontier, "ProbeLab"),
  "model-merging": from(frontier, "MergeLab"),
  minimax: from(frontier, "MinimaxLab"),
  "self-consistency": from(frontier, "VoteLab"),
  "imitation-learning": from(frontier, "ImitationLab"),
  "roofline-model": from(frontier, "RooflineLab"),
  bootstrap: from(frontier, "BootstrapLab"),
  "multiple-comparisons": from(frontier, "ComparisonsLab"),

  "lab-network-builder": from(builder, "NetworkBuilder"),
  "lab-transformer": from(gpt, "TransformerLab"),
  "lab-language-model": from(gpt, "LanguageLab"),
  "lab-mixture-of-experts": from(gpt, "ExpertsLab"),
  "lab-jepa": from(worlds, "JepaLab"),
  "lab-agent": from(worlds, "AgentLab"),
  "lab-clinic": from(() => import("./clinic"), "Clinic"),
  "lab-playground": from(play, "Playground"),
  workbench: from(() => import("./workbench"), "Workbench"),

  "data-quality": from(opsModels, "DataChecks"),
  "label-agreement": from(shift, "TwoLabellers"),
  "data-pipelines": from(opsModels, "Pipeline"),
  "column-storage": from(shift, "RowsOrColumns"),
  "streaming-data": from(applied, "LateEvents"),
  "event-logs": from(shift, "EventLog"),
  "feature-consistency": from(opsModels, "FeatureTime"),
  reproducibility: from(opsModels, "Repeat"),
  "ci-cd": from(shift, "AssemblyLine"),
  "release-gates": from(opsModels, "ReleaseGate"),
  "canary-releases": from(opsModels, "Canary"),
  "ab-testing": from(shift, "TwoVersions"),
  "error-budgets": from(shift, "ErrorBudget"),
  drift: from(opsModels, "DriftWatch"),
  "feedback-loops": from(shift, "OwnEcho"),
  "prompt-testing": from(opsLive, "PromptTests"),
  "llm-tracing": from(shift, "OneQuestion"),
  "llm-costs": from(opsLive, "LlmBill"),
  guardrails: from(opsLive, "Guardrails"),
  "prompt-injection": from(shift, "HiddenOrders"),
  "anomaly-detection": from(opsLive, "Anomalies"),
  "capacity-planning": from(shift, "WhenFull"),
  "logs-and-traces": from(shift, "ThreeTraces"),
  "root-cause": from(opsLive, "RootCause"),
  "lab-operations-room": from(opsLive, "OpsRoom"),

  "privacy-and-differential-privacy": from(safety, "PrivacyBudget"),
  "red-teaming": from(safety, "RedTeam"),
  "provenance-and-watermarking": from(safety, "Provenance"),
  "content-moderation": from(safety, "Moderation"),
  "governance-and-regulation": from(safety, "Governance"),
  "incidents-and-oversight": from(safety, "Incidents"),
};
