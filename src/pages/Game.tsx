import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Gamepad2, Maximize2, Minimize2, RotateCcw, Sparkles, Trophy, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ArchCard, BotanicalClockFiligree, FourPointStar, OrnateDivider } from '../components/BrandOrnaments';
import { Seo } from '../components/Seo';

const GAME_PILLARS = [
  {
    step: '01 / Play',
    title: 'Browser-Native Arena',
    icon: Gamepad2,
    description:
      'Step directly into the BENNYZ interactive runner inside this dedicated stage — no extra downloads required.',
  },
  {
    step: '02 / Compete',
    title: 'Verified Runs & Board',
    icon: Trophy,
    description:
      'Scores and milestones are validated server-side against your BENNYZ Runner account before unlocking rewards.',
  },
  {
    step: '03 / Unlock',
    title: 'Drop Rewards',
    icon: Sparkles,
    description:
      'Eligible players earn unique, single-use discount rewards redeemable directly through BENNYZ Shopify checkout.',
  },
];

export const Game: React.FC = () => {
  const { user, profile } = useAuth();
  const displayName =
    profile?.full_name || (user?.user_metadata?.full_name as string) || user?.email || '';
  const stageRef = useRef<HTMLDivElement>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  const toggleFullscreen = async () => {
    const el = stageRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      await el.requestFullscreen?.();
    } else {
      await document.exitFullscreen?.();
    }
  };

  return (
    <div className="bg-brand-bg text-brand-ivory">
      <Seo
        title="BENNYZ: THE RUN — Play & Unlock Drops"
        description="Play BENNYZ: THE RUN directly in your browser. Collect letters, trigger Reality Shifts, compete on the live leaderboard, and unlock drop rewards."
      />

      {/* Editorial Header */}
      <section className="relative overflow-hidden border-b border-brand-gold/25">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 top-1/2 -translate-y-1/2 w-[320px] h-[320px] text-brand-gold opacity-25"
        >
          <BotanicalClockFiligree className="w-full h-full" />
        </div>

        <div className="relative max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 text-center space-y-5">
          <OrnateDivider label="BENNYZ Arcade · Season 01 Live" />

          <h1 className="font-display text-4xl sm:text-6xl font-semibold text-brand-ivory tracking-tight">
            BENNYZ: THE RUN
          </h1>

          <p className="text-xs sm:text-sm text-brand-muted max-w-xl mx-auto leading-relaxed">
            An interactive endless runner built around <span className="text-brand-ivory">Wear The Vibes</span>. Equip your tee, collect letters across Mumbai streets to trigger Reality Shifts, and climb the live leaderboard.
          </p>

          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            {user ? (
              <Link to="/account" className="bennyz-btn-outline">
                <User className="w-3.5 h-3.5" />
                <span>Ready as {displayName}</span>
              </Link>
            ) : (
              <Link to="/login?redirect=/game" className="bennyz-btn-outline">
                <User className="w-3.5 h-3.5" />
                <span>Sign In for Drop Access</span>
              </Link>
            )}
            <Link to="/shop" className="bennyz-btn-primary">
              <span>Shop Current Drop</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </section>

      {/* Live Game Stage */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-12">
        <ArchCard className="p-3 sm:p-5 lg:p-6 relative overflow-hidden">
          <div
            ref={stageRef}
            id="bennyz-game-stage"
            className="relative z-10 flex flex-col border border-brand-gold/35 rounded-lg bg-[#040d08] overflow-hidden shadow-2xl"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-brand-card/90 border-b border-brand-gold/25">
              <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-[0.18em] text-brand-gold">
                <FourPointStar className="w-2.5 h-2.5" />
                <span>Season 01 · Live Interactive Build</span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setReloadKey((k) => k + 1)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-brand-gold/30 text-[10px] font-mono uppercase tracking-[0.14em] text-brand-ivory hover:bg-brand-gold/15 transition-colors"
                  title="Reload game"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reload</span>
                </button>
                <button
                  type="button"
                  onClick={toggleFullscreen}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-brand-gold/30 text-[10px] font-mono uppercase tracking-[0.14em] text-brand-ivory hover:bg-brand-gold/15 transition-colors"
                  title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
                >
                  {isFullscreen ? <Minimize2 className="w-3 h-3" /> : <Maximize2 className="w-3 h-3" />}
                  <span>{isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}</span>
                </button>
              </div>
            </div>

            <div className={isFullscreen ? 'w-full flex-1 bg-black' : 'w-full h-[600px] sm:h-[680px] lg:h-[740px] bg-black'}>
              <iframe
                key={reloadKey}
                src="/game-app/index.html"
                title="BENNYZ: THE RUN"
                className="w-full h-full border-0 block"
                allow="autoplay; fullscreen"
                allowFullScreen
              />
            </div>
          </div>
        </ArchCard>

        {/* Three Pillars */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {GAME_PILLARS.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <ArchCard key={pillar.step} className="p-6 sm:p-7 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono uppercase tracking-[0.18em] text-brand-gold">
                    {pillar.step}
                  </span>
                  <Icon className="w-4 h-4 text-brand-gold stroke-[1.6]" />
                </div>
                <h3 className="font-display text-xl font-semibold text-brand-ivory">
                  {pillar.title}
                </h3>
                <p className="text-xs text-brand-muted leading-relaxed">{pillar.description}</p>
              </ArchCard>
            );
          })}
        </div>
      </section>
    </div>
  );
};
