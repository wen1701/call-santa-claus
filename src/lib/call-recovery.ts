import { RequestError } from './api-client';
export function callCanRetry(error: unknown) {
  return !(error instanceof RequestError && [402, 429].includes(error.status));
}
