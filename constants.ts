import { GameStats, PolicyState } from './types';

export const INITIAL_YEAR = 2024;
export const MAX_YEARS = 5;

export const INITIAL_STATS: GameStats = {
  gdpGrowth: 5.0,
  inflation: 3.5,
  debtToGdp: 38.0,
  publicSatisfaction: 60.0,
  budgetBalance: 0,
};

export const INITIAL_POLICIES: PolicyState = {
  taxIncome: 15,
  taxCorporate: 22,
  spendingHealth: 50,
  spendingEducation: 50,
  spendingInfrastructure: 50,
  spendingDefense: 30,
};

export const THRESHOLDS = {
  LOSE_DEBT: 100,
  LOSE_SATISFACTION: 20,
  LOSE_INFLATION: 50,
};
