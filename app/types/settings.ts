/** Configuración del negocio (entidad ViveroConfig del backend). */
export interface ViveroConfig {
  id: number;
  businessName: string;
  ruc: string | null;
  phone: string | null;
  address: string | null;
  email: string | null;
}

/**
 * Payload de `PUT /settings` (solo admin). Los opcionales vacíos se OMITEN
 * (el back los pone a null); si se envía `ruc` debe tener 11 dígitos.
 */
export interface UpdateSettingsPayload {
  businessName: string;
  ruc?: string;
  phone?: string;
  address?: string;
  email?: string;
}
