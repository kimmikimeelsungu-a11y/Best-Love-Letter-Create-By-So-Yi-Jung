import { Music, Pause, Play, Volume2, VolumeX } from 'lucide-react';

interface MusicControlDockProps {
  isPlaying: boolean;
  isMuted: boolean;
  onTogglePlay: () => void;
  onToggleMute: () => void;
}

export function MusicControlDock({
  isPlaying,
  isMuted,
  onTogglePlay,
  onToggleMute,
}: MusicControlDockProps) {
  const showActiveEq = isPlaying && !isMuted;

  return (
    <aside
      aria-label="Romantic background music controls"
      data-testid="music-dock"
      className="music-dock-aside fixed left-1/2 z-30 -translate-x-1/2 max-w-[94vw]"
    >
      <div className="romantic-dock music-dock-bar flex items-center rounded-full">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onTogglePlay();
          }}
          aria-label={isPlaying ? 'Pause romantic background music' : 'Play romantic background music'}
          aria-pressed={isPlaying}
          className="music-dock-play flex items-center rounded-full bg-gradient-to-r from-[#ff2a85] to-[#ff63aa] font-semibold text-white shadow-sm transition-transform duration-150 hover:scale-105 active:scale-95 whitespace-nowrap shrink-0"
        >
          {isPlaying ? <Pause className="h-3.5 w-3.5 fill-current" /> : <Play className="h-3.5 w-3.5 fill-current" />}
          <span>{isPlaying ? 'Pause Music' : 'Play Music'}</span>
        </button>

        {/* Animated pink equalizer bars while music plays */}
        <div
          className="music-dock-eq h-5 items-end gap-0.5 px-1.5"
          aria-hidden="true"
        >
          {showActiveEq ? (
            <>
              <span className="eq-bar w-0.5 h-3.5 rounded-full bg-[#ff2a85]" style={{ animationDelay: '0ms' }} />
              <span className="eq-bar w-0.5 h-5 rounded-full bg-[#ff5ca8]" style={{ animationDelay: '180ms' }} />
              <span className="eq-bar w-0.5 h-3 rounded-full bg-[#e11d74]" style={{ animationDelay: '340ms' }} />
              <span className="eq-bar w-0.5 h-4 rounded-full bg-[#ff7eb9]" style={{ animationDelay: '120ms' }} />
            </>
          ) : (
            <Music className="h-4 w-4 text-[#be185d]/70" />
          )}
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleMute();
          }}
          aria-label={isMuted ? 'Unmute background music' : 'Mute background music'}
          aria-pressed={isMuted}
          className="music-dock-mute flex items-center justify-center rounded-full border border-pink-200/80 bg-white/80 text-[#9d174d] transition-colors duration-150 hover:bg-pink-50 active:scale-95 shrink-0"
        >
          {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
        </button>
      </div>
    </aside>
  );
}
