import { createClient } from "@supabase/supabase-js";

// La clave "publishable" está pensada para ser pública: la seguridad la pone RLS en Supabase
// (la web solo puede LEER y guardar segmentos). Los datos son 100% inventados.
const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "https://zxdflvzjqzxuejonpzlx.supabase.co";
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "sb_publishable_oj1ALv4aofxcfBiDwnIR_g_5XwuY6p3";

export const supabase = createClient(url, key, { auth: { persistSession: false } });
