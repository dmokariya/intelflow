import { env } from "cloudflare:workers";
import { DEFAULT_APP_CONFIG, normalizeAppConfig, type AppConfig } from "./app-config-shared";

const CONFIG_KEY = "app:config";

function configKv() {
  return (env as unknown as { SHARE_IMAGES?: KVNamespace }).SHARE_IMAGES;
}

export async function readAppConfig(): Promise<AppConfig> {
  try {
    const raw = await configKv()?.get(CONFIG_KEY);
    if (!raw) return DEFAULT_APP_CONFIG;
    return normalizeAppConfig(JSON.parse(raw));
  } catch {
    return DEFAULT_APP_CONFIG;
  }
}

export async function writeAppConfig(input: unknown): Promise<AppConfig> {
  const kv = configKv();
  if (!kv) throw new Error("Config storage is not available.");
  const config = normalizeAppConfig(input);
  await kv.put(CONFIG_KEY, JSON.stringify(config));
  return config;
}

export { DEFAULT_APP_CONFIG, normalizeAppConfig };
export type { AppConfig };
