import { Pause, Play, Sparkles, Trophy, Volume2, VolumeX } from 'lucide-react';
import { HudSnapshot } from '../game/types';

interface TopRightControlsProps {
  hud: HudSnapshot;
  hasPendingSync: boolean;
  onOpenLeaderboard: () => void;
  onToggleMute: () => void;
  onTogglePause: () => void;
  onToggleDemo: () => void;
}

export function TopRightControls({
  hud,
  hasPendingSync,
  onOpenLeaderboard,
  onToggleMute,
  onTogglePause,
  onToggleDemo,
}: TopRightControlsProps) {
  return (
    <div className="flex flex-col items-end gap-1.5 sm:gap-2">
      <div className="pointer-events-auto flex flex-wrap-reverse sm:flex-nowrap items-center justify-end gap-1 sm:gap-1.5 max-w-[152px] sm:max-w-none">
        <button
          type="button"
          tabIndex={-1}
          aria-label="Open Leaderboard"
          onClick={(e) => {
            e.currentTarget.blur();
            onOpenLeaderboard();
          }}
          className="pixel-btn bg-amber-400 hover:bg-amber-300 text-slate-950 px-2.5 py-1.5 sm:py-2 text-[11px] sm:text-xs font-extrabold flex items-center gap-1.5 whitespace-nowrap"
        >
          <Trophy className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Leaderboard</span>
          {hasPendingSync && (
            <span
              title="Score pending sync"
              className="w-2 h-2 bg-sky-600 border border-slate-950"
            />
          )}
        </button>

        <div className="flex items-center gap-1 sm:gap-1.5">
          <button
            type="button"
            tabIndex={-1}
            aria-label={hud.demoMode ? 'Stop Demo' : 'Watch Demo'}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleDemo();
            }}
            className={`pixel-btn px-2 py-2 sm:px-2.5 text-xs font-extrabold flex items-center gap-1.5 whitespace-nowrap ${
              hud.demoMode
                ? 'bg-sky-500 hover:bg-sky-400 text-slate-950'
                : 'bg-slate-800 hover:bg-slate-700 text-slate-100'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">{hud.demoMode ? 'Exit Demo' : 'Demo'}</span>
          </button>

          <button
            type="button"
            tabIndex={-1}
            aria-label={hud.muted ? 'Unmute Sound' : 'Mute Sound'}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            className="pixel-btn bg-slate-800 hover:bg-slate-700 text-slate-100 p-2 flex items-center justify-center"
          >
            {hud.muted ? (
              <VolumeX className="w-4 h-4 text-red-400" aria-hidden="true" />
            ) : (
              <Volume2 className="w-4 h-4 text-emerald-400" aria-hidden="true" />
            )}
          </button>

          {hud.phase !== 'gameover' && (
            <button
              type="button"
              tabIndex={-1}
              aria-label={hud.phase === 'paused' ? 'Resume Game' : 'Pause Game'}
              onClick={(e) => {
                e.currentTarget.blur();
                onTogglePause();
              }}
              className="pixel-btn bg-slate-800 hover:bg-slate-700 text-slate-100 p-2 flex items-center justify-center"
            >
              {hud.phase === 'paused' ? (
                <Play className="w-4 h-4 text-amber-300" aria-hidden="true" />
              ) : (
                <Pause className="w-4 h-4 text-amber-300" aria-hidden="true" />
              )}
            </button>
          )}
        </div>
      </div>

      {hud.inputMode === 'desktop' && (
        <aside
          aria-label="Desktop Controls Guide"
          className="pointer-events-none hidden md:block pixel-panel px-2.5 py-2 text-[11px] text-slate-300 leading-relaxed max-w-[235px]"
        >
          <div className="font-extrabold text-amber-300 mb-0.5 text-[11px]">
            Desktop Controls
          </div>
          <div><span className="text-white font-bold">Click</span> Select · <span className="text-white font-bold">Drag</span> Pan</div>
          <div><span className="text-white font-bold">Wheel / + -</span> Zoom · <span className="text-white font-bold">WASD</span> Move</div>
          <div><span className="text-white font-bold">Space / Enter</span> {hud.phase === 'selection' ? 'Spawn' : 'Attack'}</div>
          <div><span className="text-white font-bold">1-4 / E</span> Send % · <span className="text-white font-bold">Q</span> Ally · <span className="text-white font-bold">R</span> Help</div>
          <div><span className="text-white font-bold">P / Esc</span> Pause · <span className="text-white font-bold">M</span> Mute</div>
        </aside>
      )}
    </div>
  );
}
