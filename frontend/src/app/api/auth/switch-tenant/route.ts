import { handleSwitchTenant } from "@/lib/server/auth";

export async function POST(request: Request) {
  return handleSwitchTenant(request);
}