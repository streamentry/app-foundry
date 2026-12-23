/** Waits between attempts. A model host can be down for a minute without the build being wrong. */
const PAUSES_MS = [10_000, 30_000, 60_000, 120_000];
const TIMEOUT_MS = 600_000;
const isTemporary = (status) => status === 429 || status >= 500;
const pauseFor = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Ask for a model, again after a pause when the host is down or busy. Any other refusal fails at
 * once. The caller still checks the size and the digest.
 */
export async function fetchModel(url, { fetch = globalThis.fetch, pause = pauseFor, log = console.log } = {}) {
  for (let attempt = 0; ; attempt++) {
    let failure;
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
      if (response.ok && response.body) return response;
      failure = new Error('Model download failed: ' + response.status);
      if (!isTemporary(response.status)) attempt = PAUSES_MS.length;
    } catch (error) {
      failure = new Error('Model download failed: ' + (error instanceof Error ? error.message : error), { cause: error });
    }
    if (attempt >= PAUSES_MS.length) throw failure;
    log(`${failure.message}. Trying again in ${PAUSES_MS[attempt] / 1000} s.`);
    await pause(PAUSES_MS[attempt]);
  }
}
