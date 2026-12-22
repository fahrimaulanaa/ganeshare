import { activeStudent } from "./access";
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getConfig } from "./config";

export async function updateSession(request: NextRequest) {
  const redirect = () => NextResponse.redirect(new URL("/login", request.url));
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    return redirect();
  }

  const { url, key } = getConfig();
  let response = NextResponse.next({ request });
  const supabase = createServerClient(url, key, {
    cookieOptions: { httpOnly: true, sameSite: "lax", secure: url.startsWith("https://") },
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(values, headers) {
        for (const { name, value } of values) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of values) {
          response.cookies.set(name, value, options);
        }
        for (const [name, value] of Object.entries(headers ?? {})) {
          response.headers.set(name, value);
        }
      },
    },
  });

  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !(await activeStudent(supabase, user))) {
    const denied = redirect();
    for (const cookie of response.cookies.getAll()) denied.cookies.set(cookie);
    return denied;
  }
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}
