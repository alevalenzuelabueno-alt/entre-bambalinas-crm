import { createClient } from "@supabase/supabase-js";

// The "publishable" key is meant to be public: security comes from RLS in Supabase
// (the web app can only READ and save segments). The data is 100% invented.
const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "https://zxdflvzjqzxuejonpzlx.supabase.co";
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "sb_publishable_oj1ALv4aofxcfBiDwnIR_g_5XwuY6p3";

export const supabase = createClient(url, key, { auth: { persistSession: false } });
