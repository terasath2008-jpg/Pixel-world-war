import { formatTroops } from '../game/engine';
import { HudSnapshot } from '../game/types';

interface InfoPanelProps {
  hud: HudSnapshot;
  onSpawn: () => void;
}

export function InfoPanel({ hud, onSpawn }: InfoPanelProps) {
  if (hud.phase === 'selection' || hud.playerNationId === null) {
    return (
      <section
        aria-label="Nation Selection Info"
        className="pointer-events-auto pixel-panel px-2.5 py-2 sm:px-3 sm:py-2.5 w-[212px] sm:w-[290px] text-xs"
      >
        <div className="flex items-center justify-between gap-2 border-b border-slate-700/80 pb-1.5 mb-1.5">
          <h1 className="text-xs sm:text-base font-extrabold text-amber-300 pixel-outline tracking-tight whitespace-nowrap">
            PIXEL WORLD WAR
          </h1>
        </div>
        <div className="text-[11px] sm:text-xs font-bold text-sky-200 mb-1">
          Pick Your Nation
        </div>
        <p className="text-[10px] sm:text-[11px] text-slate-300 leading-snug mb-2">
          Tap a country on the map. Double-tap or press Spawn to begin.
        </p>

        {hud.selectedNationId !== null ? (
          <div className="bg-slate-900/90 border border-slate-600/90 px-2 py-1.5 sm:px-2.5 sm:py-2 flex items-center justify-between gap-1.5">
            <div className="min-w-0">
              <div className="text-[11px] sm:text-xs font-extrabold text-white truncate pixel-outline">
                {hud.selectedName}
              </div>
              <div className="text-[10px] sm:text-[11px] text-amber-300 tabular-nums font-bold">
                {formatTroops(Math.max(hud.selectedTroops, 600))} troops
              </div>
            </div>
            <button
              type="button"
              data-start="true"
              onClick={onSpawn}
              className="pixel-btn bg-yellow-400 hover:bg-yellow-300 text-slate-950 font-extrabold text-[11px] sm:text-xs px-2.5 py-1 sm:px-3 sm:py-1.5 shrink-0 whitespace-nowrap"
            >
              Spawn
            </button>
          </div>
        ) : (
          <div className="bg-slate-900/60 border border-slate-700/80 px-2 py-1.5 text-[10px] sm:text-[11px] text-slate-400">
            193 nations ready · Tap map
          </div>
        )}

        {hud.records.bestConquests > 0 && (
          <div className="mt-1.5 pt-1.5 border-t border-slate-700/70 flex items-center justify-between text-[10px] sm:text-[11px] text-slate-300 tabular-nums">
            <span>Best Conquests</span>
            <span className="font-bold text-amber-300">
              {hud.records.bestConquests} · {hud.records.bestLandPct.toFixed(2)}%
            </span>
          </div>
        )}
      </section>
    );
  }

  return (
    <section
      aria-label="Match Status"
      className="pointer-events-auto pixel-panel px-2.5 py-1.5 sm:px-3 sm:py-2 w-[212px] sm:w-[295px] text-xs"
    >
      <div className="flex items-center justify-between gap-2 border-b border-slate-700/80 pb-1.5 mb-1.5">
        <div className="min-w-0 flex items-center gap-1.5">
          <span className="font-extrabold text-amber-300 truncate pixel-outline text-xs sm:text-sm">
            {hud.playerName}
          </span>
          {hud.demoMode && (
            <span className="text-[10px] font-bold text-sky-300 whitespace-nowrap">
              (DEMO)
            </span>
          )}
        </div>
        <span className="text-[11px] font-bold text-slate-300 tabular-nums whitespace-nowrap">
          Send {Math.round(hud.sendPct * 100)}%
        </span>
      </div>

      <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[11px] sm:text-xs tabular-nums">
        <div className="flex items-center justify-between">
          <span className="text-slate-400">Troops</span>
          <span className="font-extrabold text-white">{formatTroops(hud.playerTroops)}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-slate-400">Prod</span>
          <span className="font-bold text-sky-300">+{Math.round(hud.playerProdPerSec)}/s</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-slate-400">World</span>
          <span className="font-bold text-amber-200">{hud.playerLandPct.toFixed(1)}%</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-slate-400">Conquests</span>
          <span className="font-extrabold text-amber-300">{hud.playerConquests}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-slate-400">Allies</span>
          <span className="font-bold text-emerald-400">{hud.survivingAllies}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-slate-400">Help CD</span>
          <span className={`font-bold ${hud.helpCooldownRemaining > 0 ? 'text-purple-300' : 'text-emerald-300'}`}>
            {hud.helpCooldownRemaining > 0 ? `${Math.ceil(hud.helpCooldownRemaining)}s` : 'Ready'}
          </span>
        </div>
      </div>

      {hud.records.bestConquests > 0 && (
        <div className="mt-1.5 pt-1 border-t border-slate-700/70 flex items-center justify-between text-[11px] text-slate-400 tabular-nums">
          <span>Personal Best</span>
          <span className="font-bold text-amber-300">{hud.records.bestConquests} conquests</span>
        </div>
      )}

      {hud.selectedNationId !== null && !hud.selectedIsPlayer && (
        <div className="mt-2 pt-1.5 border-t border-slate-700/80">
          <div className="flex items-center justify-between gap-2">
            <span
              className={`font-extrabold truncate pixel-outline ${
                hud.selectedIsAlly ? 'text-emerald-400' : 'text-red-400'
              }`}
            >
              {hud.selectedName}
            </span>
            <span
              className={`text-[10px] font-bold shrink-0 ${
                hud.selectedIsAlly ? 'text-emerald-300' : 'text-red-300'
              }`}
            >
              {hud.selectedIsAlly ? 'ALLY' : 'ENEMY'}
            </span>
          </div>
          <div className="flex items-center justify-between text-[11px] tabular-nums mt-0.5">
            <span className={hud.selectedIsAlly ? 'text-emerald-300' : 'text-red-300'}>
              {formatTroops(hud.selectedTroops)} troops · {hud.selectedTiles} tiles
            </span>
            {!hud.selectedIsAlly && hud.selectedAllyCooldown > 0 && (
              <span className="text-amber-300">
                Ally {Math.ceil(hud.selectedAllyCooldown)}s
              </span>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
