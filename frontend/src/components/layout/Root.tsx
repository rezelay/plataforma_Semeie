import { Outlet, ScrollRestoration } from "react-router";
import { AuthProvider } from "@/auth/AuthContext";

export function Root() {
  return (
    <AuthProvider>
      <ScrollRestoration />
      <Outlet />
    </AuthProvider>
  );
}
