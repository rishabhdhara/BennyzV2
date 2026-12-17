import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { BotanicalClockFiligree, OrnateDivider } from '../components/BrandOrnaments';
import { Seo } from '../components/Seo';

export const NotFound: React.FC = () => {
  return (
    <div className="relative overflow-hidden py-24 sm:py-32 px-6">
      <Seo
        title="404 — Page Not Found"
        description="Looks like you took a wrong turn. Return to BENNYZ."
      />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[380px] h-[380px] text-brand-gold opacity-25"
      >
        <BotanicalClockFiligree className="w-full h-full" />
      </div>

      <div className="relative max-w-2xl mx-auto text-center space-y-5">
        <OrnateDivider label="BENNYZ" />
        <p className="font-display text-7xl sm:text-9xl font-semibold text-brand-ivory leading-none tracking-tight">
          404
        </p>
        <h1 className="font-display text-2xl sm:text-4xl font-medium text-brand-ivory">
          Page Not Found
        </h1>
        <p className="text-xs sm:text-sm text-brand-muted max-w-md mx-auto leading-relaxed">
          Looks like you took a wrong turn.
        </p>
        <div className="pt-3">
          <Link to="/" className="bennyz-btn-primary">
            <span>Go Back Home</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </div>
  );
};
