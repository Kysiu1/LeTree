import { isValidBiomeId } from '../config/biomes';
import type { LeTreeState, SoundscapeId } from '../types/domain';
import type { DomainAction } from './actions';

export function domainReducer(state: LeTreeState, action: DomainAction): LeTreeState {
  switch (action.type) {
    case 'REPLACE_STATE':
      return action.state;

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
