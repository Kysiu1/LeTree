import { isValidBiomeId } from '../config/biomes';
import type { LeTreeState, SoundscapeId } from '../types/domain';
import { EXPERIENCE_PER_STUDY_HOUR, getLocalDateKey } from '../utils/format';
import type { DomainAction } from './actions';

function getActivityDateKey(value: string | undefined): string | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : getLocalDateKey(date);
}

function hasActivityOnDay(state: LeTreeState, dayKey: string): boolean {
  return (
    state.sessions.some(
      (session) =>
        session.durationMinutes > 0 && getActivityDateKey(session.startedAt) === dayKey,
    ) ||
    state.quests.some(
      (quest) =>
        quest.completed && getActivityDateKey(quest.completedAt) === dayKey,
    )
  );
}

function addLocalDays(dayKey: string, days: number): string {
  const [year, month, day] = dayKey.split('-').map(Number);
  return getLocalDateKey(new Date(year, month - 1, day + days));
}

function syncDailyProgress(state: LeTreeState, now: string): LeTreeState {
  const date = new Date(now);
  if (Number.isNaN(date.getTime())) return state;

  const todayKey = getLocalDateKey(date);
  if (state.lastDailyCheckDay >= todayKey) return state;

  let lastDailyCheckDay = state.lastDailyCheckDay;
  let streakDays = state.streakDays;
  let missedDays = state.missedDays;
  let experiencePoints = state.experiencePoints;
  let dayKey = addLocalDays(lastDailyCheckDay, 1);

  while (dayKey < todayKey) {
    if (hasActivityOnDay(state, dayKey)) {
      streakDays += 1;
      missedDays = 0;
    } else {
      missedDays += 1;
      const dailyLoss = Math.min(50, missedDays * 10);
      const streakDiscount = Math.min(7.5, Math.floor(streakDays / 7) * 2.5);
      experiencePoints = Math.max(0, experiencePoints - Math.max(2.5, dailyLoss - streakDiscount));
      streakDays = 0;
    }
    lastDailyCheckDay = dayKey;
    dayKey = addLocalDays(dayKey, 1);
  }

  if (hasActivityOnDay(state, todayKey)) {
    streakDays += 1;
    missedDays = 0;
    lastDailyCheckDay = todayKey;
  }

  if (
    lastDailyCheckDay === state.lastDailyCheckDay &&
    streakDays === state.streakDays &&
    missedDays === state.missedDays &&
    experiencePoints === state.experiencePoints
  ) {
    return state;
  }

  return { ...state, experiencePoints, streakDays, missedDays, lastDailyCheckDay };
}

export function domainReducer(state: LeTreeState, action: DomainAction): LeTreeState {
  switch (action.type) {
    case 'REPLACE_STATE':
      return { ...action.state, profileImage: action.state.profileImage ?? state.profileImage };

    case 'ADD_BRANCH':
      return {
        ...state,
        branches: [...state.branches, action.branch],
      };

    case 'DELETE_BRANCH': {
      // Remove target branch AND all its sub-branches and their orphaned records
      const removedIds = new Set<string>([action.branchId]);
      for (const b of state.branches) {
        if (b.parentId === action.branchId) removedIds.add(b.id);
      }
      return {
        ...state,
        branches: state.branches
          .filter((b) => !removedIds.has(b.id))
          .map((b) => ({
            ...b,
            synergyIds: (b.synergyIds ?? []).filter((id) => !removedIds.has(id)),
          })),
        sessions: state.sessions.filter((s) => !removedIds.has(s.branchId)),
        fruits: state.fruits.filter((f) => !removedIds.has(f.branchId)),
        quests: state.quests.filter((q) => !removedIds.has(q.branchId)),
        dailyGoal:
          state.dailyGoal &&
          state.quests.some(
            (q) => q.id === state.dailyGoal?.questId && removedIds.has(q.branchId),
          )
            ? null
            : state.dailyGoal,
      };
    }

    case 'UPDATE_BRANCH_NEXT_STEP':
      return {
        ...state,
        branches: state.branches.map((b) =>
          b.id === action.branchId ? { ...b, nextStepNote: action.nextStepNote } : b,
        ),
      };

    case 'UPDATE_PLANNED_REWARD':
      return {
        ...state,
        branches: state.branches.map((b) =>
          b.id === action.branchId
            ? {
                ...b,
                plannedRewards: { ...b.plannedRewards, [action.tier]: action.value },
              }
            : b,
        ),
      };

    case 'TOGGLE_SYNERGY': {
      const source = state.branches.find((b) => b.id === action.branchId);
      if (!source) return state;
      const has = source.synergyIds.includes(action.otherId);
      return {
        ...state,
        branches: state.branches.map((b) => {
          if (b.id === action.branchId) {
            return {
              ...b,
              synergyIds: has
                ? b.synergyIds.filter((i) => i !== action.otherId)
                : [...b.synergyIds, action.otherId],
            };
          }
          if (b.id === action.otherId) {
            return {
              ...b,
              synergyIds: has
                ? b.synergyIds.filter((i) => i !== action.branchId)
                : [...b.synergyIds, action.branchId],
            };
          }
          return b;
        }),
      };
    }

    case 'SIMULATE_DORMANCY':
      return {
        ...state,
        branches: state.branches.map((b) =>
          b.id === action.branchId ? { ...b, lastSessionAt: action.lastSessionAt } : b,
        ),
      };

    case 'ADD_STUDY_MINUTES': {
      const m = action.minutes;
      return {
        ...state,
        branches: state.branches.map((b) =>
          b.id === action.branchId
            ? {
                ...b,
                totalMinutes: b.totalMinutes + m,
                lastSessionAt: action.now,
                nextStepNote:
                  action.nextStep && action.nextStep.trim() ? action.nextStep.trim() : b.nextStepNote,
              }
            : b,
        ),
        experiencePoints: state.experiencePoints + (m / 60) * EXPERIENCE_PER_STUDY_HOUR,
        sessions: [
          {
            id: action.sessionId,
            branchId: action.branchId,
            startedAt: action.now,
            durationMinutes: m,
            mode: action.mode,
            note: action.note.trim(),
            nextStep: action.nextStep,
          },
          ...state.sessions,
        ],
        quests: state.quests.map((q) =>
          q.branchId === action.branchId && !q.completed && q.targetMinutes > 0
            ? {
                ...q,
                progressMinutes: Math.min(q.targetMinutes, (q.progressMinutes || 0) + m),
              }
            : q,
        ),
        fruits: action.newFruits.length > 0 ? [...action.newFruits, ...state.fruits] : state.fruits,
      };
    }

    case 'UPDATE_LATEST_SESSION_SUMMARY': {
      const sessions = state.sessions.map((s, idx) =>
        idx === 0 && s.branchId === action.branchId && action.note
          ? { ...s, note: action.note }
          : s,
      );
      const branches = action.nextStep
        ? state.branches.map((b) =>
            b.id === action.branchId ? { ...b, nextStepNote: action.nextStep } : b,
          )
        : state.branches;
      return { ...state, sessions, branches };
    }

    case 'SAVE_QUEST': {
      if (action.existingId) {
        return {
          ...state,
          quests: state.quests.map((q) =>
            q.id === action.existingId
              ? {
                  ...q,
                  branchId: action.branchId,
                  title: action.title,
                  description: action.description,
                  targetMinutes: action.targetMinutes,
                  bonusSparks: action.bonusSparks,
                  priority: action.priority,
                  rewardLabel: action.rewardLabel,
                }
              : q,
          ),
        };
      }
      return {
        ...state,
        quests: [
          {
            id: action.id,
            branchId: action.branchId,
            title: action.title,
            description: action.description,
            targetMinutes: action.targetMinutes,
            progressMinutes: 0,
            bonusSparks: action.bonusSparks,
            rewardLabel: action.rewardLabel,
            priority: action.priority,
            completed: false,
            createdAt: action.now,
          },
          ...state.quests,
        ],
      };
    }

    case 'TOGGLE_QUEST_COMPLETE': {
      const target = state.quests.find((q) => q.id === action.questId);
      if (!target) return state;
      const completing = !target.completed;
      return {
        ...state,
        quests: state.quests.map((q) =>
          q.id === action.questId
            ? { ...q, completed: completing, completedAt: completing ? action.now : undefined }
            : q,
        ),
        branches:
          completing && target.bonusSparks > 0
            ? state.branches.map((b) =>
                b.id === target.branchId
                  ? {
                      ...b,
                      totalMinutes: b.totalMinutes + target.bonusSparks,
                      lastSessionAt: action.now,
                    }
                  : b,
              )
            : state.branches,
      };
    }

    case 'DELETE_QUEST':
      return {
        ...state,
        quests: state.quests.filter((q) => q.id !== action.questId),
        dailyGoal: state.dailyGoal?.questId === action.questId ? null : state.dailyGoal,
      };

    case 'CLAIM_FRUIT':
      return {
        ...state,
        fruits: state.fruits.map((f) =>
          f.id === action.fruitId ? { ...f, status: 'claimed', resolvedAt: action.now } : f,
        ),
      };

    case 'BANK_FRUIT':
      return {
        ...state,
        fruits: state.fruits.map((f) =>
          f.id === action.fruitId ? { ...f, status: 'banked' } : f,
        ),
      };

    case 'MERGE_SMALL_FRUITS': {
      const ids = new Set(action.mergedIds);
      return {
        ...state,
        fruits: [
          action.goldFruit,
          ...state.fruits.map((f) => (ids.has(f.id) ? { ...f, status: 'merged' as const } : f)),
        ],
      };
    }

    case 'ACTIVATE_COSMETIC': {
      const item = state.cosmetics.find((c) => c.id === action.cosmeticId);
      if (!item) return state;
      const consumed = new Set(action.consumedFruitIds);
      const cosmetics = state.cosmetics.map((c) =>
        c.id === action.cosmeticId ? { ...c, unlocked: true } : c,
      );
      const fruits =
        consumed.size > 0
          ? state.fruits.map((f) => (consumed.has(f.id) ? { ...f, status: 'claimed' as const } : f))
          : state.fruits;
      let activeBiomeId = state.activeBiomeId;
      let activeSoundscapeId = state.activeSoundscapeId;
      let soundEnabled = state.soundEnabled;

      if (item.category === 'biome' && isValidBiomeId(item.id)) {
        activeBiomeId = item.id;
      }
      if (item.category === 'soundscape') {
        activeSoundscapeId = item.id as SoundscapeId;
        soundEnabled = true;
      }

      return { ...state, cosmetics, fruits, activeBiomeId, activeSoundscapeId, soundEnabled };
    }

    case 'SET_SOUND_ENABLED':
      return { ...state, soundEnabled: action.enabled };

    case 'SET_PROFILE_IMAGE':
      return { ...state, profileImage: action.profileImage };

    case 'SET_DAILY_GOAL':
      return { ...state, dailyGoal: action.dailyGoal };

    case 'SYNC_DAILY_PROGRESS':
      return syncDailyProgress(state, action.now);

    case 'SET_SOUNDSCAPE':
      return { ...state, activeSoundscapeId: action.soundscapeId };

    case 'SET_SUM_SUB_BRANCHES':
      return { ...state, sumSubBranches: action.value };

    case 'SET_LANGUAGE':
      return { ...state, language: action.language };

    default:
      return state;
  }
}
