import type {
  Branch,
  DailyGoal,
  Fruit,
  Language,
  LeTreeState,
  PlannedRewards,
  QuestPriority,
  SessionMode,
  SoundscapeId,
} from '../types/domain';

export type DomainAction =
  | { type: 'REPLACE_STATE'; state: LeTreeState }
  | {
      type: 'ADD_BRANCH';
      branch: Branch;
    }
  | { type: 'DELETE_BRANCH'; branchId: string }
  | { type: 'UPDATE_BRANCH_NEXT_STEP'; branchId: string; nextStepNote: string }
  | {
      type: 'UPDATE_PLANNED_REWARD';
      branchId: string;
      tier: keyof PlannedRewards;
      value: string;
    }
  | { type: 'TOGGLE_SYNERGY'; branchId: string; otherId: string }
  | { type: 'SIMULATE_DORMANCY'; branchId: string; lastSessionAt: string }
  | {
      type: 'ADD_STUDY_MINUTES';
      branchId: string;
      minutes: number;
      mode: SessionMode;
      note: string;
      nextStep?: string;
      now: string;
      sessionId: string;
      newFruits: Fruit[];
    }
  | { type: 'UPDATE_LATEST_SESSION_SUMMARY'; branchId: string; note: string; nextStep: string }
  | {
      type: 'SAVE_QUEST';
      existingId?: string;
      id: string;
      branchId: string;
      title: string;
      description: string;
      targetMinutes: number;
      bonusSparks: number;
      priority: QuestPriority;
      rewardLabel: string;
      now: string;
    }
  | { type: 'TOGGLE_QUEST_COMPLETE'; questId: string; now: string }
  | { type: 'DELETE_QUEST'; questId: string }
  | { type: 'CLAIM_FRUIT'; fruitId: string; now: string }
  | { type: 'BANK_FRUIT'; fruitId: string }
  | { type: 'MERGE_SMALL_FRUITS'; mergedIds: string[]; goldFruit: Fruit }
  | { type: 'ACTIVATE_COSMETIC'; cosmeticId: string; consumedFruitIds: string[] }
  | { type: 'SET_SOUND_ENABLED'; enabled: boolean }
  | { type: 'SET_PROFILE_IMAGE'; profileImage: string | null }
  | { type: 'SET_DAILY_GOAL'; dailyGoal: DailyGoal | null }
  | { type: 'SYNC_DAILY_PROGRESS'; now: string }
  | { type: 'SET_SOUNDSCAPE'; soundscapeId: SoundscapeId }
  | { type: 'SET_SUM_SUB_BRANCHES'; value: boolean }
  | { type: 'SET_LANGUAGE'; language: Language };
