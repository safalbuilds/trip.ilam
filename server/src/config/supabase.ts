import { createClient } from "@supabase/supabase-js";
import { configDotenv } from "dotenv";
configDotenv()

console.log(process.env.PORT)
console.log("DEBUG cwd:", process.cwd());
console.log("DEBUG SUPABASE_URL:", process.env.SUPABASE_URL);
console.log(
  "DEBUG SERVICE KEY:",
  process.env.SUPABASE_SERVICE_ROLE_KEY ? "EXISTS" : "MISSING",
);

export const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
);

export const SUPABASE_BUCKET = process.env.SUPABASE_BUCKET!;
