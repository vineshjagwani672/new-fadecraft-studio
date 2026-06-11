import { motion, useInView } from 'framer-motion';
import { useRef } from "react";

const STATS = [
  { value: "2,400+", label: "Clients served" },
  { value: "98%", label: "Satisfaction rate" },
  { value: "6", label: "Expert barbers" },
  { value: "5 yrs", label: "In business" },
];

export function StatsSection() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-80px" });

  return (
    <section ref={ref} className="border-y border-white/10 bg-card">
      <div className="mx-auto max-w-6xl px-4 py-14 md:px-6">
        <div className="grid grid-cols-2 gap-8 md:grid-cols-4">
          {STATS.map((s, i) => (
            <motion.div
              key={s.label}
              initial={{ opacity: 0, y: 16 }}
              animate={inView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.45, delay: i * 0.08 }}
              className="text-center"
            >
              <p className="font-display text-4xl font-bold text-primary">
                {s.value}
              </p>
              <p className="mt-1 text-sm text-muted">{s.label}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
