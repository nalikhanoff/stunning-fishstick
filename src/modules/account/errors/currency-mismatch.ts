import { ModuleError } from '../../../common/errors/module-error.js';

export class CurrencyMismatchError extends ModuleError {
  readonly code = 'CURRENCY_MISMATCH';

  constructor() {
    super('Currency mismatch');
  }
}
