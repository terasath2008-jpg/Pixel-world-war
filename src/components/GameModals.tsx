import { useState } from 'react';
import { serializeRecords } from '../game/storage';
import { HudSnapshot, PersonalRecords } from '../game/types';

interface GameModalsProps {
  hud: HudSnapshot;
  onResume: () => void;
  onRestartToSelection: () => void;
  onStartDemo: () => void;
  onRestoreRecords: (raw: string) => boolean;
  onResetRecords: () => void;
}

export function GameModals({
  hud,
  onResume,
  onRestartToSelection,
  onStartDemo,
  onRestoreRecords,
  onResetRecords,
}: GameModalsProps) {
  const [showRestoreBox, setShowRestoreBox] = useState(false);
  const [restoreInput, setRestoreInput] = useState('');
  const [restoreFeedback, setRestoreFeedback] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  if (hud.phase === 'paused') {
    const backupString = serializeRecords(hud.records);

    const handleCopy = () => {
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(backupString).then(() => {
          setCopied(true);
          setTimeout(() => setCopied(false), 1600);
        }).catch(() => {});
      }
    };

    const handleRestore = () => {
      const ok = onRestoreRecords(restoreInput);
      setRestoreFeedback(ok ? 'Records restored!' : 'Invalid saved progress code.');
      if (ok) setRestoreInput('');
    };

    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Game Paused"
        className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-slate-950/75 px-4"
      >
        <div className="pixel-panel w-full max-w-sm p-5 text-center">
          <h2 className="text-2xl font-extrabold text-amber-300 pixel-outline mb-1">
            PAUSED
          </h2>
          <p className="text-xs text-slate-300 mb-4">
            {hud.playerNationId !== null
              ? `${hud.playerName} · ${hud.playerLandPct.toFixed(1)}% world land`
              : 'World Selection Paused'}
          </p>

          <div className="grid grid-cols-2 gap-2 mb-4 text-xs tabular-nums">
            <div className="bg-slate-900/90 border border-slate-700 p-2">
              <div className="text-slate-400 text-[11px]">Best Conquests</div>
              <div className="font-extrabold text-amber-300 text-base">{hud.records.bestConquests}</div>
            </div>
            <div className="bg-slate-900/90 border border-slate-700 p-2">
              <div className="text-slate-400 text-[11px]">Best World %</div>
              <div className="font-extrabold text-sky-300 text-base">{hud.records.bestLandPct.toFixed(2)}%</div>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={onResume}
              className="pixel-btn bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold py-2.5 text-sm"
            >
              Resume
            </button>
            <button
              type="button"
              onClick={onRestartToSelection}
              className="pixel-btn bg-yellow-400 hover:bg-yellow-300 text-slate-950 font-extrabold py-2.5 text-sm"
            >
              New Nation Selection
            </button>
            <button
              type="button"
              onClick={onStartDemo}
              className="pixel-btn bg-sky-500 hover:bg-sky-400 text-slate-950 font-extrabold py-2.5 text-sm"
            >
              Watch Auto Demo
            </button>
            <button
              type="button"
              onClick={() => {
                setShowRestoreBox((v) => !v);
                setRestoreFeedback(null);
              }}
              className="pixel-btn bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold py-2 text-xs"
            >
              {showRestoreBox ? 'Hide Saved Records' : 'Backup / Restore Records'}
            </button>
          </div>

          {showRestoreBox && (
            <div className="mt-3 pt-3 border-t border-slate-700 text-left text-xs">
              <div className="flex items-center justify-between mb-1">
                <span className="text-slate-300 font-bold">Saved Progress Code</span>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="text-sky-300 hover:text-sky-200 font-bold underline"
                >
                  {copied ? 'Copied!' : 'Copy Backup'}
                </button>
              </div>
              <div className="bg-slate-950 border border-slate-700 p-1.5 text-[10px] text-slate-400 break-all mb-2 select-all">
                {backupString}
              </div>
              <label htmlFor="restore-records-input" className="block text-slate-300 font-bold mb-1">
                Paste Code to Restore
              </label>
              <div className="flex gap-1.5">
                <input
                  id="restore-records-input"
                  type="text"
                  value={restoreInput}
                  onChange={(e) => setRestoreInput(e.target.value)}
                  placeholder='{"bestConquests":...}'
                  className="flex-1 min-w-0 bg-slate-950 border border-slate-600 px-2 py-1 text-xs text-white focus:outline-none focus:border-amber-400"
                />
                <button
                  type="button"
                  onClick={handleRestore}
                  className="pixel-btn bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold px-2.5 py-1 text-xs shrink-0"
                >
                  Restore
                </button>
              </div>
              {restoreFeedback && (
                <div className="mt-1 text-[11px] font-bold text-amber-300">{restoreFeedback}</div>
              )}
              <button
                type="button"
                onClick={onResetRecords}
                className="mt-2 text-[11px] text-red-400 hover:text-red-300 underline"
              >
                Clear Saved Records
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (hud.phase === 'gameover' && hud.gameOverResult) {
    const res = hud.gameOverResult;
    const diff = Math.max(0, res.previousBestConquests - res.conquests);

    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label={res.won ? 'Victory' : 'Defeat'}
        className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-slate-950/70 px-4"
      >
        <div className="pixel-panel w-full max-w-sm p-5 text-center">
          <h2
            className={`text-2xl sm:text-3xl font-extrabold pixel-outline-lg mb-2 ${
              res.won ? 'text-yellow-300' : 'text-red-400'
            }`}
          >
            {res.won ? 'World Domination!' : 'Defeated'}
          </h2>

          <div className="grid grid-cols-2 gap-2 my-3 text-xs tabular-nums">
            <div className="bg-slate-900/90 border border-slate-700 p-2.5">
              <div className="text-slate-400 text-[11px]">Conquests</div>
              <div className="font-extrabold text-amber-300 text-lg">{res.conquests}</div>
            </div>
            <div className="bg-slate-900/90 border border-slate-700 p-2.5">
              <div className="text-slate-400 text-[11px]">Personal Best</div>
              <div className="font-extrabold text-sky-300 text-lg">{hud.records.bestConquests}</div>
            </div>
          </div>

          <p className="text-xs font-bold mb-4">
            {res.isNewBestConquests ? (
              <span className="text-yellow-300">New Personal Best Conquest Record!</span>
            ) : res.previousBestConquests > 0 ? (
              <span className="text-slate-300">
                {diff === 0
                  ? 'Tied your personal best!'
                  : `${diff} ${diff === 1 ? 'conquest' : 'conquests'} from your best (${res.previousBestConquests})`}
              </span>
            ) : (
              <span className="text-slate-300">Every empire leaves its mark.</span>
            )}
          </p>

          <button
            type="button"
            data-start="true"
            onClick={onRestartToSelection}
            className="pixel-btn w-full bg-yellow-400 hover:bg-yellow-300 text-slate-950 font-extrabold py-2.5 text-sm"
          >
            Return to Selection ({Math.max(0.1, res.timeRemaining).toFixed(1)}s)
          </button>
        </div>
      </div>
    );
  }

  return null;
}
