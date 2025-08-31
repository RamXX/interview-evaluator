'use client';

import { CandidateEvaluation } from '@/lib/types';
import { useState, useEffect } from 'react';

interface OverallEvaluationProps {
  evaluation: CandidateEvaluation;
  onUpdate: (updates: Partial<CandidateEvaluation>) => void;
}

export default function OverallEvaluation({
  evaluation,
  onUpdate,
}: OverallEvaluationProps) {
  const [strengthInput, setStrengthInput] = useState('');
  const [concernInput, setConcernInput] = useState('');

  const addStrength = () => {
    if (strengthInput.trim()) {
      onUpdate({
        strengths: [...evaluation.strengths, strengthInput.trim()],
      });
      setStrengthInput('');
    }
  };

  const removeStrength = (index: number) => {
    onUpdate({
      strengths: evaluation.strengths.filter((_, i) => i !== index),
    });
  };

  const addConcern = () => {
    if (concernInput.trim()) {
      onUpdate({
        concerns: [...evaluation.concerns, concernInput.trim()],
      });
      setConcernInput('');
    }
  };

  const removeConcern = (index: number) => {
    onUpdate({
      concerns: evaluation.concerns.filter((_, i) => i !== index),
    });
  };

  const recommendationColors = {
    'strong-yes': 'bg-green-500/20 border-green-500 text-green-400',
    'yes': 'bg-emerald-500/20 border-emerald-500 text-emerald-400',
    'maybe': 'bg-yellow-500/20 border-yellow-500 text-yellow-400',
    'no': 'bg-orange-500/20 border-orange-500 text-orange-400',
    'strong-no': 'bg-red-500/20 border-red-500 text-red-400',
  };

  return (
    <div className="bg-zinc-900 border border-zinc-700 rounded-lg p-6 space-y-6">
      <h3 className="text-xl font-bold text-yellow-400">Overall Evaluation</h3>

      <div>
        <label className="block text-sm text-zinc-400 mb-2">Overall Rating (1-10)</label>
        <div className="flex items-center gap-4">
          <input
            type="range"
            min="1"
            max="10"
            value={evaluation.overallRating}
            onChange={(e) => onUpdate({ overallRating: parseInt(e.target.value) })}
            className="flex-1"
          />
          <span className="text-2xl font-bold text-yellow-400 w-12 text-center">
            {evaluation.overallRating}
          </span>
        </div>
      </div>

      <div>
        <label className="block text-sm text-zinc-400 mb-2">Recommendation</label>
        <div className="flex gap-2 flex-wrap">
          {(['strong-yes', 'yes', 'maybe', 'no', 'strong-no'] as const).map((rec) => (
            <button
              key={rec}
              onClick={() => onUpdate({ recommendation: rec })}
              className={`px-4 py-2 rounded border-2 transition-colors ${
                evaluation.recommendation === rec
                  ? recommendationColors[rec]
                  : 'bg-zinc-800 border-zinc-700 text-zinc-400 hover:bg-zinc-700'
              }`}
            >
              {rec.toUpperCase().replace('-', ' ')}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-6">
        <div>
          <label className="block text-sm text-zinc-400 mb-2">Strengths</label>
          <div className="space-y-2">
            {evaluation.strengths.map((strength, index) => (
              <div key={index} className="flex gap-2">
                <span className="flex-1 px-3 py-1 bg-green-500/10 border border-green-500/30 rounded text-sm text-green-400">
                  {strength}
                </span>
                <button
                  onClick={() => removeStrength(index)}
                  className="px-2 py-1 bg-red-500/20 text-red-400 rounded hover:bg-red-500/30"
                >
                  ×
                </button>
              </div>
            ))}
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Add strength..."
                value={strengthInput}
                onChange={(e) => setStrengthInput(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && addStrength()}
                className="flex-1 px-3 py-1 bg-zinc-800 border border-zinc-700 rounded text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-yellow-500/50"
              />
              <button
                onClick={addStrength}
                className="px-3 py-1 bg-green-500/20 text-green-400 rounded hover:bg-green-500/30"
              >
                +
              </button>
            </div>
          </div>
        </div>

        <div>
          <label className="block text-sm text-zinc-400 mb-2">Concerns</label>
          <div className="space-y-2">
            {evaluation.concerns.map((concern, index) => (
              <div key={index} className="flex gap-2">
                <span className="flex-1 px-3 py-1 bg-red-500/10 border border-red-500/30 rounded text-sm text-red-400">
                  {concern}
                </span>
                <button
                  onClick={() => removeConcern(index)}
                  className="px-2 py-1 bg-red-500/20 text-red-400 rounded hover:bg-red-500/30"
                >
                  ×
                </button>
              </div>
            ))}
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Add concern..."
                value={concernInput}
                onChange={(e) => setConcernInput(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && addConcern()}
                className="flex-1 px-3 py-1 bg-zinc-800 border border-zinc-700 rounded text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-yellow-500/50"
              />
              <button
                onClick={addConcern}
                className="px-3 py-1 bg-red-500/20 text-red-400 rounded hover:bg-red-500/30"
              >
                +
              </button>
            </div>
          </div>
        </div>
      </div>

      <div>
        <label className="block text-sm text-zinc-400 mb-2">General Notes</label>
        <textarea
          value={evaluation.generalNotes}
          onChange={(e) => onUpdate({ generalNotes: e.target.value })}
          rows={4}
          className="w-full px-3 py-2 bg-zinc-800 border border-zinc-700 rounded text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-yellow-500/50"
          placeholder="Enter your overall notes and observations about this candidate..."
        />
      </div>
    </div>
  );
}