import { merchant } from "@/lib/merchant-api";

export const GET = (request: Request) => merchant(request, "check");
export const DELETE = (request: Request) => merchant(request, "revoke");
