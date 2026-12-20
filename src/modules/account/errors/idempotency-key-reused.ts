import { ModuleError } from '../../../common/errors/module-error.js';

export class IdempotencyKeyReusedError extends ModuleError {
  readonly code = 'IDEMPOTENCY_KEY_REUSED';

  constructor() {
    super('Idempotency key reused');
  }
}
