export type Attempt = { passed: boolean };

export type Score = {
  correct: number;
  answered: number;
  accuracy: number;
};

export function scoreAttempts(attempts: Attempt[]): Score {
  const correct = attempts.filter((attempt) => attempt.passed).length;
  const answered = attempts.length;
  return {
    correct,
    answered,
    accuracy: answered === 0 ? 0 : Math.round((correct / answered) * 100),
  };
}
