import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Toast } from './components/common/Toast';
import { AudioHudCard } from './components/hud/AudioHudCard';
import { QuestsHudCard } from './components/hud/QuestsHudCard';
import { StreakHudCard } from './components/hud/StreakHudCard';
import { TodayStudyHudCard } from './components/hud/TodayStudyHudCard';
import { TopNavBar } from './components/layout/TopNavBar';
import { DailyGoalModal } from './components/modals/DailyGoalModal';
import { NewBranchModal } from './components/modals/NewBranchModal';
import { OfflineModal } from './components/modals/OfflineModal';
import { QuestModal } from './components/modals/QuestModal';
import { SummaryModal } from './components/modals/SummaryModal';
import { BankTab } from './components/panel/BankTab';
import { BranchDetail } from './components/panel/BranchDetail';
import { BranchesTab } from './components/panel/BranchesTab';
import { OptionsTab } from './components/panel/OptionsTab';
import { QuestsTab } from './components/panel/QuestsTab';
import { SidePanel } from './components/panel/SidePanel';
import { SceneViewport, type SceneViewportHandle } from './components/scene/SceneViewport';
import { useFocusTimer } from './hooks/useFocusTimer';
import { useAppearance } from './hooks/useAppearance';
import { useToast } from './hooks/useToast';
import { getTranslations } from './i18n/translations';
import { audioEngine } from './services/audio';
import { BIOMES } from './config/biomes';
import { createDemoState, createEmptyState } from './services/seedData';
import { exportStateJson, normalizeState } from './services/storage';
import { useLeTreeStore } from './state/useLeTreeStore';
import type {
  BankSubTab,
  CosmeticItem,
  Fruit,
  InspectedNode,
  LabelMode,
  Language,
  NavTab,
  PanelTab,
  PlannedRewards,
  Quest,
  QuestFilter,
  QuestPriority,
  SessionMode,
  SoundscapeId,
  ZoomLevel,
} from './types/domain';
import { getEffectiveMinutes, syncFruitsForBranch } from './utils/branchMetrics';
import { daysAgoIso, formatExperience, formatShort, getLocalDateKey } from './utils/format';
import { genId } from './utils/random';

const SOUNDSCAPE_ORDER: readonly SoundscapeId[] = ['sound_cosmic', 'sound_drops', 'sound_resonance'];

type ActiveModal =
  | { type: 'newBranch'; parentId: string | null }
  | { type: 'offline'; branchId: string }
  | { type: 'quest'; presetBranchId: string | null; existingQuest: Quest | null; forDailyGoal?: boolean }
  | { type: 'dailyGoal' }
  | { type: 'summary'; branchId: string; minutes: number; newFruits: Fruit[] }
  | null;

export function App() {
  const { state, dispatch, derived, stateRef } = useLeTreeStore();
  const { settings: appearance, photo: photoBackground, hasCustomPhoto, lightTheme, error: appearanceError, updateSettings, selectPhoto, selectPreset, reset: resetAppearance } =
    useAppearance(
      BIOMES[state.activeBiomeId].uiAccent,
      BIOMES[state.activeBiomeId].uiAccentAlt,
      BIOMES[state.activeBiomeId].bgTop,
    );
  const { message: toastMessage, showToast } = useToast();
  const { focus, start: startFocusTimer, setMode: setFocusMode, togglePause, stop: stopFocusTimer } =
    useFocusTimer();

  const t = useMemo(() => getTranslations(state.language), [state.language]);
  const tRef = useRef(t);
  tRef.current = t;

  const sceneRef = useRef<SceneViewportHandle>(null);

  const [activeNav, setActiveNav] = useState<NavTab>('tree');
  const [bankSubTab, setBankSubTab] = useState<BankSubTab>('fruits');
  const [questFilter, setQuestFilter] = useState<QuestFilter>('active');
  const [questBranchFilter, setQuestBranchFilter] = useState('all');
  const [selectedBranchId, setSelectedBranchId] = useState<string | null>(null);
  const [viewingBranchDetail, setViewingBranchDetail] = useState(false);
  const [zoomLevel, setZoomLevel] = useState<ZoomLevel>('macro');
  const [labelMode, setLabelMode] = useState<LabelMode>('main');
  const [cleanTree, setCleanTree] = useState(false);
  const [audioVolume, setAudioVolume] = useState(() => {
    try {
      return Number(window.localStorage.getItem('letree.audio.volume')) || 35;
    } catch {
      return 35;
    }
  });
  const [inspectedNode, setInspectedNode] = useState<InspectedNode | null>(null);
  const [modal, setModal] = useState<ActiveModal>(null);

  const panelOpen = activeNav !== 'tree';
  const activePanelTab: PanelTab = activeNav === 'tree' ? 'branches' : activeNav;
  const todayKey = getLocalDateKey();
  const dailyGoalQuest =
    state.dailyGoal?.dayKey === todayKey
      ? state.quests.find(
          (quest) =>
            quest.id === state.dailyGoal?.questId && quest.targetMinutes > 0,
        ) ?? null
      : null;
  const hasRandomDailyGoalQuest = state.quests.some((quest) => !quest.completed && quest.targetMinutes > 0);

  // Escape key hierarchy: modal -> popover -> drawer -> zoom reset
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (modal) setModal(null);
      else if (inspectedNode) setInspectedNode(null);
      else if (cleanTree) setCleanTree(false);
      else if (panelOpen) setActiveNav('tree');
      else if (zoomLevel !== 'macro') {
        setZoomLevel('macro');
        sceneRef.current?.focus(null, 'macro');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [modal, inspectedNode, cleanTree, panelOpen, zoomLevel]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== 'f' || event.altKey || event.ctrlKey || event.metaKey) return;
      const target = event.target;
      if (target instanceof HTMLElement && (target.isContentEditable || /INPUT|TEXTAREA|SELECT/.test(target.tagName))) {
        return;
      }
      setCleanTree((value) => !value);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    dispatch({ type: 'SYNC_DAILY_PROGRESS', now: new Date().toISOString() });
  }, [dispatch, state.sessions, state.quests]);

  useEffect(() => {
    audioEngine.setVolume(audioVolume);
    try {
      window.localStorage.setItem('letree.audio.volume', String(audioVolume));
    } catch {
      // Audio remains usable if browser storage is unavailable.
    }
  }, [audioVolume]);

  useEffect(() => {
    let timerId: number;
    const scheduleNextDayCheck = () => {
      const nextDay = new Date();
      nextDay.setHours(24, 0, 0, 100);
      timerId = window.setTimeout(() => {
        dispatch({ type: 'SYNC_DAILY_PROGRESS', now: new Date().toISOString() });
        scheduleNextDayCheck();
      }, nextDay.getTime() - Date.now());
    };

    scheduleNextDayCheck();
    return () => window.clearTimeout(timerId);
  }, [dispatch]);

  const rendererSnapshot = useMemo(
    () => ({
      biomeId: state.activeBiomeId,
      photoBackground,
      photoDim: appearance.dim,
      photoBlur: appearance.blur,
      photoPositionX: appearance.photoPositionX,
      photoPositionY: appearance.photoPositionY,
      lightAppearance: lightTheme,
      sumSubBranches: state.sumSubBranches,
      branches: state.branches,
      sessionsByBranch: derived.sessionsByBranch,
      readyFruitsByBranch: derived.readyFruitsByBranch,
      activeQuestCountByBranch: derived.activeQuestCountByBranch,
      selectedBranchId,
      zoomLevel,
      labelMode,
      dormantLabel: t.scene.dormantShort,
    }),
    [
      state.activeBiomeId,
      photoBackground,
      appearance.dim,
      appearance.blur,
      appearance.photoPositionX,
      appearance.photoPositionY,
      lightTheme,
      state.sumSubBranches,
      state.branches,
      derived.sessionsByBranch,
      derived.readyFruitsByBranch,
      derived.activeQuestCountByBranch,
      selectedBranchId,
      zoomLevel,
      labelMode,
      t.scene.dormantShort,
    ],
  );

  const openBranchDetail = useCallback((branchId: string, shouldZoom = true) => {
    setSelectedBranchId(branchId);
    setViewingBranchDetail(true);
    setActiveNav('branches');
    if (shouldZoom) {
      setZoomLevel('meso');
      sceneRef.current?.focus(branchId, 'meso');
    }
  }, []);

  const addStudyMinutes = useCallback(
    (branchId: string, minutes: number, mode: SessionMode, note: string, nextStep?: string): Fruit[] => {
      const m = Math.max(1, Math.round(minutes));
      const cur = stateRef.current;
      const br = cur.branches.find((b) => b.id === branchId);
      if (!br) return [];

      const simulatedBranches = cur.branches.map((b) =>
        b.id === branchId ? { ...b, totalMinutes: b.totalMinutes + m } : b,
      );
      const root = br.parentId
        ? simulatedBranches.find((b) => b.id === br.parentId) ??
          simulatedBranches.find((b) => b.id === branchId)!
        : simulatedBranches.find((b) => b.id === branchId)!;
      const eff = getEffectiveMinutes(root, simulatedBranches, cur.sumSubBranches);
      const newFruits = syncFruitsForBranch(root, eff, cur.fruits, cur.language);

      dispatch({
        type: 'ADD_STUDY_MINUTES',
        branchId,
        minutes: m,
        mode,
        note,
        nextStep,
        now: new Date().toISOString(),
        sessionId: genId('ses'),
        newFruits,
      });

      if (cur.soundEnabled) {
        if (newFruits.length > 0) audioEngine.fruit();
        else audioEngine.pulse();
      }
      sceneRef.current?.triggerPulse(branchId, '#fde68a', false);
      showToast(tRef.current.toasts.sparksSaved(m));
      return newFruits;
    },
    [dispatch, showToast, stateRef],
  );

  const handleToggleQuestComplete = useCallback(
    (questId: string) => {
      const cur = stateRef.current;
      const q = cur.quests.find((x) => x.id === questId);
      if (!q) return;
      const completing = !q.completed;
      dispatch({ type: 'TOGGLE_QUEST_COMPLETE', questId, now: new Date().toISOString() });
      if (completing) {
        if (cur.soundEnabled) audioEngine.quest();
        sceneRef.current?.triggerPulse(q.branchId, '#7dd3fc', true);
        showToast(tRef.current.toasts.questDone(q.bonusSparks));
      }
    },
    [dispatch, showToast, stateRef],
  );

  const handleCreateBranch = useCallback(
    (payload: { parentId: string | null; title: string; description: string; colorHex: string }) => {
      const now = new Date().toISOString();
      const id = genId('br');
      dispatch({
        type: 'ADD_BRANCH',
        branch: {
          id,
          parentId: payload.parentId,
          title: payload.title,
          description: payload.description,
          colorHex: payload.colorHex,
          auraId: null,
          positionSeed: Math.floor(Math.random() * 999999),
          totalMinutes: 0,
          lastSessionAt: now,
          nextStepNote: '',
          synergyIds: [],
          plannedRewards: {},
          createdAt: now,
        },
      });
      setModal(null);
      openBranchDetail(id, true);
      showToast(tRef.current.toasts.planted(payload.title));
    },
    [dispatch, openBranchDetail, showToast],
  );

  const handleDeleteBranch = useCallback(
    (branchId: string) => {
      dispatch({ type: 'DELETE_BRANCH', branchId });
      setSelectedBranchId(null);
      setViewingBranchDetail(false);
      showToast(tRef.current.toasts.branchDeleted);
    },
    [dispatch, showToast],
  );

  const handleSaveQuest = useCallback(
    (payload: {
      existingId?: string;
      branchId: string;
      title: string;
      description: string;
      targetMinutes: number;
      bonusSparks: number;
      priority: QuestPriority;
      rewardLabel: string;
    }) => {
      const isDailyGoal = modal?.type === 'quest' && modal.forDailyGoal;
      if (isDailyGoal && payload.targetMinutes <= 0) {
        showToast(tRef.current.toasts.dailyGoalTimeRequired);
        return;
      }
      const questId = payload.existingId ?? genId('q');
      dispatch({
        type: 'SAVE_QUEST',
        ...payload,
        id: questId,
        now: new Date().toISOString(),
      });
      if (isDailyGoal) {
        dispatch({
          type: 'SET_DAILY_GOAL',
          dailyGoal: { dayKey: getLocalDateKey(), questId },
        });
      }
      setModal(null);
      showToast(
        isDailyGoal
          ? tRef.current.toasts.dailyGoalSet(payload.title)
          : payload.existingId
            ? tRef.current.toasts.questUpdated
            : tRef.current.toasts.questAdded,
      );
    },
    [dispatch, modal, showToast],
  );

  const handleDeleteQuest = useCallback(
    (questId: string) => {
      dispatch({ type: 'DELETE_QUEST', questId });
      showToast(tRef.current.toasts.questDeleted);
    },
    [dispatch, showToast],
  );

  const handleClaimFruit = useCallback(
    (fruitId: string) => {
      dispatch({ type: 'CLAIM_FRUIT', fruitId, now: new Date().toISOString() });
      if (stateRef.current.soundEnabled) audioEngine.fruit();
      setInspectedNode(null);
      showToast(tRef.current.toasts.fruitClaimed);
    },
    [dispatch, showToast, stateRef],
  );

  const handleBankFruit = useCallback(
    (fruitId: string) => {
      dispatch({ type: 'BANK_FRUIT', fruitId });
      setInspectedNode(null);
      showToast(tRef.current.toasts.fruitBanked);
    },
    [dispatch, showToast],
  );

  const handleMergeSmallFruits = useCallback(() => {
    const pool = derived.smallPool;
    if (pool.length < 3) return;
    const toMerge = pool.slice(0, 3);
    dispatch({
      type: 'MERGE_SMALL_FRUITS',
      mergedIds: toMerge.map((f) => f.id),
      goldFruit: {
        id: genId('fr_gold'),
        branchId: toMerge[0].branchId,
        tier: 'gold',
        milestoneMinutes: 1200,
        status: 'ready',
        rewardType: 'custom',
        label: tRef.current.fruits.mergedLabel,
        earnedAt: new Date().toISOString(),
      },
    });
    if (stateRef.current.soundEnabled) audioEngine.fruit();
    showToast(tRef.current.toasts.merged);
  }, [derived.smallPool, dispatch, showToast, stateRef]);

  const startSoundscape = useCallback(
    (id: SoundscapeId) => {
      audioEngine.start(id, () => {
        if (stateRef.current.soundEnabled && stateRef.current.activeSoundscapeId === id) {
          dispatch({ type: 'SET_SOUND_ENABLED', enabled: false });
        }
        showToast(tRef.current.hud.audioPlaybackError);
      });
    },
    [dispatch, showToast, stateRef],
  );

  const handleActivateCosmetic = useCallback(
    (item: CosmeticItem) => {
      let consumedIds: string[] = [];
      if (!item.unlocked) {
        if (derived.smallPool.length < item.costSmallFruits) {
          showToast(tRef.current.toasts.notEnoughFruits);
          return;
        }
        consumedIds = derived.smallPool.slice(0, item.costSmallFruits).map((f) => f.id);
      }
      dispatch({
        type: 'ACTIVATE_COSMETIC',
        cosmeticId: item.id,
        consumedFruitIds: consumedIds,
      });
      if (item.category === 'soundscape') {
        startSoundscape(item.id as SoundscapeId);
      }
      const label = (tRef.current.cosmetics as Record<string, string>)[item.id] ?? item.name;
      showToast(tRef.current.toasts.activated(label));
    },
    [derived.smallPool, dispatch, showToast, startSoundscape],
  );

  const handleToggleSound = useCallback(() => {
    const next = !stateRef.current.soundEnabled;
    dispatch({ type: 'SET_SOUND_ENABLED', enabled: next });
    if (next) startSoundscape(stateRef.current.activeSoundscapeId);
    else audioEngine.stop();
  }, [dispatch, startSoundscape, stateRef]);

  const handleSetSoundEnabled = useCallback(
    (enabled: boolean) => {
      dispatch({ type: 'SET_SOUND_ENABLED', enabled });
      if (enabled) startSoundscape(stateRef.current.activeSoundscapeId);
      else audioEngine.stop();
    },
    [dispatch, startSoundscape, stateRef],
  );

  const handleSetSoundscape = useCallback(
    (id: SoundscapeId) => {
      dispatch({ type: 'SET_SOUNDSCAPE', soundscapeId: id });
      if (stateRef.current.soundEnabled) startSoundscape(id);
    },
    [dispatch, startSoundscape, stateRef],
  );

  const handleCycleSoundscape = useCallback(
    (dir: -1 | 1) => {
      const idx = SOUNDSCAPE_ORDER.indexOf(stateRef.current.activeSoundscapeId);
      const next = SOUNDSCAPE_ORDER[(idx + dir + SOUNDSCAPE_ORDER.length) % SOUNDSCAPE_ORDER.length];
      handleSetSoundscape(next);
    },
    [handleSetSoundscape, stateRef],
  );

  const handleSetLanguage = useCallback(
    (language: Language) => {
      dispatch({ type: 'SET_LANGUAGE', language });
    },
    [dispatch],
  );

  const handleImportJson = useCallback(
    (file: File) => {
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = normalizeState(JSON.parse(String(reader.result)));
          if (parsed) {
            dispatch({ type: 'REPLACE_STATE', state: parsed });
            setSelectedBranchId(null);
            setViewingBranchDetail(false);
            showToast(tRef.current.toasts.imported);
          } else {
            showToast(tRef.current.toasts.importError);
          }
        } catch {
          showToast(tRef.current.toasts.importError);
        }
      };
      reader.readAsText(file);
    },
    [dispatch, showToast],
  );

  const handleFinishFocus = useCallback(() => {
    const result = stopFocusTimer();
    if (!result) return;
    const newFruits = addStudyMinutes(
      result.branchId,
      result.minutes,
      result.mode,
      tRef.current.branches.sessionFallback,
    );
    setModal({
      type: 'summary',
      branchId: result.branchId,
      minutes: result.minutes,
      newFruits,
    });
  }, [addStudyMinutes, stopFocusTimer]);

  const handleStartFocus = useCallback((branchId: string) => {
    setActiveNav('tree');
    setViewingBranchDetail(false);
    setCleanTree(false);
    startFocusTimer(branchId);
  }, [startFocusTimer]);

  const handleSetZoom = useCallback(
    (level: ZoomLevel) => {
      setZoomLevel(level);
      sceneRef.current?.focus(level === 'macro' ? null : selectedBranchId, level);
    },
    [selectedBranchId],
  );

  const handleResetView = useCallback(() => {
    setZoomLevel('macro');
    sceneRef.current?.focus(null, 'macro');
  }, []);

  const handleCycleLabelMode = useCallback(() => {
    setLabelMode((prev) => (prev === 'main' ? 'all' : prev === 'all' ? 'hidden' : 'main'));
  }, []);

  const handleSelectNav = useCallback((tab: NavTab) => {
    setActiveNav((prev) => {
      if (tab !== 'tree' && prev === tab) return 'tree';
      return tab;
    });
    if (tab === 'branches') setViewingBranchDetail(false);
  }, []);

  const handleSetProfileImage = useCallback(
    (profileImage: string) => {
      dispatch({ type: 'SET_PROFILE_IMAGE', profileImage });
      showToast(tRef.current.stats.profilePhotoSaved);
    },
    [dispatch, showToast],
  );

  const handleProfileImageError = useCallback(() => {
    showToast(tRef.current.stats.profilePhotoError);
  }, [showToast]);

  const handleSelectBackground = useCallback(
    async (file: File) => {
      await selectPhoto(file);
      showToast(tRef.current.options.photoSaved);
    },
    [selectPhoto, showToast],
  );

  const handleResetAppearance = useCallback(async () => {
    await resetAppearance();
    showToast(tRef.current.options.appearanceReset);
  }, [resetAppearance, showToast]);

  const handleExportTreePng = useCallback(async () => {
    try {
      const scene = sceneRef.current;
      if (!scene) throw new Error('Tree canvas is unavailable');
      const currentTranslations = tRef.current;
      const dateLocale = state.language === 'en' ? 'en-US' : 'pl-PL';
      await scene.exportPng({
        title: currentTranslations.options.treePngStatsTitle,
        date: new Date().toLocaleDateString(dateLocale, { year: 'numeric', month: 'long', day: 'numeric' }),
        metrics: [
          { label: currentTranslations.options.exportStudyTime, value: formatShort(derived.totalMinutes) },
          { label: currentTranslations.options.exportTodayStudy, value: formatShort(derived.todayTotalMinutes) },
          {
            label: currentTranslations.options.exportSessions,
            value: String(state.sessions.filter((session) => session.durationMinutes > 0).length),
          },
          { label: currentTranslations.options.exportBranches, value: String(state.branches.length) },
          {
            label: currentTranslations.options.exportQuests,
            value: String(state.quests.filter((quest) => quest.completed).length),
          },
          { label: currentTranslations.options.exportStreak, value: currentTranslations.stats.streakDays(state.streakDays) },
          { label: currentTranslations.options.exportFruits, value: String(state.fruits.length) },
          {
            label: currentTranslations.options.exportExperience,
            value: `${formatExperience(state.experiencePoints)} EXP`,
          },
        ],
      });
      showToast(tRef.current.options.treePngExported);
    } catch {
      showToast(tRef.current.options.treePngExportError);
    }
  }, [derived.todayTotalMinutes, derived.totalMinutes, showToast, state.branches.length, state.experiencePoints, state.fruits.length, state.language, state.quests, state.sessions, state.streakDays]);

  const handleOpenQuestModal = useCallback(
    (presetBranchId: string | null, existingQuest: Quest | null, forDailyGoal = false) => {
      if (stateRef.current.branches.length === 0) {
        showToast(tRef.current.toasts.plantFirst);
        return;
      }
      setModal({ type: 'quest', presetBranchId, existingQuest, forDailyGoal });
    },
    [showToast, stateRef],
  );

  const handleChooseRandomDailyGoal = useCallback(() => {
    const candidates = stateRef.current.quests.filter(
      (quest) => !quest.completed && quest.targetMinutes > 0,
    );
    if (candidates.length === 0) {
      showToast(tRef.current.hud.dailyGoalNoRandom);
      return;
    }

    const quest = candidates[Math.floor(Math.random() * candidates.length)];
    dispatch({
      type: 'SET_DAILY_GOAL',
      dailyGoal: { dayKey: getLocalDateKey(), questId: quest.id },
    });
    setModal(null);
    showToast(tRef.current.toasts.dailyGoalRandomSet(quest.title));
  }, [dispatch, showToast, stateRef]);

  const handleUpdateNextStep = useCallback(
    (branchId: string, value: string) => {
      dispatch({ type: 'UPDATE_BRANCH_NEXT_STEP', branchId, nextStepNote: value });
    },
    [dispatch],
  );

  const handleUpdatePlannedReward = useCallback(
    (branchId: string, tier: keyof PlannedRewards, value: string) => {
      dispatch({ type: 'UPDATE_PLANNED_REWARD', branchId, tier, value });
    },
    [dispatch],
  );

  const handleToggleSynergy = useCallback(
    (branchId: string, otherId: string) => {
      dispatch({ type: 'TOGGLE_SYNERGY', branchId, otherId });
    },
    [dispatch],
  );

  const handleTestAddMinutes = useCallback(
    (branchId: string, minutes: number, label: string) => {
      if (!branchId) return;
      addStudyMinutes(branchId, minutes, 'manual', `[Test] ${label}`);
    },
    [addStudyMinutes],
  );

  const handleTestDormancy = useCallback(
    (branchId: string) => {
      if (!branchId) return;
      dispatch({ type: 'SIMULATE_DORMANCY', branchId, lastSessionAt: daysAgoIso(15) });
      showToast(tRef.current.toasts.dormSim);
    },
    [dispatch, showToast],
  );

  const selectedBranch = selectedBranchId ? derived.branchById.get(selectedBranchId) ?? null : null;
  const focusBranchTitle = focus.branchId
    ? derived.branchById.get(focus.branchId)?.title ?? t.focus.fallbackTitle
    : t.focus.fallbackTitle;
  const offlineBranch = modal?.type === 'offline' ? derived.branchById.get(modal.branchId) ?? null : null;
  const summaryBranch = modal?.type === 'summary' ? derived.branchById.get(modal.branchId) ?? null : null;

  return (
    <div className="app-root">
      <TopNavBar
        t={t}
        language={state.language}
        activeNav={activeNav}
        totalMinutes={derived.totalMinutes}
        experiencePoints={state.experiencePoints}
        profileImage={state.profileImage}
        onSelectNav={handleSelectNav}
        onSetProfileImage={handleSetProfileImage}
        onProfileImageError={handleProfileImageError}
      />

      <div className="app-workspace">
        <SceneViewport
          ref={sceneRef}
          t={t}
          language={state.language}
          snapshot={rendererSnapshot}
          isEmpty={state.branches.length === 0}
          inspectedNode={inspectedNode}
          focus={focus}
          focusBranchTitle={focusBranchTitle}
          zoomLevel={zoomLevel}
          labelMode={labelMode}
          onSelectBranch={(id) => openBranchDetail(id, true)}
          onInspectNode={setInspectedNode}
          onClaimFruit={handleClaimFruit}
          onBankFruit={handleBankFruit}
          onPlantFirst={() => setModal({ type: 'newBranch', parentId: null })}
          onSetZoom={handleSetZoom}
          onResetView={handleResetView}
          onCycleLabelMode={handleCycleLabelMode}
          onZoomIn={() => sceneRef.current?.zoomBy(1.18)}
          onZoomOut={() => sceneRef.current?.zoomBy(0.84)}
          cleanTree={cleanTree}
          onToggleCleanTree={() => setCleanTree((value) => !value)}
          onSetFocusMode={setFocusMode}
          onToggleFocusPause={togglePause}
          onFinishFocus={handleFinishFocus}
        >
          {!panelOpen && !focus.active && !cleanTree && (
            <>
              <StreakHudCard
                t={t}
                streakDays={state.streakDays}
                sessions={state.sessions}
                quests={state.quests}
              />
              <QuestsHudCard
                t={t}
                quests={state.quests}
                onOpenQuests={() => setActiveNav('quests')}
                onAddQuest={() => handleOpenQuestModal(null, null)}
              />
              <AudioHudCard
                t={t}
                soundEnabled={state.soundEnabled}
                activeSoundscapeId={state.activeSoundscapeId}
                volumePercent={audioVolume}
                onSetVolume={setAudioVolume}
                onToggleSound={handleToggleSound}
                onCycleSoundscape={handleCycleSoundscape}
              />
              <TodayStudyHudCard
                t={t}
                totalMinutes={derived.todayTotalMinutes}
                segments={derived.todaySegments}
                dailyGoal={dailyGoalQuest}
                branches={state.branches}
                onOpenDailyGoal={() => setModal({ type: 'dailyGoal' })}
                onOpenBranch={(id) => openBranchDetail(id, true)}
                onStartSession={handleStartFocus}
              />
            </>
          )}
        </SceneViewport>

        <SidePanel
          t={t}
          open={panelOpen && !cleanTree}
          activeTab={activePanelTab}
          readyFruitsCount={derived.readyFruitsCount}
          activeQuestsCount={derived.activeQuestsCount}
          onClose={() => setActiveNav('tree')}
        >
          {activePanelTab === 'branches' &&
            (viewingBranchDetail && selectedBranch ? (
              <BranchDetail
                t={t}
                language={state.language}
                branch={selectedBranch}
                allBranches={state.branches}
                quests={state.quests}
                sessions={state.sessions}
                sumSubBranches={state.sumSubBranches}
                onBack={() => setViewingBranchDetail(false)}
                onUpdateNextStep={handleUpdateNextStep}
                onStartFocus={handleStartFocus}
                onOpenOffline={(branchId) => setModal({ type: 'offline', branchId })}
                onAddQuest={(branchId) => handleOpenQuestModal(branchId, null)}
                onEditQuest={(quest) => handleOpenQuestModal(quest.branchId, quest)}
                onToggleQuest={handleToggleQuestComplete}
                onDeleteQuest={handleDeleteQuest}
                onAddSubBranch={(parentId) => setModal({ type: 'newBranch', parentId })}
                onOpenBranch={(branchId) => openBranchDetail(branchId, true)}
                onToggleSynergy={handleToggleSynergy}
                onUpdatePlannedReward={handleUpdatePlannedReward}
                onDeleteBranch={handleDeleteBranch}
              />
            ) : (
              <BranchesTab
                t={t}
                branches={state.branches}
                fruits={state.fruits}
                quests={state.quests}
                sumSubBranches={state.sumSubBranches}
                onAddBranch={() => setModal({ type: 'newBranch', parentId: null })}
                onOpenBranch={(branchId) => openBranchDetail(branchId, true)}
              />
            ))}

          {activePanelTab === 'quests' && (
            <QuestsTab
              t={t}
              branches={state.branches}
              branchById={derived.branchById}
              quests={state.quests}
              filter={questFilter}
              branchFilter={questBranchFilter}
              onSetFilter={setQuestFilter}
              onSetBranchFilter={setQuestBranchFilter}
              onAddQuest={(preset) => handleOpenQuestModal(preset, null)}
              onEditQuest={(quest) => handleOpenQuestModal(quest.branchId, quest)}
              onToggleQuest={handleToggleQuestComplete}
              onDeleteQuest={handleDeleteQuest}
              onShowBranch={(branchId) => openBranchDetail(branchId, true)}
            />
          )}

          {activePanelTab === 'bank' && (
            <BankTab
              t={t}
              subTab={bankSubTab}
              fruits={state.fruits}
              smallPoolCount={derived.smallPool.length}
              cosmetics={state.cosmetics}
              activeBiomeId={state.activeBiomeId}
              activeSoundscapeId={state.activeSoundscapeId}
              onSetSubTab={setBankSubTab}
              onMergeSmallFruits={handleMergeSmallFruits}
              onClaimFruit={handleClaimFruit}
              onBankFruit={handleBankFruit}
              onActivateCosmetic={handleActivateCosmetic}
            />
          )}

          {activePanelTab === 'options' && (
            <OptionsTab
              t={t}
              language={state.language}
              soundEnabled={state.soundEnabled}
              activeSoundscapeId={state.activeSoundscapeId}
              sumSubBranches={state.sumSubBranches}
              branches={state.branches}
              appearance={appearance}
              backgroundImage={photoBackground}
              hasCustomPhoto={hasCustomPhoto}
              appearanceError={appearanceError}
              onUpdateAppearance={updateSettings}
              onSelectBackground={handleSelectBackground}
              onSelectPreset={selectPreset}
              onResetAppearance={handleResetAppearance}
              onSetLanguage={handleSetLanguage}
              onSetSoundEnabled={handleSetSoundEnabled}
              onSetSoundscape={handleSetSoundscape}
              onSetSumSubBranches={(value) => dispatch({ type: 'SET_SUM_SUB_BRANCHES', value })}
              onExportJson={() => {
                exportStateJson(stateRef.current);
                showToast(tRef.current.toasts.exported);
              }}
              onImportJson={handleImportJson}
              onExportTreePng={handleExportTreePng}
              onLoadDemo={() => {
                dispatch({ type: 'REPLACE_STATE', state: createDemoState() });
                setSelectedBranchId(null);
                setViewingBranchDetail(false);
                sceneRef.current?.focus(null, 'macro');
                showToast(tRef.current.toasts.demoLoaded);
              }}
              onClearTree={() => {
                dispatch({ type: 'REPLACE_STATE', state: createEmptyState() });
                setSelectedBranchId(null);
                setViewingBranchDetail(false);
                showToast(tRef.current.toasts.cleared);
              }}
              onTestAddMinutes={handleTestAddMinutes}
              onTestDormancy={handleTestDormancy}
            />
          )}
        </SidePanel>
      </div>

      {modal?.type === 'newBranch' && (
        <NewBranchModal
          t={t}
          parentId={modal.parentId}
          onClose={() => setModal(null)}
          onCreate={handleCreateBranch}
        />
      )}

      {modal?.type === 'dailyGoal' && (
        <DailyGoalModal
          t={t}
          hasRandomQuest={hasRandomDailyGoalQuest}
          onClose={() => setModal(null)}
          onCreateQuest={() => handleOpenQuestModal(null, null, true)}
          onRandomQuest={handleChooseRandomDailyGoal}
        />
      )}

      {modal?.type === 'offline' && offlineBranch && (
        <OfflineModal
          t={t}
          branch={offlineBranch}
          onClose={() => setModal(null)}
          onSave={(branchId, minutes, note) => {
            addStudyMinutes(branchId, minutes, 'manual', note);
            setModal(null);
          }}
        />
      )}

      {modal?.type === 'quest' && (
        <QuestModal
          t={t}
          branches={state.branches}
          presetBranchId={modal.presetBranchId}
          existingQuest={modal.existingQuest}
          onClose={() => setModal(null)}
          onSave={handleSaveQuest}
        />
      )}

      {modal?.type === 'summary' && summaryBranch && (
        <SummaryModal
          t={t}
          branch={summaryBranch}
          minutes={modal.minutes}
          newFruits={modal.newFruits}
          onClose={() => setModal(null)}
          onSave={(branchId, note, nextStep) => {
            dispatch({ type: 'UPDATE_LATEST_SESSION_SUMMARY', branchId, note, nextStep });
            setModal(null);
          }}
        />
      )}

      <Toast message={toastMessage} />
    </div>
  );
}
