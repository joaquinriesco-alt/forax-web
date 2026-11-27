// Tipos compartidos entre servidor y navegador (sin datos adentro).
export type Foto = { id: string; w: number; h: number; anchos: number[] };

export type Logo = {
  slug: string;
  nombre: string;
  cliente: string | null;
  w: number;
  h: number;
  archivo: string;
  visible: boolean;
};
