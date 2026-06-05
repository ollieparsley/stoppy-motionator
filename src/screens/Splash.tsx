import { Icon } from '../components/ui/Icon';

/** Cold-start splash shown while the app bootstraps storage and settings. */
export function Splash() {
  return (
    <div
      className="flex h-full flex-col items-center justify-center bg-brand-500 text-white"
      role="status"
      aria-live="polite"
    >
      <div className="flex flex-col items-center gap-4">
        <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-white/15">
          <Icon name="movie_edit" className="text-5xl" filled />
        </div>
        <h1 className="font-display text-3xl font-black tracking-tight">
          Stoppy Motionator
        </h1>
        <p className="text-sm text-white/80">Loading your studio…</p>
        <div className="mt-2 h-1.5 w-40 overflow-hidden rounded-full bg-white/20">
          <div className="h-full w-1/2 animate-pulse rounded-full bg-white" />
        </div>
      </div>
    </div>
  );
}
