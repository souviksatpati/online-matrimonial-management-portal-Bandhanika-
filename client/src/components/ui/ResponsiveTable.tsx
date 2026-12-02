import React from 'react';

export interface ResponsiveColumn<T> {
  key: string;
  header: string;
  render: (row: T) => React.ReactNode;
  mobilePrimary?: boolean;
  hideOnMobile?: boolean;
}

interface ResponsiveTableProps<T> {
  data: T[];
  columns: ResponsiveColumn<T>[];
  keyExtractor: (row: T) => string;
  emptyMessage?: string;
  renderMobileActions?: (row: T) => React.ReactNode;
}

export function ResponsiveTable<T>({
  data,
  columns,
  keyExtractor,
  emptyMessage = 'No records found.',
  renderMobileActions,
}: ResponsiveTableProps<T>) {
  if (data.length === 0) {
    return (
      <div className="p-8 text-center text-sm text-slate-500 bg-white/5 rounded-xl border border-slate-200/20">
        {emptyMessage}
      </div>
    );
  }

  return (
    <div className="w-full">
      {/* Desktop / Tablet Table */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-700/40 text-xs uppercase tracking-wider opacity-75">
              {columns.map((col) => (
                <th key={col.key} className="py-3 px-4 font-semibold">
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-700/20 text-sm">
            {data.map((row) => (
              <tr key={keyExtractor(row)} className="hover:bg-slate-500/5 transition-colors">
                {columns.map((col) => (
                  <td key={col.key} className="py-3 px-4 align-middle break-words">
                    {col.render(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile Stacked Cards */}
      <div className="md:hidden space-y-3">
        {data.map((row) => (
          <div
            key={keyExtractor(row)}
            className="rounded-xl border border-slate-700/30 bg-slate-900/40 p-4 space-y-2.5"
          >
            {columns
              .filter((c) => !c.hideOnMobile)
              .map((col) => (
                <div
                  key={col.key}
                  className="flex items-start justify-between gap-3 text-sm min-w-0"
                >
                  <span className="text-xs font-semibold opacity-70 shrink-0">{col.header}</span>
                  <div className="text-right break-words min-w-0">{col.render(row)}</div>
                </div>
              ))}
            {renderMobileActions && (
              <div className="pt-2 border-t border-slate-700/30 flex flex-wrap gap-2">
                {renderMobileActions(row)}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
