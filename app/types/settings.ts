/** Configuración del negocio (entidad ViveroConfig del backend). */
export interface ViveroConfig {
  id: number;
  businessName: string;
  ruc: string | null;
  phone: string | null;
  address: string | null;
  email: string | null;
}
