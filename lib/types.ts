export interface Candidate {
  id: number;
  data: Record<string, string>;
  searchableText: string;
}

export interface Question {
  id: number;
  category: string;
  question: string;
  expectedAnswers: {
    best: string[];
    good: string[];
    acceptable: string[];
  };
}

export interface CandidateEvaluation {
  candidateId: number;
  timestamp: string;
  questions: QuestionEvaluation[];
  generalNotes: string;
  overallRating: number;
  recommendation: 'strong-yes' | 'yes' | 'maybe' | 'no' | 'strong-no';
  strengths: string[];
  concerns: string[];
}

export interface QuestionEvaluation {
  questionId: number;
  rating: 'best' | 'good' | 'acceptable' | 'poor' | 'not-asked';
  notes: string;
  keyPoints: string[];
}

export interface AppState {
  candidates: Candidate[];
  candidateColumns: string[];
  questions: Question[];
  evaluations: Record<number, CandidateEvaluation>;
  currentCandidateId: number | null;
  searchTerm: string;
  lastSaved: string;
  config: AppConfig;
}

export interface AppConfig {
  appTitle: string;
  primaryDisplayFields: string[];
  secondaryDisplayFields: string[];
  searchableFields: string[];
}