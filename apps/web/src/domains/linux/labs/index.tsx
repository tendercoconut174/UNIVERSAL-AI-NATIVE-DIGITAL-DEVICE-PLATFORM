"use client";

import type { ComponentType } from "react";
import { from } from "@/labs/kit/from";

const benches = () => import("./benches");

/** On the front page of the domain. */
export const Hero = from(benches, "FirstPipe");

/** Lesson slug → its bench. */
export const LABS: Record<string, ComponentType> = {
  pipelines: from(benches, "Pipelines"),
  files: from(benches, "Files"),
  permissions: from(benches, "Permissions"),
  processes: from(benches, "Processes"),
  services: from(benches, "Services"),
};
