import type { PersistedRoot } from "../types";
import {
  browserClearRoot,
  browserLoadRoot,
  browserSaveRoot,
  defaultPersistedRoot,
  isTauriRuntime,
  migrateLegacyLocalStorage,
  parsePersistedRootJson,
  serializePersistedRoot,
} from "./persistedStore";
import { desktopClearStore, desktopLoadStore, desktopSaveStore } from "./desktopStore";

export type PersistenceKind = "tauri_file" | "browser_local";

export interface FullPersistence {
  kind: PersistenceKind;
  load(): Promise<PersistedRoot>;
  save(root: PersistedRoot): Promise<void>;
  clear(): Promise<void>;
}

async function loadForTauri(): Promise<PersistedRoot> {
  const raw = await desktopLoadStore();
  if (raw) {
    const parsed = parsePersistedRootJson(raw);
    if (parsed) return parsed;
  }
  const migrated = migrateLegacyLocalStorage();
  if (migrated) {
    await desktopSaveStore(serializePersistedRoot(migrated));
    return migrated;
  }
  const fresh = defaultPersistedRoot();
  await desktopSaveStore(serializePersistedRoot(fresh));
  return fresh;
}

async function saveForTauri(root: PersistedRoot): Promise<void> {
  await desktopSaveStore(serializePersistedRoot(root));
}

async function clearForTauri(): Promise<void> {
  await desktopClearStore();
}

async function loadForBrowser(): Promise<PersistedRoot> {
  const existing = browserLoadRoot();
  if (existing) return existing;
  const migrated = migrateLegacyLocalStorage();
  if (migrated) {
    browserSaveRoot(migrated);
    return migrated;
  }
  const fresh = defaultPersistedRoot();
  browserSaveRoot(fresh);
  return fresh;
}

async function saveForBrowser(root: PersistedRoot): Promise<void> {
  browserSaveRoot(root);
}

async function clearForBrowser(): Promise<void> {
  browserClearRoot();
}

export function createPersistence(): FullPersistence {
  if (isTauriRuntime()) {
    return {
      kind: "tauri_file",
      load: loadForTauri,
      save: saveForTauri,
      clear: clearForTauri,
    };
  }
  return {
    kind: "browser_local",
    load: loadForBrowser,
    save: saveForBrowser,
    clear: clearForBrowser,
  };
}
