import { Candidate, Question } from './types';

export function parseCSV(csvContent: string): { candidates: Candidate[]; columns: string[] } {
  const lines = csvContent.trim().split('\n');
  
  // Parse headers
  const headerLine = lines[0];
  const headers = parseCSVLine(headerLine).map(h => h.trim());
  
  // Parse data rows
  const candidates = lines.slice(1).map((line, index) => {
    const values = parseCSVLine(line);
    const data: Record<string, string> = {};
    
    headers.forEach((header, i) => {
      data[header] = values[i]?.trim() || '';
    });
    
    // Create searchable text from all fields
    const searchableText = Object.values(data).join(' ').toLowerCase();
    
    return {
      id: index + 1,
      data,
      searchableText,
    };
  });
  
  return { candidates, columns: headers };
}

function parseCSVLine(line: string): string[] {
  const values: string[] = [];
  let current = '';
  let inQuotes = false;
  
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    
    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        // Escaped quote
        current += '"';
        i++;
      } else {
        // Toggle quote state
        inQuotes = !inQuotes;
      }
    } else if (char === ',' && !inQuotes) {
      values.push(current);
      current = '';
    } else {
      current += char;
    }
  }
  
  // Add the last value
  values.push(current);
  
  return values;
}

export function parseQuestions(questionsContent: string, answersContent: string): Question[] {
  const questions: Question[] = [];
  
  // Try to parse questions from markdown format
  // Look for numbered questions with various formats
  const questionPatterns = [
    /\*\*(\d+)\.\s*(.+?)\*\*/g,  // **1. Question text**
    /^(\d+)\.\s*(.+)$/gm,         // 1. Question text
    /^Q(\d+):\s*(.+)$/gm,         // Q1: Question text
    /^##\s*Question\s*(\d+):\s*(.+)$/gm, // ## Question 1: text
  ];
  
  let matches: RegExpMatchArray[] = [];
  let pattern: RegExp | null = null;
  
  // Try each pattern until we find one that matches
  for (const p of questionPatterns) {
    const tempMatches = Array.from(questionsContent.matchAll(p));
    if (tempMatches.length > 0) {
      matches = tempMatches;
      pattern = p;
      break;
    }
  }
  
  // If no numbered questions found, treat each non-empty line as a question
  if (matches.length === 0) {
    const lines = questionsContent.split('\n')
      .map(line => line.trim())
      .filter(line => line.length > 0 && !line.startsWith('#'));
    
    matches = lines.map((line, index) => {
      const match = ['', String(index + 1), line];
      return match as RegExpMatchArray;
    });
  }
  
  // Try to detect categories
  const categoryMatches = questionsContent.match(/^##\s*(.+)$/gm) || [];
  const categories = categoryMatches.map(m => m.replace(/^##\s*/, '').trim());
  
  matches.forEach((match, index) => {
    const questionNum = parseInt(match[1]);
    const questionText = match[2].trim();
    
    // Parse expected answers from the answer guide if available
    let bestAnswers: string[] = [];
    let goodAnswers: string[] = [];
    let acceptableAnswers: string[] = [];
    
    if (answersContent) {
      const answerSection = extractAnswerSection(answersContent, questionNum);
      bestAnswers = extractAnswerPoints(answerSection, 'Best');
      goodAnswers = extractAnswerPoints(answerSection, 'Good');
      acceptableAnswers = extractAnswerPoints(answerSection, 'Acceptable');
    }
    
    // Determine category
    let category = 'General';
    if (categories.length > 0) {
      // Find the category that appears before this question
      const questionPosition = questionsContent.indexOf(match[0]);
      for (let i = categories.length - 1; i >= 0; i--) {
        const categoryPosition = questionsContent.indexOf(categoryMatches[i]);
        if (categoryPosition < questionPosition) {
          category = categories[i];
          break;
        }
      }
    }
    
    questions.push({
      id: questionNum,
      category,
      question: questionText,
      expectedAnswers: {
        best: bestAnswers,
        good: goodAnswers,
        acceptable: acceptableAnswers,
      },
    });
  });
  
  // Sort by ID to ensure correct order
  questions.sort((a, b) => a.id - b.id);
  
  return questions;
}

function extractAnswerSection(answersContent: string, questionNum: number): string {
  // Try different patterns to find the answer section
  const patterns = [
    `Question ${questionNum}:`,
    `Q${questionNum}:`,
    `Question ${questionNum}.`,
    `${questionNum}.`,
  ];
  
  let startIndex = -1;
  for (const pattern of patterns) {
    startIndex = answersContent.indexOf(pattern);
    if (startIndex !== -1) break;
  }
  
  if (startIndex === -1) return '';
  
  // Find the next question section
  let endIndex = answersContent.length;
  for (let nextNum = questionNum + 1; nextNum <= questionNum + 5; nextNum++) {
    for (const pattern of patterns) {
      const nextPattern = pattern.replace(String(questionNum), String(nextNum));
      const nextIndex = answersContent.indexOf(nextPattern, startIndex + 1);
      if (nextIndex !== -1 && nextIndex < endIndex) {
        endIndex = nextIndex;
      }
    }
  }
  
  return answersContent.substring(startIndex, endIndex);
}

function extractAnswerPoints(section: string, level: string): string[] {
  if (!section) return [];
  
  // Look for the answer level heading
  const patterns = [
    `### ${level} Answer`,
    `**${level} Answer**`,
    `${level} Answer:`,
    `${level}:`,
  ];
  
  let startIndex = -1;
  for (const pattern of patterns) {
    startIndex = section.toLowerCase().indexOf(pattern.toLowerCase());
    if (startIndex !== -1) break;
  }
  
  if (startIndex === -1) return [];
  
  // Find the next section
  const endPatterns = ['###', '**Best', '**Good', '**Acceptable', '\n\n##'];
  let endIndex = section.length;
  
  for (const pattern of endPatterns) {
    const idx = section.indexOf(pattern, startIndex + 10);
    if (idx !== -1 && idx < endIndex) {
      endIndex = idx;
    }
  }
  
  const content = section.substring(startIndex, endIndex);
  
  // Extract bullet points
  const points = content
    .split('\n')
    .filter(line => line.trim().match(/^[-*•]\s+/))
    .map(line => line.replace(/^[-*•]\s+/, '').trim())
    .filter(line => line.length > 0);
  
  return points;
}