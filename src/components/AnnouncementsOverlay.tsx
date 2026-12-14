import { Announcement } from '../game/types';

interface AnnouncementsOverlayProps {
  announcements: Announcement[];
}

export function AnnouncementsOverlay({ announcements }: AnnouncementsOverlayProps) {
  if (announcements.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-0 z-30 flex flex-col items-center justify-center gap-2 px-4"
    >
      {announcements.map((a) => {
        const fade = Math.min(1, a.remaining / 0.45);
        return (
          <div
            key={a.id}
            style={{
              opacity: fade,
              transform: `scale(${a.scale})`,
              color: a.color,
            }}
            className="text-center transition-opacity duration-150"
          >
            <div className="text-xl sm:text-3xl md:text-4xl font-extrabold tracking-wide pixel-outline-lg">
              {a.text}
            </div>
            {a.subtext && (
              <div className="text-xs sm:text-base font-bold text-white pixel-outline mt-0.5">
                {a.subtext}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
