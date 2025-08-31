'use client';

import { Candidate, AppConfig } from '@/lib/types';
import { getCombinedFieldValue } from '@/lib/config-helper';
import { useState, useMemo } from 'react';

interface CandidateSearchProps {
  candidates: Candidate[];
  currentCandidateId: number | null;
  onSelectCandidate: (candidate: Candidate) => void;
  searchTerm: string;
  onSearchChange: (term: string) => void;
  config: AppConfig;
}

export default function CandidateSearch({
  candidates,
  currentCandidateId,
  onSelectCandidate,
  searchTerm,
  onSearchChange,
  config,
}: CandidateSearchProps) {
  const [isOpen, setIsOpen] = useState(false);

  const filteredCandidates = useMemo(() => {
    if (!searchTerm) return [];
    const term = searchTerm.toLowerCase();
    return candidates.filter(c => c.searchableText.includes(term));
  }, [candidates, searchTerm]);

  const currentCandidate = candidates.find(c => c.id === currentCandidateId);

  const getDisplayName = (candidate: Candidate): string => {
    if (!candidate || !candidate.data) return `Candidate ${candidate?.id || 'Unknown'}`;
    
    if (config.primaryDisplayFields && config.primaryDisplayFields.length > 0) {
      const firstField = config.primaryDisplayFields[0];
      const value = getCombinedFieldValue(candidate.data, firstField);
      if (value) return value;
    }
    // Fallback to first available field
    const firstKey = Object.keys(candidate.data)[0];
    return candidate.data[firstKey] || `Candidate ${candidate.id}`;
  };

  return (
    <div className="relative">
      <div className="flex gap-2">
        <input
          type="text"
          placeholder="Search candidates..."
          value={searchTerm}
          onChange={(e) => onSearchChange(e.target.value)}
          onFocus={() => setIsOpen(true)}
          className="flex-1 px-4 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-yellow-500/50"
        />
        {currentCandidate && (
          <div className="px-4 py-2 bg-zinc-900 border border-yellow-500/30 rounded-lg text-yellow-400">
            #{currentCandidate.id}: {getDisplayName(currentCandidate)}
          </div>
        )}
      </div>

      {isOpen && searchTerm && (
        <div className="absolute z-50 w-full mt-2 bg-zinc-900 border border-zinc-700 rounded-lg shadow-xl max-h-96 overflow-y-auto">
          {filteredCandidates.length === 0 ? (
            <div className="px-4 py-3 text-zinc-500">No candidates found</div>
          ) : (
            filteredCandidates.map(candidate => (
              <button
                key={candidate.id}
                onClick={() => {
                  onSelectCandidate(candidate);
                  setIsOpen(false);
                  onSearchChange('');
                }}
                className={`w-full text-left px-4 py-3 hover:bg-zinc-800 transition-colors border-b border-zinc-800 last:border-0 ${
                  candidate.id === currentCandidateId ? 'bg-yellow-500/10' : ''
                }`}
              >
                <div className="flex justify-between items-start">
                  <div>
                    <div className="font-medium text-zinc-100">
                      #{candidate.id}: {getDisplayName(candidate)}
                    </div>
                    {config.primaryDisplayFields.slice(1).map(field => {
                      const value = getCombinedFieldValue(candidate.data, field);
                      if (!value) return null;
                      return (
                        <div key={field} className="text-sm text-zinc-400">
                          {value}
                        </div>
                      );
                    })}
                    {config.secondaryDisplayFields.length > 0 && (
                      <div className="text-xs text-zinc-500 mt-1">
                        {config.secondaryDisplayFields
                          .map(field => getCombinedFieldValue(candidate.data, field))
                          .filter(v => v)
                          .join(' • ')}
                      </div>
                    )}
                  </div>
                </div>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}