import React from 'react';
import { AlertTriangle } from 'lucide-react';

interface Props {
  issues: string[];
}

export const ContentModerationWarning: React.FC<Props> = ({ issues }) => {
  if (!issues || issues.length === 0) return null;

  return (
    <div className="mt-2 p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800 space-y-1">
      <div className="flex items-center gap-1.5 font-bold text-rose-900">
        <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
        <span>Content Policy Notice</span>
      </div>
      <ul className="list-disc list-inside space-y-0.5 text-rose-700 pl-1">
        {issues.map((issue, idx) => (
          <li key={idx}>{issue}</li>
        ))}
      </ul>
    </div>
  );
};
