/**
 * Puerto de logging. La app que integra el módulo puede inyectar su propio logger;
 * por defecto se usa ConsoleLogger.
 */
export interface Logger {
  debug(message: string, meta?: Record<string, unknown>): void;
  info(message: string, meta?: Record<string, unknown>): void;
  warn(message: string, meta?: Record<string, unknown>): void;
  error(message: string, meta?: Record<string, unknown>): void;
}
