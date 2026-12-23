/** Answers that usually go away on their own: timeouts, rate limits and gateway errors. */
const TRANSIENT_STATUS = new Set([408, 429, 500, 502, 503, 504]);
const WAITS_MS = [5_000, 15_000, 30_000, 60_000];

export class HttpError extends Error {
  constructor(status) {
    super('Model download failed: ' + status);
    this.status = status;
  }
}

/** fetch() reports a dropped or refused connection as a TypeError, and a timeout by name. */
export function isTransient(error) {
  if (error instanceof HttpError) return TRANSIENT_STATUS.has(error.status);
  return error instanceof TypeError || error?.name === 'TimeoutError';
}

/** Run a download again after a temporary failure. Any other error, or the last one, is thrown. */
export async function withRetry(
  download,
  { waits = WAITS_MS, sleep = (ms) => new Promise((done) => setTimeout(done, ms)) } = {},
) {
  for (let attempt = 0; ; attempt++) {
    try {
      return await download();
    } catch (error) {
      if (attempt >= waits.length || !isTransient(error)) throw error;
      console.warn(`${error.message}. Trying again in ${waits[attempt] / 1000} s.`);
      await sleep(waits[attempt]);
    }
  }
}
