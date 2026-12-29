/**
 * Projet Supabase. Ces deux valeurs sont publiques par nature : la protection
 * vient des règles d'accès de supabase/schema.sql. Ne jamais mettre ici la clé
 * secrète (service_role / sb_secret_...).
 */
export const SUPABASE_URL: string = import.meta.env.VITE_SUPABASE_URL || "https://zerbexxibljqjwvpvrut.supabase.co"
export const SUPABASE_KEY: string =
  import.meta.env.VITE_SUPABASE_KEY ||
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InplcmJleHhpYmxqcWp3dnB2cnV0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTg1NTA4MzQsImV4cCI6MjExNDEyNjgzNH0.-VPX93bmVmbchfgD2sjicGyT5z_z62FYGUJxjsaCRgw"
