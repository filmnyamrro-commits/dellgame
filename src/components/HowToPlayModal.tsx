import { X } from 'lucide-react';

interface HowToPlayModalProps {
  onClose: () => void;
}

export function HowToPlayModal({ onClose }: HowToPlayModalProps) {
  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center p-4 bg-black/80">
      <div className="w-full max-w-2xl bg-zinc-950 border border-zinc-800 rounded-xl p-6 md:p-8 max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-zinc-800">
          <div>
            <p className="text-xs font-mono-tabular uppercase tracking-widest text-amber-300">
              Survival Guide
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-zinc-50 mt-1">
              How to Play
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close How to Play"
            className="p-2 text-zinc-400 hover:text-zinc-100 bg-zinc-900 border border-zinc-800 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
          <div>
            <h3 className="font-display text-base font-bold text-zinc-100 uppercase tracking-wide mb-3">
              Desktop Controls
            </h3>
            <dl className="space-y-2.5 text-sm">
              <div className="flex items-center justify-between py-1.5 border-b border-zinc-900">
                <dt className="text-zinc-400">Move Character</dt>
                <dd className="font-mono-tabular text-amber-300 font-semibold">W A S D</dd>
              </div>
              <div className="flex items-center justify-between py-1.5 border-b border-zinc-900">
                <dt className="text-zinc-400">Rotate Camera</dt>
                <dd className="font-mono-tabular text-amber-300 font-semibold">Mouse / Drag</dd>
              </div>
              <div className="flex items-center justify-between py-1.5 border-b border-zinc-900">
                <dt className="text-zinc-400">Sprint / Run</dt>
                <dd className="font-mono-tabular text-amber-300 font-semibold">Shift</dd>
              </div>
              <div className="flex items-center justify-between py-1.5 border-b border-zinc-900">
                <dt className="text-zinc-400">Jump</dt>
                <dd className="font-mono-tabular text-amber-300 font-semibold">Spacebar</dd>
              </div>
              <div className="flex items-center justify-between py-1.5 border-b border-zinc-900">
                <dt className="text-zinc-400">Open Locker / Collect</dt>
                <dd className="font-mono-tabular text-amber-300 font-semibold">E Key</dd>
              </div>
              <div className="flex items-center justify-between py-1.5 border-b border-zinc-900">
                <dt className="text-zinc-400">Use Equipped Item</dt>
                <dd className="font-mono-tabular text-sky-300 font-semibold">Q / Right-Click</dd>
              </div>
              <div className="flex items-center justify-between py-1.5 border-b border-zinc-900">
                <dt className="text-zinc-400">Monster Radar</dt>
                <dd className="font-mono-tabular text-emerald-300 font-semibold">R Key</dd>
              </div>
              <div className="flex items-center justify-between py-1.5 border-b border-zinc-900">
                <dt className="text-zinc-400">Backpack / Hotbar</dt>
                <dd className="font-mono-tabular text-amber-300 font-semibold">B / 1–4 Keys</dd>
              </div>
              <div className="flex items-center justify-between py-1.5">
                <dt className="text-zinc-400">Help / Use Bandage</dt>
                <dd className="font-mono-tabular text-emerald-300 font-semibold">H Key</dd>
              </div>
            </dl>
          </div>

          <div>
            <h3 className="font-display text-base font-bold text-zinc-100 uppercase tracking-wide mb-3">
              Survival & Squad Rules
            </h3>
            <ul className="space-y-3 text-sm text-zinc-300 leading-relaxed">
              <li>
                <strong className="text-zinc-100">Lockers &amp; Auto Baseball Defense:</strong> Open corridor lockers with <span className="font-mono-tabular text-amber-300">E</span> for a <strong>Baseball Stick</strong> (automatically swings &amp; stuns when a monster gets close, 8s cooldown), <strong>Gun</strong>, <strong>Bandages</strong>, or <strong>Energy Boosters</strong>.
              </li>
              <li>
                <strong className="text-zinc-100">Monster Radar:</strong> Press <span className="font-mono-tabular text-emerald-300">R</span> to toggle the scanner (5s cooldown). Walls reduce pinpoint accuracy, and approaching monsters blink red.
              </li>
              <li>
                <strong className="text-zinc-100">Multiplayer Bot Friends (4–10):</strong> Enable Squad Mode to deploy with blocky AI teammates. Heal injured friends with a Bandage (<span className="font-mono-tabular text-emerald-300">H</span>).
              </li>
              <li>
                <strong className="text-zinc-100">Level 2 — Giant Spider Eye:</strong> Watch for its red warning lunge that snares you with spider legs (keep moving or use an Energy Booster to break free). After all 3 Eyeballs, enter ONLY the <span className="text-red-400 font-semibold">RED SLIDE</span>!
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-6 pt-5 border-t border-zinc-800 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-6 py-2.5 text-sm font-bold uppercase tracking-wider text-zinc-950 bg-amber-300 hover:bg-amber-200 rounded-lg transition-colors cursor-pointer"
          >
            Got It
          </button>
        </div>
      </div>
    </div>
  );
}
