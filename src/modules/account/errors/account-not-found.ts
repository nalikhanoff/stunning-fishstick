import { ModuleError } from '../../../common/errors/module-error.js';

export class AccountNotFoundError extends ModuleError {
  readonly code = 'ACCOUNT_NOT_FOUND';
  constructor() {
    super('Account not found');
  }
}
