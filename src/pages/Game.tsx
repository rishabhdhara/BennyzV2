import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Gamepad2, Lock, Sparkles, Trophy, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ArchCard, BotanicalClockFiligree, FourPointStar, OrnateDivider } from '../components/BrandOrnaments';
import { Seo } from '../components/Seo';

const GAME_PILLARS = [
  {
    step: '01 / Play',
    title: 'Browser-Native Arena',
    icon: Gamepad2,
    description:
      'Step directly into the BENNYZ interactive experience inside this dedicated stage — no extra downloads required once the build drops.',
  },
  {
    step: '02 / Compete',
    title: 'Verified Runs & Board',
    icon: Trophy,
    description:
      'Scores and milestones will be validated server-side against your signed-in BENNYZ account before unlocking any rewards.',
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

  return (
    <div className="bg-brand-bg text-brand-ivory">
      <Seo
        title="BENNYZ Game — Play & Unlock Drops"
        description="The upcoming interactive BENNYZ experience. Coming soon — play, compete on the verified board, and unlock exclusive drop rewards."
      />

      {/* Editorial Header */}
      <section className="relative overflow-hidden border-b border-brand-gold/25">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 top-1/2 -translate-y-1/2 w-[320px] h-[320px] text-brand-gold opacity-25"
        >
          <BotanicalClockFiligree className="w-full h-full" />
        </div>

        <div className="relative max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 text-center space-y-5">
          <OrnateDivider label="BENNYZ Arcade · Coming Soon" />

          <h1 className="font-display text-4xl sm:text-6xl font-semibold text-brand-ivory tracking-tight">
            The BENNYZ Game
          </h1>

          <p className="text-xs sm:text-sm text-brand-muted max-w-xl mx-auto leading-relaxed">
            An interactive world built around <span className="text-brand-ivory">Wear The Vibes</span>. We are integrating the playable build next — explore the arena below or sign in to be ready when Season 01 opens.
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

      {/* Integration-Ready Game Stage Placeholder */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-12">
        <ArchCard className="p-6 sm:p-10 lg:p-12 relative overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(182,154,104,0.08)_0%,rgba(7,24,15,0.2)_65%)]"
          />

          <div
            id="bennyz-game-stage"
            className="relative z-10 min-h-[300px] sm:min-h-[380px] border border-dashed border-brand-gold/40 rounded-lg bg-brand-bg/75 flex flex-col items-center justify-center text-center px-6 py-12 space-y-5"
          >
            <div className="w-14 h-14 rounded-full border border-brand-gold/45 bg-brand-card flex items-center justify-center text-brand-gold">
              <Gamepad2 className="w-6 h-6 stroke-[1.5]" />
            </div>

            <div className="space-y-2 max-w-md">
              <span className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-[0.2em] text-brand-gold px-3 py-1 rounded-full border border-brand-gold/30 bg-brand-card">
                <Lock className="w-3 h-3" />
                <span>In Development · Integration Slot Ready</span>
              </span>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-brand-ivory pt-2">
                Playable Experience Launching Soon
              </h2>
              <p className="text-xs text-brand-muted leading-relaxed">
                This stage is reserved for the live BENNYZ interactive game module. Once integrated, you will be able to launch runs here, record verified scores, and claim Shopify drop rewards.
              </p>
            </div>

            <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-[0.18em] text-brand-gold/80 pt-1">
              <FourPointStar className="w-2.5 h-2.5" />
              <span>Season 01 · Mumbai</span>
              <FourPointStar className="w-2.5 h-2.5" />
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
