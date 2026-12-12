import type { Appearance, DeviceState, Manifest } from "@/lib/types";

/** Props every device-specific UI receives. `run` sends a manifest command to this instance. */
export interface DeviceUIProps {
  state: DeviceState;
  manifest: Manifest;
  disabled: boolean;
  run: (command: string, params: Record<string, unknown>) => Promise<void>;
  /** The device's look (home screens, apps), when it has one. */
  appearance?: Appearance | null;
  instanceId?: string;
}

export interface DeviceMiniProps {
  state: DeviceState;
}

export interface DeviceUI {
  /** Full, interactive device face for the device workspace. */
  Full: React.ComponentType<DeviceUIProps>;
  /** Small read-only preview for device cards. */
  Mini: React.ComponentType<DeviceMiniProps>;
}
