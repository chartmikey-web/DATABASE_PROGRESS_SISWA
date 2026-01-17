export interface GameStats {
  gdpGrowth: number; // Percentage
  inflation: number; // Percentage
  debtToGdp: number; // Percentage
  publicSatisfaction: number; // Percentage 0-100
  budgetBalance: number; // In Billions (IDR Triliun equivalent)
}

export interface PolicyState {
  taxIncome: number; // 0-50%
  taxCorporate: number; // 0-50%
  spendingHealth: number; // Scale 1-100
  spendingEducation: number; // Scale 1-100
  spendingInfrastructure: number; // Scale 1-100
  spendingDefense: number; // Scale 1-100
}

export interface TurnHistory {
  year: number;
  stats: GameStats;
  event: string;
}

export interface SimulationResponse {
  headline: string;
  publicReaction: string;
  advisorAnalysis: string;
}
