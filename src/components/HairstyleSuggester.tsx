import { useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Camera, Sparkles, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { apiUrl } from "@/lib/api";

type Suggestion = {
  rank: number;
  service: string;
  style: string;
  reason: string;
  emoji: string;
};

type Result = {
  faceShape: string;
  suggestions: Suggestion[];
};

function resizeImage(file: File, maxW = 800): Promise<{ base64: string; mediaType: string }> {
  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const ratio = Math.min(1, maxW / img.width);
      const canvas = document.createElement("canvas");
      canvas.width  = img.width  * ratio;
      canvas.height = img.height * ratio;
      canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
      URL.revokeObjectURL(url);
      resolve({ base64: dataUrl.split(",")[1], mediaType: "image/jpeg" });
    };
    img.src = url;
  });
}

export function HairstyleSuggester() {
  const [open,      setOpen]      = useState(false);
  const [preview,   setPreview]   = useState<string | null>(null);
  const [imageData, setImageData] = useState<{ base64: string; mediaType: string } | null>(null);
  const [loading,   setLoading]   = useState(false);
  const [result,    setResult]    = useState<Result | null>(null);
  const [error,     setError]     = useState<string | null>(null);

  const fileRef   = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);

  function reset() {
    setPreview(null);
    setImageData(null);
    setResult(null);
    setError(null);
    setLoading(false);
  }

  function handleClose() { setOpen(false); reset(); }

  async function handleFile(file: File | null | undefined) {
    if (!file) return;
    const url = URL.createObjectURL(file);
    setPreview(url);
    setResult(null);
    setError(null);
    const data = await resizeImage(file);
    setImageData(data);
  }

  async function analyze() {
    if (!imageData) return;
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const r = await fetch(apiUrl("/api/suggest-hairstyle"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: imageData.base64, mediaType: imageData.mediaType }),
      });
      const data = await r.json() as Result & { error?: string };
      if (!r.ok || data.error) throw new Error(data.error ?? "AI error");
      setResult(data);
    } catch (e) {
      setError("Kuch masla aa gaya. Dobara koshish karein.");
      console.error(e);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      {/* ── Floating AI button ── */}
      <motion.button
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ delay: 0.3 }}
        onClick={() => { setOpen(true); reset(); }}
        className="fixed bottom-24 right-6 z-[200] flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-violet-600 to-purple-700 shadow-xl shadow-purple-500/30 hover:scale-110 transition-transform"
        aria-label="AI Hairstyle Suggester"
      >
        <Sparkles className="h-6 w-6 text-white" />
      </motion.button>

      {/* ── Modal ── */}
      <AnimatePresence>
        {open && (
          <motion.div
            key="overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[300] flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
            onClick={(e) => e.target === e.currentTarget && handleClose()}
          >
            <motion.div
              key="modal"
              initial={{ scale: 0.95, opacity: 0, y: 16 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 16 }}
              className="relative w-full max-w-md max-h-[90vh] overflow-y-auto rounded-2xl border border-white/10 bg-zinc-950 shadow-2xl"
            >
              {/* Header */}
              <div className="sticky top-0 z-10 flex items-center justify-between border-b border-white/10 bg-zinc-950 px-5 py-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-violet-600 to-purple-700">
                    <Sparkles className="h-4 w-4 text-white" />
                  </div>
                  <div>
                    <p className="font-semibold text-white text-sm">AI Hairstyle Suggester</p>
                    <p className="text-xs text-zinc-500">Photo se best cut janein</p>
                  </div>
                </div>
                <button onClick={handleClose} className="rounded-lg p-1 text-zinc-500 hover:bg-white/10 hover:text-white transition">
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="p-5 space-y-5">

                {/* Upload options */}
                {!preview && (
                  <div className="space-y-3">
                    <p className="text-sm text-zinc-400 text-center">
                      Apni photo lein ya upload karein — AI best hairstyle suggest karega 💈
                    </p>
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        onClick={() => cameraRef.current?.click()}
                        className="flex flex-col items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.03] p-5 hover:border-purple-500/40 hover:bg-purple-500/5 transition"
                      >
                        <Camera className="h-8 w-8 text-purple-400" />
                        <span className="text-sm font-medium text-white">Camera</span>
                        <span className="text-xs text-zinc-500">Selfie lein</span>
                      </button>
                      <button
                        onClick={() => fileRef.current?.click()}
                        className="flex flex-col items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.03] p-5 hover:border-purple-500/40 hover:bg-purple-500/5 transition"
                      >
                        <Upload className="h-8 w-8 text-purple-400" />
                        <span className="text-sm font-medium text-white">Upload</span>
                        <span className="text-xs text-zinc-500">Gallery se</span>
                      </button>
                    </div>
                    {/* Hidden inputs */}
                    <input ref={cameraRef} type="file" accept="image/*" capture="user" className="hidden"
                      onChange={(e) => void handleFile(e.target.files?.[0])} />
                    <input ref={fileRef} type="file" accept="image/*" className="hidden"
                      onChange={(e) => void handleFile(e.target.files?.[0])} />
                  </div>
                )}

                {/* Image preview */}
                {preview && !result && (
                  <div className="space-y-4">
                    <div className="relative overflow-hidden rounded-2xl border border-white/10">
                      <img src={preview} alt="Preview" className="w-full object-cover max-h-64" />
                      {!loading && (
                        <button
                          onClick={reset}
                          className="absolute top-2 right-2 rounded-full bg-black/60 p-1.5 text-white hover:bg-black/80 transition"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      )}
                    </div>

                    {loading ? (
                      <div className="text-center py-4 space-y-3">
                        <div className="flex justify-center">
                          <div className="h-10 w-10 rounded-full border-2 border-purple-500 border-t-transparent animate-spin" />
                        </div>
                        <p className="text-sm text-zinc-400">AI analyze kar raha hai...</p>
                        <p className="text-xs text-zinc-600">Face shape detect ho rahi hai</p>
                      </div>
                    ) : (
                      <div className="flex gap-3">
                        <Button type="button" variant="outline" className="flex-1" onClick={reset}>
                          Wapas
                        </Button>
                        <Button type="button" className="flex-1 bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-700 hover:to-purple-700 border-0"
                          onClick={() => void analyze()}>
                          <Sparkles className="h-4 w-4 mr-2" />
                          Analyze Karo
                        </Button>
                      </div>
                    )}

                    {error && (
                      <p className="text-sm text-red-400 text-center rounded-xl bg-red-500/10 border border-red-500/20 px-4 py-2">
                        {error}
                      </p>
                    )}
                  </div>
                )}

                {/* Results */}
                {result && (
                  <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
                    {/* Face shape badge */}
                    <div className="text-center">
                      <span className="inline-block rounded-full border border-purple-500/30 bg-purple-500/10 px-4 py-1.5 text-sm font-semibold text-purple-300">
                        Face Shape: {result.faceShape}
                      </span>
                    </div>

                    {/* Preview small */}
                    <div className="flex justify-center">
                      <img src={preview!} alt="Your photo" className="h-20 w-20 rounded-full object-cover border-2 border-purple-500/40" />
                    </div>

                    <p className="text-center text-sm text-zinc-400">Aapke liye best hairstyles:</p>

                    {/* Suggestion cards */}
                    <div className="space-y-3">
                      {(result?.suggestions ?? []).map((s, i) => (
                        <motion.div
                          key={i}
                          initial={{ opacity: 0, x: -12 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: i * 0.1 }}
                          className="rounded-2xl border border-white/10 bg-white/[0.03] p-4"
                        >
                          <div className="flex items-start justify-between gap-3 mb-2">
                            <div className="flex items-center gap-2">
                              <span className="text-xl">{s.emoji}</span>
                              <div>
                                <p className="font-semibold text-white text-sm">{s.style}</p>
                                <p className="text-xs text-purple-400">{s.service}</p>
                              </div>
                            </div>
                            <span className="text-[10px] font-bold bg-purple-500/20 text-purple-300 px-2 py-0.5 rounded-full border border-purple-500/20">
                              #{s.rank}
                            </span>
                          </div>
                          <p className="text-xs text-zinc-400 leading-relaxed mb-3">{s.reason}</p>
                          <a
                            href={`/booking`}
                            className="flex items-center justify-center gap-1.5 rounded-xl bg-primary/10 border border-primary/30 py-2 text-xs font-semibold text-primary hover:bg-primary/20 transition"
                          >
                            📅 Book Now — {s.service}
                          </a>
                        </motion.div>
                      ))}
                    </div>

                    {/* Try again */}
                    <Button type="button" variant="outline" className="w-full" onClick={reset}>
                      Doosri Photo Try Karein
                    </Button>
                  </motion.div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
