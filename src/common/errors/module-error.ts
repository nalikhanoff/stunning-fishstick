export abstract class ModuleError extends Error {
  abstract readonly code: string;
}
