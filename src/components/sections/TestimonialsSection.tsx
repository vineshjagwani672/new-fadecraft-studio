import { motion, useInView } from 'framer-motion';
import { useRef } from "react";
import { Star } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { REVIEWS } from "@/data/reviews";

export function TestimonialsSection() {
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
          <Badge>Testimonials</Badge>
          <h2 className="mt-4 font-display text-4xl font-bold tracking-tight">
            What clients say
          </h2>
          <p className="mt-4 text-muted">
            Don't take our word for it — here's what regulars from DHA, Clifton,
            and Defence say.
          </p>
        </motion.div>

        <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {REVIEWS.map((r, i) => (
            <motion.div
              key={r.id}
              initial={{ opacity: 0, y: 20 }}
              animate={inView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.45, delay: 0.06 + i * 0.08 }}
              className="flex flex-col rounded-2xl border border-white/10 bg-background p-6"
            >
              <div className="flex gap-0.5">
                {[...Array(r.rating)].map((_, j) => (
                  <Star
                    key={j}
                    className="h-4 w-4 fill-primary text-primary"
                  />
                ))}
              </div>
              <p className="mt-4 flex-1 text-sm leading-relaxed text-muted">
                "{r.quote}"
              </p>
              <div className="mt-6 border-t border-white/10 pt-4">
                <p className="text-sm font-semibold text-foreground">{r.name}</p>
                <p className="text-xs text-muted">{r.role}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
