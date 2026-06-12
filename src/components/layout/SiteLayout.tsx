import { Outlet } from "react-router-dom";
import { Navbar } from "./Navbar";
import { ChatWidget } from "@/components/ChatWidget";
import { HairstyleSuggester } from "@/components/HairstyleSuggester";

export function SiteLayout() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <main className="pt-16">
        <Outlet />
      </main>
      <ChatWidget />
    </div>
  );
} 