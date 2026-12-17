import type { CookieOptionsWithName } from "@supabase/ssr";

/** A sessão fica em cookie httpOnly: o JavaScript da página não consegue ler. */
export const opcoesCookie: CookieOptionsWithName = {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production" && !process.env.SITE_URL?.startsWith("http://localhost"),
  path: "/",
};
