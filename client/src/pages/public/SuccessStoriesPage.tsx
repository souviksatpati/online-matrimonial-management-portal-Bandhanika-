import React, { useEffect, useState } from 'react';
import { useSeoMeta } from '../../utils/useSeoMeta.js';
import { Heart, Calendar, ShieldCheck, RefreshCw } from 'lucide-react';
import { Link } from 'react-router-dom';

interface SuccessStory {
  id: string;
  slug: string;
  title: string;
  body: string;
  metadata?: {
    coupleNames?: string;
    weddingDate?: string;
    city?: string;
    consentConfirmed?: boolean;
    quote?: string;
  };
  publishedAt: string;
}

export const SuccessStoriesPage: React.FC = () => {
  useSeoMeta({
    title: 'Success Stories',
    description: 'Read real, consented stories of couples who found their life partner on Bandhanika.',
  });

  const [stories, setStories] = useState<SuccessStory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchStories = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/cms/success-stories');
      if (!res.ok) throw new Error('Failed to load success stories');
      const data = await res.json();
      setStories(data.data || []);
    } catch (err: any) {
      setError(err.message || 'Error loading stories');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStories();
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-10">
        {/* Header */}
        <div className="text-center space-y-3">
          <span className="text-xs font-semibold uppercase tracking-widest text-rose-700 bg-rose-50 px-3 py-1 rounded-full border border-rose-200">
            Real Bonds, Consented Stories
          </span>
          <h1 className="text-3xl sm:text-5xl font-serif font-bold text-slate-900">
            Couples Connected on Bandhanika
          </h1>
          <p className="text-sm sm:text-base text-slate-600 max-w-xl mx-auto">
            Every story shared here has explicit, recorded user consent in full adherence to the Indian DPDP Act. We never publish fabricated testimonials or unverified profiles.
          </p>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="py-16 text-center space-y-3">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-rose-600 mx-auto"></div>
            <p className="text-sm text-slate-500">Loading consented success stories...</p>
          </div>
        )}

        {/* Error State */}
        {error && (
          <div className="p-6 bg-rose-50 border border-rose-200 rounded-2xl text-center space-y-3">
            <p className="text-sm text-rose-800">{error}</p>
            <button
              onClick={fetchStories}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-rose-600 text-white text-xs font-bold rounded-lg hover:bg-rose-700 transition"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry</span>
            </button>
          </div>
        )}

        {/* Empty State */}
        {!loading && !error && stories.length === 0 && (
          <div className="bg-white rounded-2xl p-10 text-center border border-slate-200 shadow-sm space-y-4">
            <div className="w-14 h-14 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
              <Heart className="w-7 h-7" />
            </div>
            <h3 className="text-lg font-bold text-slate-900">New Community Stories in Verification</h3>
            <p className="text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
              We only publish stories after couples complete our verification and provide written consent under Section 11 of the DPDP Act. Check back soon!
            </p>
            <div className="pt-2">
              <Link
                to="/register"
                className="inline-flex items-center gap-2 px-6 py-2.5 bg-[#C81E3D] hover:bg-[#b01633] text-white text-sm font-bold rounded-xl transition shadow"
              >
                Find Your Match
              </Link>
            </div>
          </div>
        )}

        {/* Stories List */}
        {!loading && stories.length > 0 && (
          <div className="space-y-6">
            {stories.map((story) => (
              <article
                key={story.id}
                className="bg-white rounded-2xl p-8 border border-slate-200 shadow-sm space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-4">
                  <div>
                    <h2 className="text-xl font-bold text-slate-900">{story.title}</h2>
                    {story.metadata?.coupleNames && (
                      <p className="text-sm text-rose-700 font-semibold mt-0.5">
                        {story.metadata.coupleNames} {story.metadata?.city ? `(${story.metadata.city})` : ''}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2 text-xs text-slate-400">
                    <ShieldCheck className="w-4 h-4 text-emerald-500" />
                    <span>Consented Story</span>
                  </div>
                </div>

                {story.metadata?.quote && (
                  <blockquote className="border-l-4 border-rose-400 pl-4 italic text-slate-700 text-sm">
                    "{story.metadata.quote}"
                  </blockquote>
                )}

                <div className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                  {story.body}
                </div>

                {story.metadata?.weddingDate && (
                  <div className="flex items-center gap-1.5 text-xs text-slate-500 pt-2">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    <span>Wedding: {story.metadata.weddingDate}</span>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
