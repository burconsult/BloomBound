import type { SettingsData, TaskCompletionResult, RegionSnapshot } from '../world/types';

export interface GameEvents {
  taskCompleted: TaskCompletionResult;
  regionStateChanged: RegionSnapshot;
  settingsChanged: SettingsData;
}
