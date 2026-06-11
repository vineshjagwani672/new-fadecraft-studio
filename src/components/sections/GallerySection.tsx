import { motion, useInView } from 'framer-motion';
import { useRef } from "react";
import { Badge } from "@/components/ui/badge";
import { GALLERY_IMAGES } from "@/data/gallery";

export function GallerySection() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-60px" });

  return (
    <section id="gallery" ref={ref} className="bg-card py-24">
      <div className="mx-auto max-w-6xl px-4 md:px-6">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.5 }}
          className="mx-auto max-w-xl text-center"
        >
          <Badge>Gallery</Badge>
          <h2 className="mt-4 font-display text-4xl font-bold tracking-tight">
            Inside the studio
          </h2>
          <p className="mt-4 text-muted">
            A glimpse at the craft, the space, and the finishes we're proud of.
          </p>
        </motion.div>

        <div className="mt-14 columns-2 gap-4 sm:columns-3 lg:columns-4">
          {GALLERY_IMAGES.map((img, i) => (
            <motion.div
              key={img.id}
              initial={{ opacity: 0, scale: 0.97 }}
              animate={inView ? { opacity: 1, scale: 1 } : {}}
              transition={{ duration: 0.45, delay: 0.04 + i * 0.05 }}
              className="group mb-4 overflow-hidden rounded-2xl border border-white/10"
            >
              <img
                src={img.src}
                alt={img.alt}
                className="w-full object-cover transition-transform duration-500 group-hover:scale-105"
                loading="lazy"
              />
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
