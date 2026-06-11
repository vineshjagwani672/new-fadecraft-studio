import { motion, useInView } from 'framer-motion';
import { useRef } from "react";
import { Shield, Clock, Sparkles, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";

const REASONS = [
  {
    Icon: Shield,
    title: "Premium products only",
    body: "We use salon-grade lines selected for scalp health, finish quality, and Pakistani climate.",
  },
  {
    Icon: Clock,
    title: "On-time, every time",
    body: "We respect your schedule. Appointments run tight — no 40-minute waits in a chair.",
  },
  {
    Icon: Sparkles,
    title: "Obsessed with detail",
    body: "Line architecture, symmetry, and finish are checked twice before you leave the chair.",
  },
  {
    Icon: Users,
    title: "Dedicated barbers",
    body: "Each barber specialises — you get a professional who's perfected their craft, not a generalist.",
  },
];

export function WhySection() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-60px" });

  return (
    <section ref={ref} className="bg-card py-24">
      <div className="mx-auto max-w-6xl px-4 md:px-6">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.5 }}
          className="mx-auto max-w-xl text-center"
        >
          <Badge>Why FadeCraft</Badge>
          <h2 className="mt-4 font-display text-4xl font-bold tracking-tight">
            A cut above the rest
          </h2>
          <p className="mt-4 text-muted">
            We built FadeCraft around one question: what would the perfect grooming
            experience feel like?
          </p>
        </motion.div>

        <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {REASONS.map(({ Icon, title, body }, i) => (
            <motion.div
              key={title}
              initial={{ opacity: 0, y: 20 }}
              animate={inView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.45, delay: 0.08 + i * 0.08 }}
              className="rounded-2xl border border-white/10 bg-background p-6"
            >
              <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-primary/15">
                <Icon className="h-5 w-5 text-primary" />
              </div>
              <h3 className="font-display font-semibold text-foreground">
                {title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{body}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
