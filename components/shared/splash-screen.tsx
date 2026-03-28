"use client";

import { motion } from "framer-motion";
import { FairShareLogo } from "@/components/shared/fairshare-logo";

export function SplashScreen() {
  return (
    <div className="relative isolate min-h-screen overflow-hidden bg-[#fcfaf8] dark:bg-[#151118]">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(255,255,255,0.92),rgba(252,250,248,0.94)_42%,rgba(248,242,246,0.98)_100%)] dark:bg-[radial-gradient(circle_at_top,rgba(39,29,41,0.72),rgba(21,17,24,0.96)_58%,rgba(16,13,19,1)_100%)]" />

      <FacetField />

      <motion.div
        className="absolute inset-0"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.8, ease: "easeOut" }}
      >
        <motion.div
          className="absolute left-1/2 top-[46%] h-32 w-32 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(236,139,176,0.18),transparent_68%)] blur-2xl dark:bg-[radial-gradient(circle,rgba(236,139,176,0.22),transparent_68%)]"
          animate={{ scale: [0.92, 1.06, 0.98], opacity: [0.45, 0.8, 0.55] }}
          transition={{ duration: 2.6, repeat: Infinity, ease: "easeInOut" }}
        />
      </motion.div>

      <div className="relative z-10 flex min-h-screen items-center justify-center px-6">
        <motion.div
          initial={{ opacity: 0, y: 22, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
          className="flex flex-col items-center"
        >
          <motion.div
            className="rounded-[30px] border border-white/70 bg-white/72 p-4 shadow-[0_24px_80px_rgba(207,139,164,0.18)] backdrop-blur-xl dark:border-white/10 dark:bg-white/6 dark:shadow-[0_24px_80px_rgba(0,0,0,0.28)]"
            animate={{ y: [0, -4, 0] }}
            transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
          >
            <FairShareLogo size={74} className="[&_span:first-child]:rounded-[22px] [&_span:first-child]:shadow-none" />
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.18, duration: 0.6, ease: "easeOut" }}
            className="mt-5 text-center"
          >
            <p className="text-xl font-semibold tracking-tight text-[#261e28] dark:text-[color:var(--foreground)]">FairShare</p>
            <p className="mt-1 text-sm text-[#7c6974] dark:text-[color:var(--muted-foreground)]">Split money, stay clear</p>
          </motion.div>
        </motion.div>
      </div>

      <motion.div
        className="absolute bottom-12 left-1/2 z-10 flex -translate-x-1/2 items-center gap-2"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.28, duration: 0.5 }}
      >
        {[0, 1, 2].map((index) => (
          <motion.span
            key={index}
            className="h-1.5 rounded-full bg-[color:var(--primary)]/75 dark:bg-[color:var(--primary)]"
            animate={{ width: [12, 26, 12], opacity: [0.35, 1, 0.35] }}
            transition={{ duration: 1.35, repeat: Infinity, delay: index * 0.18, ease: "easeInOut" }}
          />
        ))}
      </motion.div>
    </div>
  );
}

function FacetField() {
  return (
    <>
      <motion.svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="absolute inset-0 h-full w-full dark:hidden"
        initial={{ opacity: 0, scale: 1.04 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 1.1, ease: "easeOut" }}
      >
        <polygon points="0,22 22,34 12,58 0,48" fill="rgba(230,225,228,0.55)" />
        <polygon points="22,34 38,22 50,34 32,48" fill="rgba(243,239,241,0.8)" />
        <polygon points="38,22 68,22 50,34" fill="rgba(234,229,232,0.72)" />
        <polygon points="68,22 82,38 62,52 50,34" fill="rgba(240,236,239,0.78)" />
        <polygon points="82,38 100,26 100,54 84,56" fill="rgba(232,229,233,0.58)" />
        <polygon points="12,58 32,48 24,74 4,72" fill="rgba(243,238,241,0.84)" />
        <polygon points="32,48 50,34 62,52 44,68" fill="rgba(236,230,235,0.68)" />
        <polygon points="62,52 84,56 76,78 52,74" fill="rgba(245,240,243,0.88)" />
        <polygon points="24,74 44,68 38,100 0,100 0,78" fill="rgba(241,236,240,0.72)" />
        <polygon points="44,68 52,74 100,84 100,100 38,100" fill="rgba(247,243,245,0.92)" />
      </motion.svg>

      <motion.svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="absolute inset-0 hidden h-full w-full dark:block"
        initial={{ opacity: 0, scale: 1.04 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 1.1, ease: "easeOut" }}
      >
        <polygon points="0,22 22,34 12,58 0,48" fill="rgba(255,255,255,0.04)" />
        <polygon points="22,34 38,22 50,34 32,48" fill="rgba(255,255,255,0.06)" />
        <polygon points="38,22 68,22 50,34" fill="rgba(236,139,176,0.08)" />
        <polygon points="68,22 82,38 62,52 50,34" fill="rgba(255,255,255,0.05)" />
        <polygon points="82,38 100,26 100,54 84,56" fill="rgba(255,255,255,0.04)" />
        <polygon points="12,58 32,48 24,74 4,72" fill="rgba(255,255,255,0.05)" />
        <polygon points="32,48 50,34 62,52 44,68" fill="rgba(236,139,176,0.1)" />
        <polygon points="62,52 84,56 76,78 52,74" fill="rgba(255,255,255,0.05)" />
        <polygon points="24,74 44,68 38,100 0,100 0,78" fill="rgba(255,255,255,0.04)" />
        <polygon points="44,68 52,74 100,84 100,100 38,100" fill="rgba(255,255,255,0.06)" />
      </motion.svg>
    </>
  );
}
