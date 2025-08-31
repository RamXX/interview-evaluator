'use client';

import { Candidate, AppConfig } from '@/lib/types';
import { getCombinedFieldValue, formatFieldValue } from '@/lib/config-helper';

interface CandidateDetailsProps {
  candidate: Candidate;
  config: AppConfig;
  columns: string[];
}

export default function CandidateDetails({ candidate, config, columns }: CandidateDetailsProps) {
  // Get primary display value
  const primaryDisplay = config.primaryDisplayFields.length > 0
    ? getCombinedFieldValue(candidate.data, config.primaryDisplayFields[0])
    : Object.values(candidate.data)[0] || `Candidate ${candidate.id}`;

  // Group fields by whether they're in primary/secondary or other
  const primaryFieldSet = new Set(config.primaryDisplayFields);
  const secondaryFieldSet = new Set(config.secondaryDisplayFields);
  
  const primaryData = config.primaryDisplayFields
    .filter(field => !field.includes('+'))
    .map(field => ({ field, value: candidate.data[field] }))
    .filter(item => item.value);

  const secondaryData = config.secondaryDisplayFields
    .filter(field => !field.includes('+'))
    .map(field => ({ field, value: candidate.data[field] }))
    .filter(item => item.value);

  const otherData = columns
    .filter(col => !primaryFieldSet.has(col) && !secondaryFieldSet.has(col))
    .map(field => ({ field, value: candidate.data[field] }))
    .filter(item => item.value);

  return (
    <div className="bg-zinc-900 border border-zinc-700 rounded-lg p-6 space-y-4">
      <div className="flex justify-between items-start">
        <div>
          <h2 className="text-2xl font-bold text-yellow-400">
            {primaryDisplay}
          </h2>
          {config.primaryDisplayFields.slice(1, 3).map(field => {
            const value = getCombinedFieldValue(candidate.data, field);
            if (!value) return null;
            return (
              <p key={field} className="text-zinc-400 mt-1">
                {value}
              </p>
            );
          })}
        </div>
        <div className="text-right">
          <div className="text-sm text-zinc-400">Candidate #{candidate.id}</div>
        </div>
      </div>

      {secondaryData.length > 0 && (
        <div className="grid grid-cols-2 gap-4 text-sm">
          {secondaryData.map(({ field, value }) => (
            <div key={field}>
              <span className="text-zinc-500">{field}:</span>
              <span className="ml-2 text-zinc-300">{formatFieldValue(value, field)}</span>
            </div>
          ))}
        </div>
      )}

      {otherData.length > 0 && (
        <details className="text-sm">
          <summary className="cursor-pointer text-zinc-400 hover:text-zinc-300">
            Additional Information ({otherData.length} fields)
          </summary>
          <div className="mt-3 grid grid-cols-2 gap-3">
            {otherData.map(({ field, value }) => (
              <div key={field} className="break-words">
                <span className="text-zinc-500">{field}:</span>
                <span className="ml-2 text-zinc-300">
                  {formatFieldValue(value, field)}
                </span>
              </div>
            ))}
          </div>
        </details>
      )}
    </div>
  );
}