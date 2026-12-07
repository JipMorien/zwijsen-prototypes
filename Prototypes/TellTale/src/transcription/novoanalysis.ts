export interface NovoAnalysis {
  phrase: string;
  match: boolean;
  correct: boolean;
  score: {
    accuracy: number;
    velocity: number;
    fluency: number;
  };
  recognized: {
    word: string;
    correct: boolean;
    score: {
      accuracy: number;
    };
    phones: {
      recognized: {
        phone: string;
        confidence: {
          prob: number;
        };
      };
      correct: boolean;
    }[];
  }[];
}