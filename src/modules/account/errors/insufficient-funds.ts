import { ModuleError } from '../../../common/errors/module-error.js';

export class InsufficientFundsError extends ModuleError {
  readonly code = 'INSUFFICIENT_FUNDS';

  constructor() {
    super('Insufficient funds');
  }
}
