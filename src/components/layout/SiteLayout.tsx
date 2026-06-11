import { Outlet } from "react-router-dom";
import { Navbar } from "./Navbar";

export function SiteLayout() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <main className="pt-16">
        <Outlet />
      </main>
    </div>
  );
}
