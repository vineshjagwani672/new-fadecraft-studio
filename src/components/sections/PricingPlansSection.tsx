import { motion, useInView } from 'framer-motion';
import { useRef } from "react";
import { CheckCircle2, ArrowRight } from "lucide-react";
import { NavLink } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SERVICES } from "@/data/services";
import { PACKAGE_PRESETS } from "@/data/package-presets";

export function PricingPlansSection() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-60px" });

  const packageService = SERVICES.find((s) => s.category === "package");

  const plans = [
    {
      key: "essential",
      label: "Essential",
      highlight: false,
      price: (() => {
        const ids = PACKAGE_PRESETS["essential"]?.serviceIds ?? [];
        return ids.reduce((sum, id) => {
          const s = SERVICES.find((x) => x.id === id);
          return sum + (s?.price ?? 0);
        }, 0);
      })(),
      features: ["Signature Haircut", "Beard Sculpt", "~75 min session"],
    },
    {
      key: "classic",
      label: "Classic",
      highlight: false,
      price: (() => {
        const ids = PACKAGE_PRESETS["classic"]?.serviceIds ?? [];
        return ids.reduce((sum, id) => {
          const s = SERVICES.find((x) => x.id === id);
          return sum + (s?.price ?? 0);
        }, 0);
      })(),
      features: [
        "Signature Haircut",
        "Beard Sculpt",
        "Hair Wash & Scalp",
        "~95 min session",
      ],
    },
    {
      key: "executive",
      label: "Executive Reset",
      highlight: true,
      price: packageService?.price ?? 5200,
      features: [
        "Full grooming package",
        "Haircut + Beard + Wash",
        "Refresh Facial",
        "Hair Styling",
        "~120 min — complete reset",
      ],
    },
  ];

  return (
    <section id="pricing" ref={ref} className="bg-card py-24">
      <div className="mx-auto max-w-6xl px-4 md:px-6">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.5 }}
          className="mx-auto max-w-xl text-center"
        >
          <Badge>Pricing</Badge>
          <h2 className="mt-4 font-display text-4xl font-bold tracking-tight">
            Simple, transparent pricing
          </h2>
          <p className="mt-4 text-muted">
            No hidden fees. What you see is what you pay — plus a small 5% tax and
            Rs.&nbsp;100 studio fee.
          </p>
        </motion.div>

        <div className="mt-14 grid gap-6 md:grid-cols-3">
          {plans.map((plan, i) => (
            <motion.div
              key={plan.key}
              initial={{ opacity: 0, y: 20 }}
              animate={inView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.45, delay: 0.06 + i * 0.1 }}
              className={`relative flex flex-col rounded-2xl border p-7 ${
                plan.highlight
                  ? "border-primary/40 bg-primary/[0.07] shadow-[0_0_60px_-20px_rgba(201,169,98,0.3)]"
                  : "border-white/10 bg-background"
              }`}
            >
              {plan.highlight && (
                <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-primary px-3 py-0.5 text-xs font-bold text-primary-foreground">
                  Most popular
                </span>
              )}
              <p className="font-display text-lg font-semibold text-foreground">
                {plan.label}
              </p>
              <p className="mt-3 font-display text-4xl font-bold text-primary">
                Rs. {plan.price.toLocaleString("en-PK")}
              </p>
              <p className="mt-0.5 text-xs text-muted">excl. tax & studio fee</p>
              <ul className="mt-6 flex-1 space-y-3">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-start gap-2 text-sm">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    <span className="text-muted">{f}</span>
                  </li>
                ))}
              </ul>
              <Button
                asChild
                className="mt-8 w-full gap-1"
                variant={plan.highlight ? "default" : "outline"}
              >
                <NavLink
                  to={`/booking?package=${plan.key}`}
                  className="gap-2"
                >
                  Book this plan <ArrowRight className="h-4 w-4" />
                </NavLink>
              </Button>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
