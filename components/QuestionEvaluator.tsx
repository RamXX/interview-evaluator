'use client';

import { Question, QuestionEvaluation } from '@/lib/types';
import { useState, useEffect } from 'react';

interface QuestionEvaluatorProps {
  question: Question;
  evaluation: QuestionEvaluation | undefined;
  onUpdate: (evaluation: QuestionEvaluation) => void;
}

export default function QuestionEvaluator({
  question,
  evaluation,
  onUpdate,
}: QuestionEvaluatorProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [localEval, setLocalEval] = useState<QuestionEvaluation>(
    evaluation || {
      questionId: question.id,
      rating: 'not-asked',
      notes: '',
      keyPoints: [],
    }
  );
  const [keyPointInput, setKeyPointInput] = useState('');

  useEffect(() => {
    if (evaluation) {
      setLocalEval(evaluation);
    }
  }, [evaluation]);

  const handleUpdate = (updates: Partial<QuestionEvaluation>) => {
    const newEval = { ...localEval, ...updates };
    setLocalEval(newEval);
    onUpdate(newEval);
  };

  const addKeyPoint = () => {
    if (keyPointInput.trim()) {
      handleUpdate({
        keyPoints: [...localEval.keyPoints, keyPointInput.trim()],
      });
      setKeyPointInput('');
    }
  };

  const removeKeyPoint = (index: number) => {
    handleUpdate({
      keyPoints: localEval.keyPoints.filter((_, i) => i !== index),
    });
  };

  const ratingColors = {
    'best': 'bg-green-500/20 border-green-500/50 text-green-400',
    'good': 'bg-blue-500/20 border-blue-500/50 text-blue-400',
    'acceptable': 'bg-yellow-500/20 border-yellow-500/50 text-yellow-400',
    'poor': 'bg-red-500/20 border-red-500/50 text-red-400',
    'not-asked': 'bg-zinc-800 border-zinc-700 text-zinc-500',
  };

  return (
    <div className="border border-zinc-700 rounded-lg overflow-hidden">
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full px-4 py-3 bg-zinc-900 hover:bg-zinc-800 transition-colors flex justify-between items-center"
      >
        <div className="text-left">
          <div className="text-sm text-zinc-500">{question.category}</div>
          <div className="text-zinc-100 font-medium">Q{question.id}: {question.question.substring(0, 80)}...</div>
        </div>
        <div className="flex items-center gap-3">
          <span className={`px-3 py-1 rounded-full text-xs font-medium ${ratingColors[localEval.rating]}`}>
            {localEval.rating.replace('-', ' ').toUpperCase()}
          </span>
          <span className="text-zinc-400">{isExpanded ? '−' : '+'}</span>
        </div>
      </button>

      {isExpanded && (
        <div className="p-4 bg-zinc-900/50 space-y-4">
          <div className="text-zinc-300 text-sm p-3 bg-zinc-800 rounded">
            {question.question}
          </div>

          <div>
            <label className="block text-sm text-zinc-400 mb-2">Rating</label>
            <div className="flex gap-2">
              {(['best', 'good', 'acceptable', 'poor', 'not-asked'] as const).map((rating) => (
                <button
                  key={rating}
                  onClick={() => handleUpdate({ rating })}
                  className={`px-3 py-1 rounded border transition-colors ${
                    localEval.rating === rating
                      ? ratingColors[rating]
                      : 'bg-zinc-800 border-zinc-700 text-zinc-400 hover:bg-zinc-700'
                  }`}
                >
                  {rating.replace('-', ' ').toUpperCase()}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm text-zinc-400 mb-2">Key Points</label>
            <div className="space-y-2">
              {localEval.keyPoints.map((point, index) => (
                <div key={index} className="flex gap-2">
                  <span className="flex-1 px-3 py-1 bg-zinc-800 rounded text-sm text-zinc-300">
                    {point}
                  </span>
                  <button
                    onClick={() => removeKeyPoint(index)}
                    className="px-2 py-1 bg-red-500/20 text-red-400 rounded hover:bg-red-500/30"
                  >
                    ×
                  </button>
                </div>
              ))}
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Add key point..."
                  value={keyPointInput}
                  onChange={(e) => setKeyPointInput(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && addKeyPoint()}
                  className="flex-1 px-3 py-1 bg-zinc-800 border border-zinc-700 rounded text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-yellow-500/50"
                />
                <button
                  onClick={addKeyPoint}
                  className="px-3 py-1 bg-yellow-500/20 text-yellow-400 rounded hover:bg-yellow-500/30"
                >
                  Add
                </button>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-sm text-zinc-400 mb-2">Notes</label>
            <textarea
              value={localEval.notes}
              onChange={(e) => handleUpdate({ notes: e.target.value })}
              rows={3}
              className="w-full px-3 py-2 bg-zinc-800 border border-zinc-700 rounded text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-yellow-500/50"
              placeholder="Enter your notes about the candidate's response..."
            />
          </div>

          <details className="text-xs text-zinc-500">
            <summary className="cursor-pointer hover:text-zinc-400">Expected Answers Guide</summary>
            <div className="mt-2 space-y-2 p-3 bg-zinc-800 rounded">
              <div>
                <div className="font-semibold text-green-400">Best:</div>
                <ul className="list-disc list-inside ml-2">
                  {question.expectedAnswers.best.map((point, i) => (
                    <li key={i}>{point}</li>
                  ))}
                </ul>
              </div>
              <div>
                <div className="font-semibold text-blue-400">Good:</div>
                <ul className="list-disc list-inside ml-2">
                  {question.expectedAnswers.good.map((point, i) => (
                    <li key={i}>{point}</li>
                  ))}
                </ul>
              </div>
              <div>
                <div className="font-semibold text-yellow-400">Acceptable:</div>
                <ul className="list-disc list-inside ml-2">
                  {question.expectedAnswers.acceptable.map((point, i) => (
                    <li key={i}>{point}</li>
                  ))}
                </ul>
              </div>
            </div>
          </details>
        </div>
      )}
    </div>
  );
}