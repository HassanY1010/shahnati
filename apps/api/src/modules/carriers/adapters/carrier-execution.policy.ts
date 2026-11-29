import {
  CarrierAdapterException,
  type CarrierAdapter,
  type NormalizedCarrierError,
} from './carrier-adapter.interface';

export interface CarrierExecutionOptions {
  timeoutMs?: number;
  maxRetries?: number;
  idempotent?: boolean;
}

export async function executeWithCarrierPolicy<T>(
  adapter: CarrierAdapter,
  operation: () => Promise<T>,
  options: CarrierExecutionOptions = {},
): Promise<{ result: T; durationMs: number }> {
  const timeoutMs = options.timeoutMs ?? 5000;
  const maxRetries = options.idempotent ? (options.maxRetries ?? 2) : 0;
  const start = Date.now();

  let attempt = 0;
  while (true) {
    attempt++;
    try {
      const result = await withTimeout(operation(), timeoutMs);
      return { result, durationMs: Date.now() - start };
    } catch (err) {
      const normalized: NormalizedCarrierError =
        err instanceof CarrierAdapterException ? err.normalized : adapter.normalizeError(err);

      const canRetry = normalized.retryable && options.idempotent === true && attempt <= maxRetries;
      if (!canRetry) {
        throw new CarrierAdapterException(normalized);
      }
      await new Promise((resolve) => setTimeout(resolve, 100 * attempt));
    }
  }
}

function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(
        new CarrierAdapterException({
          category: 'TIMEOUT',
          code: 'CARRIER_TIMEOUT',
          message: `Carrier operation timed out after ${timeoutMs}ms`,
          retryable: true,
        }),
      );
    }, timeoutMs);

    promise
      .then((val) => {
        clearTimeout(timer);
        resolve(val);
      })
      .catch((err) => {
        clearTimeout(timer);
        reject(err);
      });
  });
}
