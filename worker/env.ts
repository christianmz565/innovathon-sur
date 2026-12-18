import type { CampanaRoom } from "./campana-room";

export interface Env {
  readonly CAMPANA_ROOM: DurableObjectNamespace<CampanaRoom>;
  readonly AI: Ai;
  readonly PRESENTER_PIN: string;
}
