import { Link } from "react-router-dom";
import { Scissors, MapPin, Phone, Clock } from "lucide-react";

export function SiteFooter() {
  return (
    <footer className="border-t border-white/10 bg-card">
      <div className="mx-auto max-w-6xl px-4 py-16 md:px-6">
        <div className="grid gap-10 md:grid-cols-3">
          {/* Brand */}
          <div>
            <Link
              to="/"
              className="flex items-center gap-2 font-display text-lg font-bold text-foreground"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/15 text-primary">
                <Scissors className="h-4 w-4" />
              </span>
              FadeCraft <span className="text-primary">Studio</span>
            </Link>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-muted">
              Precision cuts, modern grooming — DHA Phase 2, Karachi. Walk-ins
              welcome, appointments preferred.
            </p>
          </div>

          {/* Location */}
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-muted">
              Visit us
            </p>
            <ul className="mt-4 space-y-3 text-sm text-muted">
              <li className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                DHA Phase 2 , Karachi, Pakistan
              </li>
              <li className="flex items-start gap-2">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                +92 315 3516936
              </li>
              <li className="flex items-start gap-2">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                Mon–Sat · 10:00 AM – 8:00 PM
              </li>
            </ul>
          </div>

          {/* Quick links */}
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-muted">
              Quick links
            </p>
            <ul className="mt-4 space-y-2 text-sm">
              {[
                ["Services", "/#services"],
                ["Pricing", "/#pricing"],
                ["Gallery", "/#gallery"],
                ["Book now", "/booking"],
              ].map(([label, href]) => (
                <li key={href}>
                  <a
                    href={href}
                    className="text-muted transition-colors hover:text-primary"
                  >
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-8 text-xs text-muted md:flex-row">
          <p>© {new Date().getFullYear()} FadeCraft Studio. All rights reserved.</p>
          <p>Karachi's premium grooming destination.</p>
        </div>
      </div>
    </footer>
  );
}
