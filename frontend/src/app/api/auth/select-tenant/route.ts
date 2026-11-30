import { handleSelectTenant } from "@/lib/server/auth";

export async function POST(request: Request) {
  return handleSelectTenant(request);
}