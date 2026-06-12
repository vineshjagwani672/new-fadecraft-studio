import { motion, useInView } from 'framer-motion';
import { useRef } from "react";
import { MapPin, Phone, Clock, Mail } from "lucide-react";
import { Badge } from "@/components/ui/badge";

const INFO = [
  {
    Icon: MapPin,
    label: "Address",
    value: "Plot No. 25-C, Bukhari Commercial Area, DHA Phase 2, Karachi , Karachi, Pakistan",
  },
  {
    Icon: Phone,
    label: "Phone / WhatsApp",
    value: "+92 315 3516 936",
  },
  {
    Icon: Mail,
    label: "Email",
    value: "vinesh@fadecraftstudio.com",
  },
  {
    Icon: Clock,
    label: "Hours",
    value: "Mon – Sat · 10:00 AM – 8:00 PM",
  },
];

export function ContactSection() {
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
          <Badge>Contact</Badge>
          <h2 className="mt-4 font-display text-4xl font-bold tracking-tight">
            Get in touch
          </h2>
          <p className="mt-4 text-muted">
            Questions? Walk-in inquiries? Reach us on WhatsApp or just show up.
          </p>
        </motion.div>

        <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {INFO.map(({ Icon, label, value }, i) => (
            <motion.div
              key={label}
              initial={{ opacity: 0, y: 20 }}
              animate={inView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.45, delay: 0.06 + i * 0.08 }}
              className="rounded-2xl border border-white/10 bg-background p-6"
            >
              <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-primary/15">
                <Icon className="h-5 w-5 text-primary" />
              </div>
              <p className="text-xs font-semibold uppercase tracking-widest text-muted">
                {label}
              </p>
              <p className="mt-1 text-sm font-medium text-foreground">{value}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
