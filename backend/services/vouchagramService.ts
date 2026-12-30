import crypto from "crypto";

export const defaults = {
  integrationName: "GYFTR by Vouchagram",
  enabled: false,
  environment: "sandbox",
  baseUrl: "",
  requestTimeoutMs: 120000,
};

const masterKey = () => {
  const raw = process.env.VOUCHAGRAM_ENCRYPTION_KEY;
  if (!raw) throw new Error("Encryption unavailable");
  const value = /^[0-9a-f]{64}$/i.test(raw) ? Buffer.from(raw, "hex") : Buffer.from(raw, "base64");
  if (value.length !== 32) throw new Error("Encryption unavailable");
  return value;
};

export const encryptSecret = (value: string) => {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", masterKey(), iv);
  const data = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  return `${iv.toString("base64")}.${cipher.getAuthTag().toString("base64")}.${data.toString("base64")}`;
};

export const decryptSecret = (value: string) => {
  const [iv, tag, data] = value.split(".");
  if (!iv || !tag || !data) throw new Error("Invalid saved secret");
  const decipher = crypto.createDecipheriv("aes-256-gcm", masterKey(), Buffer.from(iv, "base64"));
  decipher.setAuthTag(Buffer.from(tag, "base64"));
  return Buffer.concat([decipher.update(Buffer.from(data, "base64")), decipher.final()]).toString("utf8");
};

export const message = (value: unknown) => (typeof value === "string" ? value : "Request failed")
  .replace(/(password|key|iv|token|authorization)\s*[:=]\s*[^\s,}]+/gi, "$1: [redacted]").slice(0, 300);

export const validBase = (value: string) => {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password && ["/", "/API/v1", "/API/v1/"].includes(url.pathname) && !url.hostname.endsWith(".local") && url.hostname !== "localhost";
  } catch { return false; }
};

export const publicConfig = (config: any) => ({
  ...config,
  passwordEncrypted: undefined,
  providerKeyEncrypted: undefined,
  providerIvEncrypted: undefined,
  passwordConfigured: Boolean(config.passwordEncrypted),
  providerKeyConfigured: Boolean(config.providerKeyEncrypted),
  providerIvConfigured: Boolean(config.providerIvEncrypted),
});

const parseJson = (value: string) => { try { return JSON.parse(value); } catch { return value; } };
const requiredSecret = (config: any, name: "passwordEncrypted" | "providerKeyEncrypted" | "providerIvEncrypted") => {
  if (!config[name]) throw new Error("GYFTR by Vouchagram credentials are incomplete");
  return decryptSecret(config[name]);
};

export const encryptPayload = (payload: unknown, config: any) => {
  const key = Buffer.from(requiredSecret(config, "providerKeyEncrypted"), "utf8");
  const iv = Buffer.from(requiredSecret(config, "providerIvEncrypted"), "utf8");
  if (key.length !== 32 || iv.length !== 16) throw new Error("The saved GYFTR encryption key or IV has an invalid length");
  const cipher = crypto.createCipheriv("aes-256-cbc", key, iv);
  return Buffer.concat([cipher.update(JSON.stringify(payload), "utf8"), cipher.final()]).toString("base64");
};

export const decryptPayload = (value: unknown, config: any) => {
  if (typeof value !== "string" || !value) throw new Error("GYFTR did not return an encrypted response");
  const key = Buffer.from(requiredSecret(config, "providerKeyEncrypted"), "utf8");
  const iv = Buffer.from(requiredSecret(config, "providerIvEncrypted"), "utf8");
  if (key.length !== 32 || iv.length !== 16) throw new Error("The saved GYFTR encryption key or IV has an invalid length");
  const decipher = crypto.createDecipheriv("aes-256-cbc", key, iv);
  const data = Buffer.concat([decipher.update(value, "base64"), decipher.final()]).toString("utf8");
  return parseJson(data);
};

const tokenCache = new Map<string, { value: string; expiresAt: number; fingerprint: string }>();
export const getToken = async (config: any) => {
  if (!config.enabled || !config.username || !config.passwordEncrypted) throw new Error("Enable GYFTR and save its credentials before making API requests");
  const fingerprint = crypto.createHash("sha256").update(JSON.stringify([config.baseUrl, config.username, config.passwordEncrypted, config.providerKeyEncrypted, config.providerIvEncrypted])).digest("hex");
  const cached = tokenCache.get(config.id);
  if (cached && cached.fingerprint === fingerprint && cached.expiresAt > Date.now()) return cached.value;
  const response = await fetch(new URL("/API/v1/gettoken", `${config.baseUrl}/`), {
    method: "GET",
    headers: { Accept: "application/json", "Content-Type": "application/json", username: config.username, password: requiredSecret(config, "passwordEncrypted") },
    signal: AbortSignal.timeout(config.requestTimeoutMs),
  });
  const body = await response.json().catch(() => null);
  if (!response.ok || body?.status !== "success" || !body?.data) throw new Error(message(body?.desc || body?.message || "GYFTR authentication failed"));
  const decrypted = decryptPayload(body.data, config);
  const token = typeof decrypted === "string" ? decrypted.replace(/^"|"$/g, "") : decrypted?.token || decrypted?.data?.token;
  if (!token) throw new Error("GYFTR authentication did not return a token");
  tokenCache.set(config.id, { value: token, fingerprint, expiresAt: Date.now() + 29 * 60 * 1000 });
  return token;
};

export const apiRequest = async (config: any, path: string, body: unknown, encryptedResponse = true) => {
  const token = await getToken(config);
  const response = await fetch(new URL(path, `${config.baseUrl}/`), {
    method: "POST",
    headers: { Accept: "application/json", "Content-Type": "application/json", token },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(config.requestTimeoutMs),
  });
  const packet = await response.json().catch(() => null);
  if (!response.ok || packet?.status !== "success") throw new Error(message(packet?.desc || packet?.message || "GYFTR request failed"));
  return { response, packet, data: encryptedResponse ? decryptPayload(packet?.data, config) : packet?.data };
};

const retryable = (error: unknown) => error instanceof Error && (error.name === "TimeoutError" || error.message === "fetch failed");
const wait = (milliseconds: number) => new Promise(resolve => setTimeout(resolve, milliseconds));

// Vouchagram requires repeat Pull Voucher calls to use the exact same external order ID and payload.
// Only ambiguous transport failures are retried, so provider business errors are returned immediately.
export const pullVoucherWithRetry = async (config: any, payload: Record<string, unknown>, onAttempt?: (attempt: number) => Promise<void>) => {
  const request = { payload: encryptPayload(payload, config) };
  let lastError: unknown;
  // Initial request plus at least three retries. A pending order may be safely
  // submitted again later with this identical payload; GN does not impose a
  // lifetime cap on those reconciled retries.
  for (let attempt = 1; attempt <= 4; attempt += 1) {
    try { return { ...(await apiRequest(config, "/API/v1/pullvoucher", request)), attempts: attempt }; }
    catch (error) {
      lastError = error;
      await onAttempt?.(attempt);
      if (!retryable(error) || attempt === 4) break;
      await wait(attempt * 500);
    }
  }
  throw lastError;
};

export const connectionMessage = (error: unknown) => {
  if (!(error instanceof Error)) return "Unable to reach GYFTR by Vouchagram";
  if (error.name === "TimeoutError") return "The GYFTR request timed out. The order has not been retried automatically.";
  return error.message === "fetch failed" ? "Could not connect to GYFTR. Check the API URL and outbound HTTPS access." : message(error.message);
};
