'use client';

import { useState, useEffect, useCallback } from 'react';
import { Candidate, Question, CandidateEvaluation, AppState, QuestionEvaluation, AppConfig } from '@/lib/types';
import { parseCSV, parseQuestions } from '@/lib/data-parser';
import { generateConfig } from '@/lib/config-helper';
import { saveToLocalStorage, loadFromLocalStorage, exportToJSON, downloadJSON } from '@/lib/storage';
import CandidateSearch from '@/components/CandidateSearch';
import CandidateDetails from '@/components/CandidateDetails';
import QuestionEvaluator from '@/components/QuestionEvaluator';
import OverallEvaluation from '@/components/OverallEvaluation';

export default function Home() {
  const [state, setState] = useState<AppState>({
    candidates: [],
    candidateColumns: [],
    questions: [],
    evaluations: {},
    currentCandidateId: null,
    searchTerm: '',
    lastSaved: '',
    config: {
      appTitle: 'Interview Evaluator',
      primaryDisplayFields: [],
      secondaryDisplayFields: [],
      searchableFields: [],
    },
  });

  const [loading, setLoading] = useState(true);
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving' | 'error'>('saved');
  const [dataError, setDataError] = useState<string | null>(null);

  // Load initial data
  useEffect(() => {
    const loadData = async () => {
      try {
        // Try to load from localStorage first
        const savedState = loadFromLocalStorage();
        
        // Try to load config
        let userConfig: Partial<AppConfig> = {};
        try {
          const configResponse = await fetch('/config.json');
          if (configResponse.ok) {
            userConfig = await configResponse.json();
          }
        } catch (e) {
          console.log('No custom config found, using auto-detection');
        }
        
        // Load data files
        let candidates: Candidate[] = [];
        let columns: string[] = [];
        let questions: Question[] = [];
        
        // Try to load candidates CSV
        try {
          const csvResponse = await fetch('/candidates.csv');
          if (!csvResponse.ok) {
            // Try alternative filename
            const altResponse = await fetch('/cand.csv');
            if (altResponse.ok) {
              const csvText = await altResponse.text();
              const parsed = parseCSV(csvText);
              candidates = parsed.candidates;
              columns = parsed.columns;
            }
          } else {
            const csvText = await csvResponse.text();
            const parsed = parseCSV(csvText);
            candidates = parsed.candidates;
            columns = parsed.columns;
          }
        } catch (e) {
          setDataError('No candidate data file found. Please add candidates.csv or cand.csv to the public folder.');
        }
        
        // Try to load questions
        try {
          const questionsResponse = await fetch('/questions.md');
          let questionsText = '';
          let answersText = '';
          
          if (questionsResponse.ok) {
            questionsText = await questionsResponse.text();
          } else {
            // Try alternative filename
            const altResponse = await fetch('/questions.txt');
            if (altResponse.ok) {
              questionsText = await altResponse.text();
            }
          }
          
          // Try to load answer guide
          try {
            const answersResponse = await fetch('/answer-evaluation-guide.md');
            if (answersResponse.ok) {
              answersText = await answersResponse.text();
            } else {
              // Try alternative filenames
              const altResponse = await fetch('/answers.md');
              if (altResponse.ok) {
                answersText = await altResponse.text();
              }
            }
          } catch (e) {
            console.log('No answer guide found, questions will not have expected answers');
          }
          
          if (questionsText) {
            questions = parseQuestions(questionsText, answersText);
          }
        } catch (e) {
          console.log('No questions file found');
        }
        
        // Generate config if columns are available and no user config
        const config = columns.length > 0 
          ? { ...generateConfig(columns), ...userConfig }
          : state.config;

        setState(prevState => ({
          ...prevState,
          candidates,
          candidateColumns: columns,
          questions,
          config,
          ...(savedState || {}),
        }));

        setLoading(false);
      } catch (error) {
        console.error('Failed to load data:', error);
        setDataError('Failed to load data files. Please check the console for details.');
        setLoading(false);
      }
    };

    loadData();
  }, []);

  // Auto-save to localStorage
  useEffect(() => {
    if (!loading && state.currentCandidateId !== null) {
      setSaveStatus('saving');
      const timeoutId = setTimeout(() => {
        saveToLocalStorage(state);
        setSaveStatus('saved');
      }, 1000);

      return () => clearTimeout(timeoutId);
    }
  }, [state, loading]);

  const handleSelectCandidate = useCallback((candidate: Candidate) => {
    setState(prev => {
      const newState = {
        ...prev,
        currentCandidateId: candidate.id,
      };

      // Initialize evaluation if doesn't exist
      if (!newState.evaluations[candidate.id]) {
        newState.evaluations[candidate.id] = {
          candidateId: candidate.id,
          timestamp: new Date().toISOString(),
          questions: [],
          generalNotes: '',
          overallRating: 5,
          recommendation: 'maybe',
          strengths: [],
          concerns: [],
        };
      }

      return newState;
    });
  }, []);

  const handleQuestionUpdate = useCallback((evaluation: QuestionEvaluation) => {
    setState(prev => {
      if (!prev.currentCandidateId) return prev;

      const candidateEval = prev.evaluations[prev.currentCandidateId];
      const existingIndex = candidateEval.questions.findIndex(q => q.questionId === evaluation.questionId);

      const updatedQuestions = [...candidateEval.questions];
      if (existingIndex >= 0) {
        updatedQuestions[existingIndex] = evaluation;
      } else {
        updatedQuestions.push(evaluation);
      }

      return {
        ...prev,
        evaluations: {
          ...prev.evaluations,
          [prev.currentCandidateId]: {
            ...candidateEval,
            questions: updatedQuestions,
          },
        },
      };
    });
  }, []);

  const handleOverallUpdate = useCallback((updates: Partial<CandidateEvaluation>) => {
    setState(prev => {
      if (!prev.currentCandidateId) return prev;

      return {
        ...prev,
        evaluations: {
          ...prev.evaluations,
          [prev.currentCandidateId]: {
            ...prev.evaluations[prev.currentCandidateId],
            ...updates,
          },
        },
      };
    });
  }, []);

  const handleExport = () => {
    const jsonData = exportToJSON(state);
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    downloadJSON(jsonData, `candidate-evaluations-${timestamp}.json`);
  };

  const handleClearCurrent = () => {
    if (state.currentCandidateId && confirm('Clear evaluation for current candidate?')) {
      setState(prev => {
        const newEvaluations = { ...prev.evaluations };
        delete newEvaluations[prev.currentCandidateId!];
        return {
          ...prev,
          evaluations: newEvaluations,
        };
      });
    }
  };

  const handleResetData = () => {
    if (confirm('This will clear all saved evaluations and reload the page. Are you sure?')) {
      localStorage.removeItem('candidate-evaluator-state');
      window.location.reload();
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-950 text-zinc-100 flex items-center justify-center">
        <div className="text-yellow-400">Loading...</div>
      </div>
    );
  }

  if (dataError) {
    return (
      <div className="min-h-screen bg-zinc-950 text-zinc-100 flex items-center justify-center">
        <div className="max-w-2xl p-8 bg-zinc-900 border border-zinc-700 rounded-lg">
          <h2 className="text-xl font-bold text-yellow-400 mb-4">Setup Required</h2>
          <p className="text-zinc-300 mb-4">{dataError}</p>
          <div className="text-sm text-zinc-400 space-y-2">
            <p>Please add the following files to the public folder:</p>
            <ul className="list-disc list-inside ml-4">
              <li>candidates.csv or cand.csv - List of candidates</li>
              <li>questions.md or questions.txt - Interview questions</li>
              <li>answer-evaluation-guide.md or answers.md - Expected answers (optional)</li>
              <li>config.json - Display configuration (optional)</li>
            </ul>
          </div>
        </div>
      </div>
    );
  }

  const currentCandidate = state.candidates.find(c => c.id === state.currentCandidateId);
  const currentEvaluation = state.currentCandidateId ? state.evaluations[state.currentCandidateId] : null;

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      <header className="bg-zinc-900 border-b border-zinc-800 px-6 py-4">
        <div className="flex justify-between items-center">
          <h1 className="text-2xl font-bold text-yellow-400">{state.config.appTitle}</h1>
          <div className="flex items-center gap-4">
            <div className="text-sm text-zinc-500">
              {saveStatus === 'saving' && 'Saving...'}
              {saveStatus === 'saved' && state.lastSaved && `Last saved: ${new Date(state.lastSaved).toLocaleTimeString()}`}
              {saveStatus === 'error' && <span className="text-red-400">Save error</span>}
            </div>
            <button
              onClick={handleClearCurrent}
              disabled={!currentCandidate}
              className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 disabled:opacity-50 disabled:cursor-not-allowed rounded transition-colors"
            >
              Clear Current
            </button>
            <button
              onClick={handleResetData}
              className="px-4 py-2 bg-red-500/20 text-red-400 hover:bg-red-500/30 rounded transition-colors"
            >
              Reset Data
            </button>
            <button
              onClick={handleExport}
              className="px-4 py-2 bg-yellow-500/20 text-yellow-400 hover:bg-yellow-500/30 rounded transition-colors"
            >
              Export JSON
            </button>
          </div>
        </div>
      </header>

      <div className="p-6">
        {state.candidates.length > 0 ? (
          <>
            <CandidateSearch
              candidates={state.candidates}
              currentCandidateId={state.currentCandidateId}
              onSelectCandidate={handleSelectCandidate}
              searchTerm={state.searchTerm}
              onSearchChange={(term) => setState(prev => ({ ...prev, searchTerm: term }))}
              config={state.config}
            />

            {currentCandidate && currentEvaluation && (
              <div className="mt-6 space-y-6">
                <CandidateDetails 
                  candidate={currentCandidate} 
                  config={state.config}
                  columns={state.candidateColumns}
                />

                {state.questions.length > 0 && (
                  <div>
                    <h3 className="text-xl font-bold text-yellow-400 mb-4">Interview Questions</h3>
                    <div className="space-y-2">
                      {state.questions.map(question => (
                        <QuestionEvaluator
                          key={question.id}
                          question={question}
                          evaluation={currentEvaluation.questions.find(q => q.questionId === question.id)}
                          onUpdate={handleQuestionUpdate}
                        />
                      ))}
                    </div>
                  </div>
                )}

                <OverallEvaluation
                  evaluation={currentEvaluation}
                  onUpdate={handleOverallUpdate}
                />
              </div>
            )}

            {!currentCandidate && (
              <div className="mt-12 text-center text-zinc-500">
                Search and select a candidate to begin evaluation
              </div>
            )}
          </>
        ) : (
          <div className="text-center text-zinc-500 mt-12">
            No candidates loaded. Please add a candidates.csv file to the public folder.
          </div>
        )}
      </div>
    </div>
  );
}