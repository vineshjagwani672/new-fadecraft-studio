import { motion, useInView } from 'framer-motion';
import { useRef } from "react";
import { ArrowRight, Calendar } from "lucide-react";
import { NavLink } from "react-router-dom";
import { Button } from "@/components/ui/button";

export function BookingCtaSection() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-60px" });

  return (
    <section ref={ref} className="py-24">
      <div className="mx-auto max-w-6xl px-4 md:px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.55 }}
          className="relative overflow-hidden rounded-3xl border border-primary/20 bg-gradient-to-br from-primary/10 via-primary/5 to-transparent p-10 text-center md:p-16"
        >
          {/* Decorative glow */}
          <div className="pointer-events-none absolute -top-20 left-1/2 h-64 w-64 -translate-x-1/2 rounded-full bg-primary/20 blur-[80px]" />

          <Calendar className="relative mx-auto mb-5 h-12 w-12 text-primary" />
          <h2 className="relative font-display text-4xl font-bold tracking-tight text-foreground md:text-5xl">
            Ready for your best look?
          </h2>
          <p className="relative mx-auto mt-4 max-w-md text-muted">
            Book online in under a minute. Pick your services, choose a slot,
            and we'll take it from there.
          </p>
          <div className="relative mt-8 flex flex-wrap justify-center gap-3">
            <Button asChild size="lg" className="gap-2">
              <NavLink to="/booking">
                Book your appointment <ArrowRight className="h-4 w-4" />
              </NavLink>
            </Button>
            <Button asChild size="lg" variant="outline">
              <a href="#services">Browse services</a>
            </Button>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
