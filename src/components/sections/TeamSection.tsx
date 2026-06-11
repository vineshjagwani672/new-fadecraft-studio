import { motion, useInView } from 'framer-motion';
import { useRef } from "react";
import { Badge } from "@/components/ui/badge";
import { TEAM } from "@/data/team";

export function TeamSection() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-60px" });

  return (
    <section id="team" ref={ref} className="py-24">
      <div className="mx-auto max-w-6xl px-4 md:px-6">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.5 }}
          className="mx-auto max-w-xl text-center"
        >
          <Badge>The team</Badge>
          <h2 className="mt-4 font-display text-4xl font-bold tracking-tight">
            Masters of the craft
          </h2>
          <p className="mt-4 text-muted">
            Every barber at FadeCraft specialises deeply — not a generalist in sight.
          </p>
        </motion.div>

        <div className="mt-14 grid gap-8 sm:grid-cols-3">
          {TEAM.map((member, i) => (
            <motion.div
              key={member.id}
              initial={{ opacity: 0, y: 20 }}
              animate={inView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.45, delay: 0.06 + i * 0.1 }}
              className="group text-center"
            >
              <div className="relative mx-auto h-36 w-36 overflow-hidden rounded-2xl border border-white/10">
                <img
                  src={member.image}
                  alt={member.name}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  loading="lazy"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
              </div>
              <h3 className="mt-4 font-display text-lg font-semibold text-foreground">
                {member.name}
              </h3>
              <p className="text-xs font-semibold uppercase tracking-widest text-primary">
                {member.role}
              </p>
              <p className="mt-2 text-sm text-muted">{member.bio}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
