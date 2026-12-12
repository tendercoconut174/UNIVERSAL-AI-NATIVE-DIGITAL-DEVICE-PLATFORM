import type { Manifest } from "@/lib/types";
import { PhoneDevice, PhoneMini } from "./phone";
import { ThermostatDevice, ThermostatMini } from "./thermostat";
import type { DeviceUI } from "./types";

export type { DeviceUI, DeviceUIProps, DeviceMiniProps } from "./types";

/**
 * Registry of device-specific UIs, keyed by the manifest's behaviour engine.
 *
 * To give a new device type its own realistic UI: build `Full` and `Mini`
 * components in this folder and add one line here. Device types without an
 * entry fall back to the generic controls generated from their manifest.
 */
const REGISTRY: Record<string, DeviceUI> = {
  "builtin:thermostat": { Full: ThermostatDevice, Mini: ThermostatMini },
  "bridge:phone": { Full: PhoneDevice, Mini: PhoneMini },
};

export function getDeviceUI(manifestOrEngine: Manifest | string | undefined | null): DeviceUI | null {
  if (!manifestOrEngine) return null;
  const engine = typeof manifestOrEngine === "string" ? manifestOrEngine : manifestOrEngine.behaviour_model?.engine;
  return (engine && REGISTRY[engine]) || null;
}
