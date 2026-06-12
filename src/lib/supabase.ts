import { createClient } from "@supabase/supabase-js";

export type Booking = {
  id: string;
  ref: string;
  name: string;
  phone: string;
  date: string;
  time: string;
  lines: Array<{ name: string; qty: number; lineTotal: number }>;
  grand_total: number;
  notes: string | null;
  admin_notes: string | null;
  status: "pending" | "confirmed" | "done" | "cancelled";
  created_at: string;
};

const url = import.meta.env.VITE_SUPABASE_URL as string;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string;
export const supabase = createClient(url, key);
