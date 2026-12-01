import { useEffect } from 'react';

interface SeoProps {
  title: string;
  description?: string;
  noIndex?: boolean;
}

export const useSeoMeta = ({ title, description, noIndex = false }: SeoProps) => {
  useEffect(() => {
    // 1. Update Title
    document.title = `${title} | Bandhanika`;

    // 2. Update meta description
    if (description) {
      let metaDesc = document.querySelector('meta[name="description"]');
      if (!metaDesc) {
        metaDesc = document.createElement('meta');
        metaDesc.setAttribute('name', 'description');
        document.head.appendChild(metaDesc);
      }
      metaDesc.setAttribute('content', description);
    }

    // 3. Update meta robots (marketing pages = index,follow; profiles/admin = noindex,nofollow)
    let metaRobots = document.querySelector('meta[name="robots"]');
    if (!metaRobots) {
      metaRobots = document.createElement('meta');
      metaRobots.setAttribute('name', 'robots');
      document.head.appendChild(metaRobots);
    }
    metaRobots.setAttribute('content', noIndex ? 'noindex, nofollow' : 'index, follow');
  }, [title, description, noIndex]);
};
