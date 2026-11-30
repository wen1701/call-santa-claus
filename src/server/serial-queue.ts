/** Serialize one family's mutations without Cloudflare's 30-second input-gate lock.
 * Calls include external provider I/O, so blockConcurrencyWhile is not appropriate.
 * The chain always settles: a failed request must not block stop/alarm/retry forever.
 */
export class SerialQueue {
  private tail: Promise<unknown> = Promise.resolve();
  run<T>(operation: () => Promise<T>): Promise<T> {
    const result = this.tail.then(operation);
    this.tail = result.then(() => undefined, () => undefined);
    return result;
  }
}
