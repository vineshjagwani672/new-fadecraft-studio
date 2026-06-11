import { motion, useInView } from 'framer-motion';
import { useRef } from "react";
import { Clock, ArrowRight } from "lucide-react";
import { NavLink } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SERVICES } from "@/data/services";

const CATEGORY_LABEL: Record<string, string> = {
  cut: "Haircut",
  beard: "Beard",
  care: "Care",
  package: "Package",
  kids: "Kids",
};

export function ServicesSection() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-60px" });

  return (
    <section id="services" ref={ref} className="py-24">
      <div className="mx-auto max-w-6xl px-4 md:px-6">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.5 }}
          className="mx-auto max-w-xl text-center"
        >
          <Badge>Services</Badge>
          <h2 className="mt-4 font-display text-4xl font-bold tracking-tight">
            Everything you need, one place
          </h2>
          <p className="mt-4 text-muted">
            From a crisp skin fade to a full grooming reset — pick what suits
            you and we'll handle the rest.
          </p>
        </motion.div>

        <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {SERVICES.filter((s) => s.category !== "package").map((s, i) => (
            <motion.div
              key={s.id}
              initial={{ opacity: 0, y: 20 }}
              animate={inView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.45, delay: 0.05 + i * 0.06 }}
              className="group relative rounded-2xl border border-white/10 bg-card p-6 transition-all duration-300 hover:border-primary/30 hover:bg-primary/[0.03]"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-display font-semibold text-foreground">
                    {s.name}
                  </p>
                  <p className="mt-1 text-xs text-muted">
                    {CATEGORY_LABEL[s.category]}
                  </p>
                </div>
                <span className="shrink-0 rounded-lg bg-primary/10 px-2 py-1 text-xs font-semibold text-primary">
                  Rs. {s.price.toLocaleString("en-PK")}
                </span>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-muted">
                {s.description}
              </p>
              <div className="mt-4 flex items-center gap-1 text-xs text-muted">
                <Clock className="h-3.5 w-3.5" />
                {s.durationMin} min
              </div>
            </motion.div>
          ))}
        </div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={inView ? { opacity: 1 } : {}}
          transition={{ duration: 0.5, delay: 0.4 }}
          className="mt-10 text-center"
        >
          <Button asChild size="lg" className="gap-2">
            <NavLink to="/booking">
              Book a service <ArrowRight className="h-4 w-4" />
            </NavLink>
          </Button>
        </motion.div>
      </div>
    </section>
  );
}
