import { type NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    },
  );

  const { data: { user } } = await supabase.auth.getUser();
  const isPrivate = request.nextUrl.pathname.startsWith("/perfil")
    || request.nextUrl.pathname.startsWith("/mis-servicios")
    || request.nextUrl.pathname.startsWith("/mensajes")
    || request.nextUrl.pathname.startsWith("/admin");

  if (isPrivate && !user) {
    const url = request.nextUrl.clone();
    url.pathname = "/auth/login";
    url.searchParams.set("redirect", request.nextUrl.pathname);
    return NextResponse.redirect(url);
  }

  if (request.nextUrl.pathname.startsWith("/admin") && user) {
    const { data: profile } = await supabase.from("profiles").select("role, is_suspended").eq("id", user.id).single();
    const isSuperAdminRoute = request.nextUrl.pathname.startsWith("/admin/super");
    const hasRequiredRole = isSuperAdminRoute
      ? profile?.role === "super"
      : profile?.role === "moderador" || profile?.role === "super";

    if (!hasRequiredRole || profile?.is_suspended !== false) {
      const url = request.nextUrl.clone();
      url.pathname = "/explorar";
      url.search = "";
      return NextResponse.redirect(url);
    }
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
