import { createClient } from "@supabase/supabase-js";
import { browserStore } from "./browserStore";

// Guest builds have no access to the project's online data.
export const guest = import.meta.env.MODE === "guest";
const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;
export const supabase = guest
  ? browserStore
  : url && key
    ? createClient(url, key)
    : null;
