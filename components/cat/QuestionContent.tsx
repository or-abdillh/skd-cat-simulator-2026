'use client';

import React from 'react';
import { FontSizePreference, QuestionTableData } from '@/lib/cat/types';

interface FormattedTextProps {
  text: string;
  className?: string;
}

/**
 * Safely formats inline math expressions (sqrt(...), x^2, >=, <=, =>) and preserves
 * Unicode symbols strictly as React nodes (never uses dangerouslySetInnerHTML).
 */
function renderInlineMathSafe(line: string, keyPrefix: string): React.ReactNode[] {
  const normalized = line
    .replace(/=>/g, '⇒')
    .replace(/>=/g, '≥')
    .replace(/<=/g, '≤');

  // Tokenize sqrt(...) and base^exp safely
  const tokenRegex = /(sqrt\([^)]+\))|([A-Za-z0-9)\]]+)\^(-?\d+|[A-Za-z])/g;
  const nodes: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let tokenCounter = 0;

  while ((match = tokenRegex.exec(normalized)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(normalized.slice(lastIndex, match.index));
    }

    if (match[1]) {
      const inner = match[1].slice(5, -1);
      nodes.push(
        <span key={`${keyPrefix}-sqrt-${tokenCounter++}`} className="font-mono whitespace-nowrap">
          √({inner})
        </span>
      );
    } else if (match[2] && match[3]) {
      nodes.push(
        <span key={`${keyPrefix}-pow-${tokenCounter++}`} className="whitespace-nowrap">
          {match[2]}
          <sup className="text-[0.75em] leading-none">{match[3]}</sup>
        </span>
      );
    }

    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < normalized.length) {
    nodes.push(normalized.slice(lastIndex));
  }

  return nodes.length > 0 ? nodes : [normalized];
}

export function SafeMathText({ text, className = '' }: FormattedTextProps) {
  const lines = text.split('\n');

  if (lines.length === 1) {
    return <span className={className}>{renderInlineMathSafe(lines[0], 'single')}</span>;
  }

  return (
    <div className={`space-y-2 ${className}`}>
      {lines.map((rawLine, idx) => {
        const trimmed = rawLine.trim();
        if (!trimmed) {
          return <div key={`gap-${idx}`} className="h-1" />;
        }

        if (trimmed.startsWith('- ')) {
          return (
            <div key={`li-${idx}`} className="flex items-start gap-2.5 pl-1">
              <span className="mt-0.5 text-[#475569] select-none" aria-hidden="true">
                •
              </span>
              <span className="flex-1">{renderInlineMathSafe(trimmed.slice(2), `li-${idx}`)}</span>
            </div>
          );
        }

        return <p key={`p-${idx}`}>{renderInlineMathSafe(rawLine, `p-${idx}`)}</p>;
      })}
    </div>
  );
}

interface QuestionTableProps {
  table: QuestionTableData;
}

export function QuestionTable({ table }: QuestionTableProps) {
  return (
    <div className="my-4 overflow-x-auto rounded-md border border-[#CBD5E1] bg-white">
      <table className="w-full border-collapse text-left text-sm">
        {table.caption && (
          <caption className="border-b border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2 text-left text-xs font-semibold text-[#334155]">
            {table.caption}
          </caption>
        )}
        {table.headers && table.headers.length > 0 && (
          <thead>
            <tr className="border-b border-[#CBD5E1] bg-[#F1F5F9]">
              {table.headers.map((header, idx) => (
                <th
                  key={`th-${idx}`}
                  scope="col"
                  className="border-r border-[#E2E8F0] px-3.5 py-2.5 font-semibold text-[#0F172A] last:border-r-0"
                >
                  <SafeMathText text={header} />
                </th>
              ))}
            </tr>
          </thead>
        )}
        <tbody>
          {table.rows.map((row, rIdx) => (
            <tr
              key={`tr-${rIdx}`}
              className="border-b border-[#E2E8F0] last:border-b-0 odd:bg-white even:bg-[#F8FAFC]"
            >
              {row.map((cell, cIdx) => (
                <td
                  key={`td-${rIdx}-${cIdx}`}
                  className="border-r border-[#E2E8F0] px-3.5 py-2 text-[#1E293B] tabular-nums last:border-r-0"
                >
                  <SafeMathText text={cell} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export const QUESTION_TEXT_SIZE_CLASS: Record<FontSizePreference, string> = {
  sm: 'text-[14px] leading-relaxed',
  md: 'text-[16px] leading-[1.65]',
  lg: 'text-[18px] leading-[1.7]',
};

export const OPTION_TEXT_SIZE_CLASS: Record<FontSizePreference, string> = {
  sm: 'text-[13.5px] leading-snug',
  md: 'text-[15px] leading-relaxed',
  lg: 'text-[17px] leading-relaxed',
};
