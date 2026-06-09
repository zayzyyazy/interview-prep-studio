import { invoke } from "@tauri-apps/api/core";

export async function desktopLoadStore(): Promise<string | null> {
  return invoke<string | null>("load_persisted_store");
}

export async function desktopSaveStore(payload: string): Promise<void> {
  await invoke("save_persisted_store", { payload });
}

export async function desktopClearStore(): Promise<void> {
  await invoke("clear_persisted_store");
}
