/**
 * Projet Supabase. Ces deux valeurs sont publiques par nature : la protection
 * vient des règles d'accès de supabase/schema.sql. Ne jamais mettre ici la clé
 * secrète (service_role / sb_secret_...).
 */
export const SUPABASE_URL: string = import.meta.env.VITE_SUPABASE_URL ?? ""
export const SUPABASE_KEY: string = import.meta.env.VITE_SUPABASE_KEY ?? ""
