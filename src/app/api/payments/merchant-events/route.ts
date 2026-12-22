import { merchant } from "@/lib/merchant-api";

export const POST = (request: Request) => merchant(request, "event");
