import "server-only";
/**
 * Server-only entry: capstone assessment lives in capstone-assess-core,
 * the pure engine in lib/capstone-assess.ts. The engine's minimal
 * interface (AssessBrief / AssessSubmission) and its adapter from the
 * authored CapstoneBrief types are documented in
 * docs/capstone-assessment-validity.md.
 */
export * from "./capstone-assess-core";
export type { AssessBrief, AssessSubmission, AssessCriterion, AssessSection } from "../lib/capstone-assess";
