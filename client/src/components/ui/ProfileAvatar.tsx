import React, { useState } from 'react';
import { User } from 'lucide-react';

interface ProfileAvatarProps {
  src?: string | null;
  blurDataUrl?: string | null;
  alt: string;
  className?: string;
  sizeClass?: string;
}

export const ProfileAvatar: React.FC<ProfileAvatarProps> = ({
  src,
  blurDataUrl,
  alt,
  className = '',
  sizeClass = 'w-12 h-12 rounded-full',
}) => {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`${sizeClass} bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-400 shrink-0 ${className}`}
        aria-label={alt}
      >
        <User className="w-1/2 h-1/2" />
      </div>
    );
  }

  return (
    <div
      className={`${sizeClass} relative overflow-hidden bg-slate-100 shrink-0 ${className}`}
      style={
        blurDataUrl && !loaded
          ? {
              backgroundImage: `url(${blurDataUrl})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            }
          : undefined
      }
    >
      <img
        src={src}
        alt={alt}
        loading="lazy"
        decoding="async"
        onLoad={() => setLoaded(true)}
        onError={() => setFailed(true)}
        className={`w-full h-full object-cover transition-opacity duration-300 ${
          loaded ? 'opacity-100' : 'opacity-0'
        }`}
      />
    </div>
  );
};
