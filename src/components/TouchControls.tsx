import { TOUCH_BUTTON_CAPTIONS } from '../game/buttonLabels';
import { HudSnapshot } from '../game/types';

interface TouchControlsProps {
  hud: HudSnapshot;
  onCycleSendPct: () => void;
  onPrimaryAction: () => void;
  onAlly: () => void;
  onHelp: () => void;
}

export function TouchControls({
  hud,
  onCycleSendPct,
  onPrimaryAction,
  onAlly,
  onHelp,
}: TouchControlsProps) {
  if (hud.inputMode !== 'touch') return null;
  if (hud.phase !== 'selection' && hud.phase !== 'playing') return null;

  const isSelection = hud.phase === 'selection';
  const primaryDisabled = isSelection ? hud.selectedNationId === null : !hud.canAttack;

  return (
    <div
      aria-label="Touch Controls"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex items-end justify-between px-3 safe-bottom safe-left safe-right"
    >
      {/* Left side: Ally (above during play) + Send Percentage (bottom) */}
      <div className="pointer-events-auto flex flex-col items-stretch gap-2 w-[134px] sm:w-[152px]">
        {!isSelection && (
          <button
            type="button"
            disabled={!hud.canAlly}
            onClick={onAlly}
            className="pixel-btn bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-sm py-3 px-3 pixel-outline whitespace-nowrap"
          >
            {TOUCH_BUTTON_CAPTIONS.ally}
          </button>
        )}
        <button
          type="button"
          onClick={onCycleSendPct}
          className="pixel-btn bg-blue-600 hover:bg-blue-500 text-white font-extrabold text-sm py-3.5 px-3 pixel-outline tabular-nums whitespace-nowrap"
        >
          {TOUCH_BUTTON_CAPTIONS.sendPercentage} {Math.round(hud.sendPct * 100)}%
        </button>
      </div>

      {/* Right side: Help (above during play) + Spawn/Attack (bottom) */}
      <div className="pointer-events-auto flex flex-col items-stretch gap-2 w-[134px] sm:w-[152px]">
        {!isSelection && (
          <button
            type="button"
            disabled={!hud.canHelp}
            onClick={onHelp}
            className="pixel-btn bg-purple-600 hover:bg-purple-500 text-white font-extrabold text-sm py-3 px-3 pixel-outline whitespace-nowrap"
          >
            {TOUCH_BUTTON_CAPTIONS.help}
            {hud.helpCooldownRemaining > 0 ? ` (${Math.ceil(hud.helpCooldownRemaining)}s)` : ''}
          </button>
        )}
        <button
          type="button"
          data-start={isSelection ? 'true' : undefined}
          disabled={primaryDisabled}
          onClick={onPrimaryAction}
          className={`pixel-btn font-extrabold text-sm py-3.5 px-3 whitespace-nowrap ${
            isSelection
              ? 'bg-yellow-400 hover:bg-yellow-300 text-slate-950'
              : 'bg-red-600 hover:bg-red-500 text-white pixel-outline'
          }`}
        >
          {isSelection ? TOUCH_BUTTON_CAPTIONS.spawn : TOUCH_BUTTON_CAPTIONS.attack}
        </button>
      </div>
    </div>
  );
}
