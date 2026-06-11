import { motion, useInView } from 'framer-motion';
import { useRef } from "react";
import { Badge } from "@/components/ui/badge";
import { HAIR_STYLES } from "@/data/hair-styles";

export function StylesSection() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-60px" });

  return (
    <section id="styles" ref={ref} className="py-24">
      <div className="mx-auto max-w-6xl px-4 md:px-6">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.5 }}
          className="mx-auto max-w-xl text-center"
        >
          <Badge>Signature styles</Badge>
          <h2 className="mt-4 font-display text-4xl font-bold tracking-tight">
            Find your look
          </h2>
          <p className="mt-4 text-muted">
            Six signature styles our barbers have perfected — pick your vibe, we'll
            nail the execution.
          </p>
        </motion.div>

        <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {HAIR_STYLES.map(({ id, name, blurb, Icon }, i) => (
            <motion.div
              key={id}
              initial={{ opacity: 0, y: 20 }}
              animate={inView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.45, delay: 0.05 + i * 0.07 }}
              className="group flex gap-4 rounded-2xl border border-white/10 bg-card p-5 transition-all hover:border-primary/30 hover:bg-primary/[0.03]"
            >
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 transition-colors group-hover:bg-primary/20">
                <Icon className="h-5 w-5 text-primary" />
              </div>
              <div>
                <h3 className="font-display font-semibold text-foreground">
                  {name}
                </h3>
                <p className="mt-1 text-sm text-muted">{blurb}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
