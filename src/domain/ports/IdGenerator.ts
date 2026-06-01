/**
 * Puerto para generar identificadores internos del módulo.
 *
 * Se inyecta (en vez de llamar a crypto directamente en los casos de uso) para
 * mantener la capa de aplicación pura y los tests deterministas.
 */
export interface IdGenerator {
  generate(): string;
}
