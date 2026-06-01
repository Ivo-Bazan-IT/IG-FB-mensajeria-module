/**
 * Puerto de reloj. Se inyecta para que los casos de uso no dependan de `Date.now()`
 * directamente, lo que los hace deterministas en tests.
 */
export interface Clock {
  /** Epoch actual en milisegundos. */
  now(): number;
}
