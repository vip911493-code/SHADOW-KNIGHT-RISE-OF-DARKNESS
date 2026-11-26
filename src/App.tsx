import { useCallback, useEffect, useRef, useState } from 'react';
import { GameHud } from './components/GameHud';
import { HeroSelect } from './components/HeroSelect';
import { Overlays } from './components/Overlays';
import { SoundEngine } from './game/audio';
import { ChestRewardRoll } from './game/chest';
import { ShadowKnightEngine, ULT_TRANSFORM_DURATION_MS } from './game/engine';
import { CustomOptionId, CustomizeTab } from './game/customization';
import { GearSlot } from './game/gear';
import { DASH_MAX_CD_MS, HEROES, SKILL_MAX_CDS_MS } from './game/heroes';
import { BattleMapId, getBattleMapDef, getStoryMapForStage } from './game/maps';
import { createFreshMissionsState } from './game/missions';
import { SkillNodeId } from './game/skillTree';
import {
  GameMode,
  GameSettings,
  GameStatus,
  HeroDef,
  HudSnapshot,
  RunSummary,
  SaveData,
  ShopUpgradeKey,
  SkillSlot,
} from './game/types';
import { LegendaryWeaponId } from './game/weapons';

function makeInitialHud(hero: HeroDef): HudSnapshot {
  const initialMap = getBattleMapDef(getStoryMapForStage(1));
  return {
    heroId: hero.id,
    heroName: hero.name,
    heroColor: hero.color,
    skills: hero.skills,
    hp: hero.baseHp,
    maxHp: hero.baseHp,
    rage: 0,
    ultTimerMs: 0,
    ultMaxMs: ULT_TRANSFORM_DURATION_MS,
    gold: 0,
    upgrades: { damage: 0, health: 0, cooldown: 0 },
    stage: 1,
    maxStage: 5,
    mode: 'story',
    mapId: initialMap.id,
    mapName: initialMap.name,
    mapHazard: initialMap.hazardLabel,
    kills: 0,
    targetKills: 11,
    totalKills: 0,
    hits: 0,
    maxHits: 0,
    elapsedMs: 0,
    dashCdMs: 0,
    dashMaxCdMs: DASH_MAX_CD_MS,
    skillCdsMs: [0, 0, 0],
    skillMaxCdsMs: SKILL_MAX_CDS_MS,
    bossActive: false,
    bossIsEpic: false,
    bossName: 'Stone Brute',
    bossHp: 0,
    bossMaxHp: 4500,
    bossEnraged: false,
    stageBannerTimerMs: 0,
    itemsFound: 0,
    toastText: null,
    toastColor: '#ffffff',
  };
}

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<ShadowKnightEngine | null>(null);
  const soundRef = useRef<SoundEngine | null>(null);
  const feedbackTimerRef = useRef<number | null>(null);
  const gearFeedbackTimerRef = useRef<number | null>(null);
  const weaponFeedbackTimerRef = useRef<number | null>(null);
  const skillTreeFeedbackTimerRef = useRef<number | null>(null);
  const missionFeedbackTimerRef = useRef<number | null>(null);
  const customizeFeedbackTimerRef = useRef<number | null>(null);

  const [status, setStatus] = useState<GameStatus>('SELECT');
  const [selectedHero, setSelectedHero] = useState<HeroDef>(HEROES[0]);
  const [skillTreeHero, setSkillTreeHero] = useState<HeroDef>(HEROES[0]);
  const [customizeHero, setCustomizeHero] = useState<HeroDef>(HEROES[0]);
  const [hud, setHud] = useState<HudSnapshot>(() => makeInitialHud(HEROES[0]));
  const [chestRoll, setChestRoll] = useState<ChestRewardRoll | null>(null);
  const [chestFeedback, setChestFeedback] = useState<string | null>(null);
  const [runSummary, setRunSummary] = useState<RunSummary | null>(null);
  const [bestTimes, setBestTimes] = useState<Record<string, number | null>>({});
  const [saveData, setSaveData] = useState<SaveData>(() => ({
    bank: 0,
    gems: 0,
    unlockedIds: ['blood-fist', 'void-reaper'],
    bestStage: 0,
    bestEndlessStage: 0,
    mode: 'story',
    endlessMap: 'lava-world',
    settings: {
      sound: true,
      vibration: true,
      buttonSize: 1,
    },
    inventory: [],
    equipped: { w: null, a: null, r: null },
    ownedWeapons: [],
    equippedWeapon: null,
    skillTrees: {},
    missions: createFreshMissionsState(),
    customizations: {},
  }));
  const [unlockFeedback, setUnlockFeedback] = useState<string | null>(null);
  const [gearFeedback, setGearFeedback] = useState<string | null>(null);
  const [weaponFeedback, setWeaponFeedback] = useState<string | null>(null);
  const [skillTreeFeedback, setSkillTreeFeedback] = useState<string | null>(null);
  const [missionFeedback, setMissionFeedback] = useState<string | null>(null);
  const [customizeFeedback, setCustomizeFeedback] = useState<string | null>(null);
  const [muted, setMuted] = useState(false);
  const [showTouchControls, setShowTouchControls] = useState(false);
  const [hasTouch, setHasTouch] = useState(false);
  const [viewport, setViewport] = useState<{ w: number; h: number }>(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 960,
    h: typeof window !== 'undefined' ? window.innerHeight : 540,
  }));

  const statusRef = useRef<GameStatus>(status);
  const heroRef = useRef<HeroDef>(selectedHero);
  statusRef.current = status;
  heroRef.current = selectedHero;

  const isRotated = hasTouch && viewport.h > viewport.w;

  useEffect(() => {
    const touchCapable =
      typeof window !== 'undefined' &&
      ('ontouchstart' in window || navigator.maxTouchPoints > 0);
    setHasTouch(touchCapable);
    setShowTouchControls(touchCapable || window.innerWidth < 768);
    return () => {
      if (feedbackTimerRef.current !== null) {
        window.clearTimeout(feedbackTimerRef.current);
      }
      if (gearFeedbackTimerRef.current !== null) {
        window.clearTimeout(gearFeedbackTimerRef.current);
      }
      if (weaponFeedbackTimerRef.current !== null) {
        window.clearTimeout(weaponFeedbackTimerRef.current);
      }
      if (skillTreeFeedbackTimerRef.current !== null) {
        window.clearTimeout(skillTreeFeedbackTimerRef.current);
      }
      if (missionFeedbackTimerRef.current !== null) {
        window.clearTimeout(missionFeedbackTimerRef.current);
      }
      if (customizeFeedbackTimerRef.current !== null) {
        window.clearTimeout(customizeFeedbackTimerRef.current);
      }
    };
  }, []);

  const showFeedback = useCallback((msg: string) => {
    setUnlockFeedback(msg);
    if (feedbackTimerRef.current !== null) {
      window.clearTimeout(feedbackTimerRef.current);
    }
    feedbackTimerRef.current = window.setTimeout(() => {
      setUnlockFeedback(null);
      feedbackTimerRef.current = null;
    }, 2400);
  }, []);

  const showGearFeedback = useCallback((msg: string) => {
    setGearFeedback(msg);
    if (gearFeedbackTimerRef.current !== null) {
      window.clearTimeout(gearFeedbackTimerRef.current);
    }
    gearFeedbackTimerRef.current = window.setTimeout(() => {
      setGearFeedback(null);
      gearFeedbackTimerRef.current = null;
    }, 2400);
  }, []);

  const showWeaponFeedback = useCallback((msg: string) => {
    setWeaponFeedback(msg);
    if (weaponFeedbackTimerRef.current !== null) {
      window.clearTimeout(weaponFeedbackTimerRef.current);
    }
    weaponFeedbackTimerRef.current = window.setTimeout(() => {
      setWeaponFeedback(null);
      weaponFeedbackTimerRef.current = null;
    }, 2400);
  }, []);

  const showSkillTreeFeedback = useCallback((msg: string) => {
    setSkillTreeFeedback(msg);
    if (skillTreeFeedbackTimerRef.current !== null) {
      window.clearTimeout(skillTreeFeedbackTimerRef.current);
    }
    skillTreeFeedbackTimerRef.current = window.setTimeout(() => {
      setSkillTreeFeedback(null);
      skillTreeFeedbackTimerRef.current = null;
    }, 2600);
  }, []);

  const showMissionFeedback = useCallback((msg: string) => {
    setMissionFeedback(msg);
    if (missionFeedbackTimerRef.current !== null) {
      window.clearTimeout(missionFeedbackTimerRef.current);
    }
    missionFeedbackTimerRef.current = window.setTimeout(() => {
      setMissionFeedback(null);
      missionFeedbackTimerRef.current = null;
    }, 2400);
  }, []);

  const showCustomizeFeedback = useCallback((msg: string) => {
    setCustomizeFeedback(msg);
    if (customizeFeedbackTimerRef.current !== null) {
      window.clearTimeout(customizeFeedbackTimerRef.current);
    }
    customizeFeedbackTimerRef.current = window.setTimeout(() => {
      setCustomizeFeedback(null);
      customizeFeedbackTimerRef.current = null;
    }, 2400);
  }, []);

  const refreshBestTimes = useCallback((engine: ShadowKnightEngine) => {
    const map: Record<string, number | null> = {};
    for (const h of HEROES) {
      map[h.id] = engine.getBestTimeMs(h.id);
    }
    setBestTimes(map);
  }, []);

  const requestFullscreenLandscape = useCallback(() => {
    try {
      const doc = document as Document & {
        webkitFullscreenElement?: Element | null;
      };
      const el = document.documentElement as HTMLElement & {
        webkitRequestFullscreen?: () => Promise<void> | void;
      };
      if (!doc.fullscreenElement && !doc.webkitFullscreenElement) {
        if (el.requestFullscreen) {
          Promise.resolve(el.requestFullscreen({ navigationUI: 'hide' })).catch(() => {
            try {
              Promise.resolve(el.requestFullscreen()).catch(() => {});
            } catch {
              // ignore fullscreen rejection inside iframes
            }
          });
        } else if (el.webkitRequestFullscreen) {
          Promise.resolve(el.webkitRequestFullscreen()).catch(() => {});
        }
      }
      const orientation = screen.orientation as ScreenOrientation & {
        lock?: (orientation: string) => Promise<void>;
      };
      orientation?.lock?.('landscape')?.catch?.(() => {});
      const nav = navigator as Navigator & {
        wakeLock?: { request: (type: 'screen') => Promise<unknown> };
      };
      nav.wakeLock?.request?.('screen')?.catch?.(() => {});
    } catch {
      // ignore unsupported or iframe-restricted APIs
    }
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const sound = new SoundEngine(false);
    soundRef.current = sound;

    const engine = new ShadowKnightEngine(canvas, sound, {
      onHudUpdate: (snapshot) => setHud(snapshot),
      onChestOpen: (chest, snapshot) => {
        setChestRoll(chest);
        setChestFeedback(null);
        setHud(snapshot);
        setStatus('CHEST');
      },
      onShopOpen: (snapshot) => {
        setHud(snapshot);
        setSaveData(engine.getSaveData());
        setStatus('SHOP');
      },
      onRunEnd: (summary) => {
        setRunSummary(summary);
        setSaveData(engine.getSaveData());
        setStatus(summary.outcome);
        refreshBestTimes(engine);
      },
    });
    engineRef.current = engine;
    const loadedSave = engine.getSaveData();
    setSaveData(loadedSave);
    setMuted(!loadedSave.settings.sound);
    refreshBestTimes(engine);
    engine.startLoop();

    let orientTimerId: number | null = null;
    const syncViewport = () => {
      setViewport({ w: window.innerWidth, h: window.innerHeight });
      engine.handleResize();
    };
    const onOrientationChange = () => {
      syncViewport();
      if (orientTimerId !== null) window.clearTimeout(orientTimerId);
      orientTimerId = window.setTimeout(syncViewport, 200);
    };

    window.addEventListener('resize', syncViewport);
    window.addEventListener('orientationchange', onOrientationChange);
    document.addEventListener('fullscreenchange', syncViewport);
    document.addEventListener('webkitfullscreenchange', syncViewport);

    return () => {
      if (orientTimerId !== null) window.clearTimeout(orientTimerId);
      window.removeEventListener('resize', syncViewport);
      window.removeEventListener('orientationchange', onOrientationChange);
      document.removeEventListener('fullscreenchange', syncViewport);
      document.removeEventListener('webkitfullscreenchange', syncViewport);
      engine.stopLoop();
      engineRef.current = null;
    };
  }, [refreshBestTimes]);

  useEffect(() => {
    engineRef.current?.handleResize();
  }, [isRotated, viewport.w, viewport.h]);

  const handleFocusHero = useCallback((hero: HeroDef) => {
    setSelectedHero(hero);
    engineRef.current?.setPreviewHero(hero);
  }, []);

  const handleSelectOrUnlockHero = useCallback(
    (hero: HeroDef) => {
      const engine = engineRef.current;
      if (!engine) return;
      soundRef.current?.unlock();

      const currentSave = engine.getSaveData();
      if (!currentSave.unlockedIds.includes(hero.id)) {
        const result = engine.unlockHero(hero.id);
        setSaveData(result.save);
        setSelectedHero(hero);
        engine.setPreviewHero(hero);
        showFeedback(result.message);
        return;
      }

      setUnlockFeedback(null);
      setSelectedHero(hero);
      setRunSummary(null);
      setStatus('PLAYING');
      engine.startNewRun(hero);
    },
    [showFeedback]
  );

  const handleRestartRun = useCallback(() => {
    soundRef.current?.unlock();
    setRunSummary(null);
    setStatus('PLAYING');
    engineRef.current?.startNewRun(heroRef.current);
  }, []);

  const handlePauseGame = useCallback(() => {
    if (statusRef.current !== 'PLAYING') return;
    setStatus('PAUSED');
    engineRef.current?.setStatus('PAUSED');
  }, []);

  const handleResumeGame = useCallback(() => {
    if (statusRef.current !== 'PAUSED') return;
    soundRef.current?.unlock();
    setStatus('PLAYING');
    engineRef.current?.setStatus('PLAYING');
  }, []);

  const handleChooseHero = useCallback(() => {
    setRunSummary(null);
    if (engineRef.current) {
      setSaveData(engineRef.current.getSaveData());
    }
    setStatus('SELECT');
    engineRef.current?.setStatus('SELECT');
  }, []);

  const handleBuyUpgrade = useCallback((key: ShopUpgradeKey) => {
    soundRef.current?.unlock();
    engineRef.current?.buyUpgrade(key);
  }, []);

  const handleNextStage = useCallback(() => {
    if (statusRef.current !== 'SHOP') return;
    soundRef.current?.unlock();
    setStatus('PLAYING');
    engineRef.current?.proceedFromShop();
  }, []);

  const handleContinueVictory = useCallback(() => {
    if (statusRef.current !== 'VICTORY') return;
    soundRef.current?.unlock();
    const engine = engineRef.current;
    if (!engine) return;
    setRunSummary(null);
    engine.continueFromVictory();
  }, []);

  const handleOpenChest = useCallback(() => {
    soundRef.current?.unlock();
    const engine = engineRef.current;
    if (!engine) return;
    const res = engine.claimPendingChest();
    setSaveData(res.save);
    if (res.message) {
      setChestFeedback(res.message);
    }
  }, []);

  const handleProceedFromChest = useCallback(
    (action: 'continue' | 'replay' | 'menu') => {
      soundRef.current?.unlock();
      const engine = engineRef.current;
      if (!engine) return;
      const wasFinal = chestRoll?.isFinalStage ?? false;
      setChestRoll(null);
      setChestFeedback(null);
      if (action === 'menu') {
        engine.proceedFromChest('menu');
        setSaveData(engine.getSaveData());
        setStatus('SELECT');
        return;
      }
      if (wasFinal) {
        setStatus('PLAYING');
        engine.proceedFromChest(action);
        setSaveData(engine.getSaveData());
        return;
      }
      engine.proceedFromChest('continue');
      setSaveData(engine.getSaveData());
    },
    [chestRoll?.isFinalStage]
  );

  const handleToggleMute = useCallback(() => {
    soundRef.current?.unlock();
    setMuted((prev) => {
      const next = !prev;
      if (engineRef.current) {
        setSaveData(engineRef.current.updateSettings({ sound: !next }));
      } else {
        soundRef.current?.setMuted(next);
      }
      return next;
    });
  }, []);

  const handleSelectMode = useCallback((mode: GameMode) => {
    soundRef.current?.unlock();
    if (!engineRef.current) return;
    setSaveData(engineRef.current.setMode(mode));
  }, []);

  const handleSelectEndlessMap = useCallback((mapId: BattleMapId) => {
    soundRef.current?.unlock();
    if (!engineRef.current) return;
    setSaveData(engineRef.current.setEndlessMap(mapId));
  }, []);

  const handleOpenSettings = useCallback(() => {
    soundRef.current?.unlock();
    setStatus('SETTINGS');
  }, []);

  const handleCloseSettings = useCallback(() => {
    setStatus('SELECT');
  }, []);

  const handleUpdateSettings = useCallback((partial: Partial<GameSettings>) => {
    soundRef.current?.unlock();
    if (!engineRef.current) return;
    const nextSave = engineRef.current.updateSettings(partial);
    setSaveData(nextSave);
    setMuted(!nextSave.settings.sound);
  }, []);

  const handleOpenGear = useCallback(() => {
    soundRef.current?.unlock();
    if (gearFeedbackTimerRef.current !== null) {
      window.clearTimeout(gearFeedbackTimerRef.current);
      gearFeedbackTimerRef.current = null;
    }
    setGearFeedback(null);
    if (engineRef.current) {
      setSaveData(engineRef.current.getSaveData());
    }
    setStatus('GEAR');
  }, []);

  const handleCloseGear = useCallback(() => {
    if (gearFeedbackTimerRef.current !== null) {
      window.clearTimeout(gearFeedbackTimerRef.current);
      gearFeedbackTimerRef.current = null;
    }
    setGearFeedback(null);
    setStatus('SELECT');
  }, []);

  const handleEquipItem = useCallback(
    (index: number) => {
      soundRef.current?.unlock();
      const engine = engineRef.current;
      if (!engine) return;
      const res = engine.equipItem(index);
      setSaveData(res.save);
      if (res.message) showGearFeedback(res.message);
    },
    [showGearFeedback]
  );

  const handleUnequipSlot = useCallback(
    (slot: GearSlot) => {
      soundRef.current?.unlock();
      const engine = engineRef.current;
      if (!engine) return;
      const res = engine.unequipSlot(slot);
      setSaveData(res.save);
      if (res.message) showGearFeedback(res.message);
    },
    [showGearFeedback]
  );

  const handleSellItem = useCallback(
    (index: number) => {
      soundRef.current?.unlock();
      const engine = engineRef.current;
      if (!engine) return;
      const res = engine.sellItem(index);
      setSaveData(res.save);
      if (res.message) showGearFeedback(res.message);
    },
    [showGearFeedback]
  );

  const handleOpenWeapons = useCallback(() => {
    soundRef.current?.unlock();
    if (weaponFeedbackTimerRef.current !== null) {
      window.clearTimeout(weaponFeedbackTimerRef.current);
      weaponFeedbackTimerRef.current = null;
    }
    setWeaponFeedback(null);
    if (engineRef.current) {
      setSaveData(engineRef.current.getSaveData());
    }
    setStatus('WEAPONS');
  }, []);

  const handleCloseWeapons = useCallback(() => {
    if (weaponFeedbackTimerRef.current !== null) {
      window.clearTimeout(weaponFeedbackTimerRef.current);
      weaponFeedbackTimerRef.current = null;
    }
    setWeaponFeedback(null);
    setStatus('SELECT');
  }, []);

  const handleBuyOrEquipWeapon = useCallback(
    (id: LegendaryWeaponId) => {
      soundRef.current?.unlock();
      const engine = engineRef.current;
      if (!engine) return;
      const res = engine.buyOrEquipWeapon(id);
      setSaveData(res.save);
      if (res.message) showWeaponFeedback(res.message);
    },
    [showWeaponFeedback]
  );

  const handleOpenSkillTree = useCallback((hero: HeroDef) => {
    soundRef.current?.unlock();
    if (skillTreeFeedbackTimerRef.current !== null) {
      window.clearTimeout(skillTreeFeedbackTimerRef.current);
      skillTreeFeedbackTimerRef.current = null;
    }
    setSkillTreeFeedback(null);
    setSkillTreeHero(hero);
    if (engineRef.current) {
      setSaveData(engineRef.current.getSaveData());
    }
    setStatus('SKILL_TREE');
  }, []);

  const handleCloseSkillTree = useCallback(() => {
    if (skillTreeFeedbackTimerRef.current !== null) {
      window.clearTimeout(skillTreeFeedbackTimerRef.current);
      skillTreeFeedbackTimerRef.current = null;
    }
    setSkillTreeFeedback(null);
    setStatus('SELECT');
  }, []);

  const handleUnlockSkillNode = useCallback(
    (heroId: string, nodeId: SkillNodeId) => {
      soundRef.current?.unlock();
      const engine = engineRef.current;
      if (!engine) return;
      const res = engine.unlockSkillNode(heroId, nodeId);
      setSaveData(res.save);
      if (res.message) showSkillTreeFeedback(res.message);
    },
    [showSkillTreeFeedback]
  );

  const handleResetSkillTree = useCallback(
    (heroId: string) => {
      soundRef.current?.unlock();
      const engine = engineRef.current;
      if (!engine) return;
      const res = engine.resetSkillTree(heroId);
      setSaveData(res.save);
      if (res.message) showSkillTreeFeedback(res.message);
    },
    [showSkillTreeFeedback]
  );

  const handleOpenMissions = useCallback(() => {
    soundRef.current?.unlock();
    if (missionFeedbackTimerRef.current !== null) {
      window.clearTimeout(missionFeedbackTimerRef.current);
      missionFeedbackTimerRef.current = null;
    }
    setMissionFeedback(null);
    if (engineRef.current) {
      setSaveData(engineRef.current.refreshMissionsIfNeeded());
    }
    setStatus('MISSIONS');
  }, []);

  const handleCloseMissions = useCallback(() => {
    if (missionFeedbackTimerRef.current !== null) {
      window.clearTimeout(missionFeedbackTimerRef.current);
      missionFeedbackTimerRef.current = null;
    }
    setMissionFeedback(null);
    setStatus('SELECT');
  }, []);

  const handleRefreshMissions = useCallback(() => {
    if (!engineRef.current) return;
    setSaveData(engineRef.current.refreshMissionsIfNeeded());
  }, []);

  const handleClaimMission = useCallback(
    (tab: 'daily' | 'weekly', missionId: string) => {
      soundRef.current?.unlock();
      const engine = engineRef.current;
      if (!engine) return;
      const res = engine.claimMission(tab, missionId);
      setSaveData(res.save);
      if (res.message) showMissionFeedback(res.message);
    },
    [showMissionFeedback]
  );

  const handleOpenCustomize = useCallback((hero: HeroDef) => {
    soundRef.current?.unlock();
    if (customizeFeedbackTimerRef.current !== null) {
      window.clearTimeout(customizeFeedbackTimerRef.current);
      customizeFeedbackTimerRef.current = null;
    }
    setCustomizeFeedback(null);
    setCustomizeHero(hero);
    if (engineRef.current) {
      setSaveData(engineRef.current.getSaveData());
    }
    setStatus('CUSTOMIZE');
  }, []);

  const handleCloseCustomize = useCallback(() => {
    if (customizeFeedbackTimerRef.current !== null) {
      window.clearTimeout(customizeFeedbackTimerRef.current);
      customizeFeedbackTimerRef.current = null;
    }
    setCustomizeFeedback(null);
    setStatus('SELECT');
  }, []);

  const handleUnlockOrEquipCustom = useCallback(
    (heroId: string, category: CustomizeTab, optionId: CustomOptionId) => {
      soundRef.current?.unlock();
      const engine = engineRef.current;
      if (!engine) return;
      const res = engine.unlockOrEquipCustom(heroId, category, optionId);
      setSaveData(res.save);
      if (res.message) showCustomizeFeedback(res.message);
    },
    [showCustomizeFeedback]
  );

  const handleResetProgress = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    const resetSave = engine.resetProgress();
    setSaveData(resetSave);
    setSelectedHero(HEROES[0]);
    setSkillTreeHero(HEROES[0]);
    setCustomizeHero(HEROES[0]);
    engine.setPreviewHero(HEROES[0]);
    refreshBestTimes(engine);
    setGearFeedback(null);
    setWeaponFeedback(null);
    setSkillTreeFeedback(null);
    setMissionFeedback(null);
    setCustomizeFeedback(null);
    showFeedback('Progress reset');
  }, [refreshBestTimes, showFeedback]);

  useEffect(() => {
    const heldKeys = new Set<string>();

    const onKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      const currentStatus = statusRef.current;

      if (key === 'escape' && currentStatus === 'SETTINGS') {
        e.preventDefault();
        handleCloseSettings();
        return;
      }

      if (key === 'escape' && currentStatus === 'GEAR') {
        e.preventDefault();
        handleCloseGear();
        return;
      }

      if (key === 'escape' && currentStatus === 'WEAPONS') {
        e.preventDefault();
        handleCloseWeapons();
        return;
      }

      if (key === 'escape' && currentStatus === 'SKILL_TREE') {
        e.preventDefault();
        handleCloseSkillTree();
        return;
      }

      if (key === 'escape' && currentStatus === 'MISSIONS') {
        e.preventDefault();
        handleCloseMissions();
        return;
      }

      if (key === 'escape' && currentStatus === 'CUSTOMIZE') {
        e.preventDefault();
        handleCloseCustomize();
        return;
      }

      if (key === 'escape' || key === 'p') {
        if (currentStatus === 'PLAYING') {
          e.preventDefault();
          handlePauseGame();
          return;
        }
        if (currentStatus === 'PAUSED') {
          e.preventDefault();
          handleResumeGame();
          return;
        }
      }

      if (currentStatus === 'SELECT') {
        if (/^[1-9]$/.test(key)) {
          const hero = HEROES[Number(key) - 1];
          if (hero) {
            e.preventDefault();
            handleSelectOrUnlockHero(hero);
          }
          return;
        }
        if (key === 'arrowleft' || key === 'a') {
          e.preventDefault();
          const idx = HEROES.findIndex((h) => h.id === heroRef.current.id);
          const next = HEROES[(idx - 1 + HEROES.length) % HEROES.length];
          handleFocusHero(next);
          return;
        }
        if (key === 'arrowright' || key === 'd') {
          e.preventDefault();
          const idx = HEROES.findIndex((h) => h.id === heroRef.current.id);
          const next = HEROES[(idx + 1) % HEROES.length];
          handleFocusHero(next);
          return;
        }
        if (key === 'enter' || key === ' ') {
          e.preventDefault();
          handleSelectOrUnlockHero(heroRef.current);
          return;
        }
      }

      if (currentStatus === 'SHOP' && key === 'enter') {
        e.preventDefault();
        handleNextStage();
        return;
      }

      if (currentStatus === 'VICTORY' && key === 'enter') {
        e.preventDefault();
        handleContinueVictory();
        return;
      }

      if (currentStatus === 'GAME_OVER' && key === 'enter') {
        e.preventDefault();
        handleRestartRun();
        return;
      }

      if (currentStatus !== 'PLAYING') return;

      const engine = engineRef.current;
      if (!engine) return;
      soundRef.current?.unlock();

      const isRepeat = heldKeys.has(key);
      heldKeys.add(key);

      if (key === 'arrowleft' || key === 'a') {
        engine.setMoveLeft(true);
      } else if (key === 'arrowright' || key === 'd') {
        engine.setMoveRight(true);
      } else if (key === 'arrowup' || key === 'w' || key === ' ' || key === 'k') {
        e.preventDefault();
        engine.setJump(true, !isRepeat);
      } else if (key === 'j') {
        engine.setAttackHeld(true, !isRepeat);
      } else if ((key === 'shift' || key === 'l') && !isRepeat) {
        engine.triggerDash();
      } else if ((key === 'u' || key === '1') && !isRepeat) {
        engine.triggerSkill('1');
      } else if ((key === 'i' || key === '2') && !isRepeat) {
        engine.triggerSkill('2');
      } else if ((key === 'o' || key === '3') && !isRepeat) {
        engine.triggerSkill('3');
      } else if (key === 'm' && !isRepeat) {
        engine.triggerUlt();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      heldKeys.delete(key);
      const engine = engineRef.current;
      if (!engine) return;

      if (key === 'arrowleft' || key === 'a') {
        engine.setMoveLeft(heldKeys.has('arrowleft') || heldKeys.has('a'));
      } else if (key === 'arrowright' || key === 'd') {
        engine.setMoveRight(heldKeys.has('arrowright') || heldKeys.has('d'));
      } else if (key === 'arrowup' || key === 'w' || key === ' ' || key === 'k') {
        const stillJump =
          heldKeys.has('arrowup') ||
          heldKeys.has('w') ||
          heldKeys.has(' ') ||
          heldKeys.has('k');
        engine.setJump(stillJump, false);
      } else if (key === 'j') {
        engine.setAttackHeld(false, false);
      }
    };

    const onBlur = () => {
      heldKeys.clear();
      engineRef.current?.clearHeldInputs();
    };

    const onTouchStart = () => {
      setHasTouch(true);
      setShowTouchControls(true);
    };

    const onPointerUp = (e: PointerEvent) => {
      if (e.pointerType === 'touch') {
        requestFullscreenLandscape();
      }
    };

    const onVisibilityChange = () => {
      if (document.hidden && statusRef.current === 'PLAYING') {
        handlePauseGame();
      }
    };

    const onContextMenu = (e: MouseEvent) => {
      e.preventDefault();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    document.addEventListener('visibilitychange', onVisibilityChange);
    document.addEventListener('contextmenu', onContextMenu);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('pointerup', onPointerUp);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      document.removeEventListener('contextmenu', onContextMenu);
    };
  }, [
    handleCloseCustomize,
    handleCloseGear,
    handleCloseMissions,
    handleCloseSettings,
    handleCloseSkillTree,
    handleCloseWeapons,
    handleContinueVictory,
    handleFocusHero,
    handleNextStage,
    handlePauseGame,
    handleRestartRun,
    handleResumeGame,
    handleSelectOrUnlockHero,
    requestFullscreenLandscape,
  ]);

  const handleCanvasPointerDown = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    if (statusRef.current !== 'PLAYING') return;
    if (e.pointerType === 'touch') {
      setShowTouchControls(true);
      return;
    }
    soundRef.current?.unlock();
    engineRef.current?.setAttackHeld(true, true);
  }, []);

  const handleCanvasPointerUp = useCallback(() => {
    engineRef.current?.setAttackHeld(false, false);
  }, []);

  const handleTriggerSkill = useCallback((slot: SkillSlot) => {
    soundRef.current?.unlock();
    engineRef.current?.triggerSkill(slot);
  }, []);

  const handleTriggerDash = useCallback(() => {
    soundRef.current?.unlock();
    engineRef.current?.triggerDash();
  }, []);

  const handleTriggerUlt = useCallback(() => {
    soundRef.current?.unlock();
    engineRef.current?.triggerUlt();
  }, []);

  return (
    <main className="relative h-full w-full overflow-hidden bg-[#000000]">
      <div
        className={
          isRotated
            ? 'fixed top-0 overflow-hidden bg-[#050508]'
            : 'relative h-full w-full overflow-hidden bg-[#050508]'
        }
        style={
          isRotated
            ? {
                left: `${viewport.w}px`,
                width: `${viewport.h}px`,
                height: `${viewport.w}px`,
                transformOrigin: '0 0',
                transform: 'rotate(90deg)',
              }
            : undefined
        }
      >
        <canvas
          ref={canvasRef}
          onPointerDown={handleCanvasPointerDown}
          onPointerUp={handleCanvasPointerUp}
          onPointerCancel={handleCanvasPointerUp}
          className="block h-full w-full"
        />

        {status === 'SELECT' && (
          <HeroSelect
            selectedHero={selectedHero}
            saveData={saveData}
            bestTimes={bestTimes}
            unlockFeedback={unlockFeedback}
            muted={muted}
            showTouchHint={hasTouch}
            onFocusHero={handleFocusHero}
            onSelectOrUnlockHero={handleSelectOrUnlockHero}
            onSelectMode={handleSelectMode}
            onSelectEndlessMap={handleSelectEndlessMap}
            onOpenGear={handleOpenGear}
            onOpenWeapons={handleOpenWeapons}
            onOpenMissions={handleOpenMissions}
            onOpenSkillTree={handleOpenSkillTree}
            onOpenCustomize={handleOpenCustomize}
            onOpenSettings={handleOpenSettings}
            onToggleMute={handleToggleMute}
          />
        )}

        {status === 'PLAYING' && (
          <GameHud
            hud={hud}
            muted={muted}
            showTouchControls={showTouchControls}
            rotated={isRotated}
            buttonSize={saveData.settings.buttonSize}
            onToggleMute={handleToggleMute}
            onPause={handlePauseGame}
            onTriggerSkill={handleTriggerSkill}
            onTriggerDash={handleTriggerDash}
            onTriggerUlt={handleTriggerUlt}
            onTouchJoystick={(dx, dy) => {
              soundRef.current?.unlock();
              engineRef.current?.setJoystick(dx, dy);
            }}
            onTouchJump={(held, justPressed) => {
              soundRef.current?.unlock();
              engineRef.current?.setJump(held, justPressed);
            }}
            onTouchAttack={(held, justPressed) => {
              soundRef.current?.unlock();
              engineRef.current?.setAttackHeld(held, justPressed);
            }}
          />
        )}

        <Overlays
          status={status}
          heroColor={selectedHero.color}
          skillTreeHero={skillTreeHero}
          customizeHero={customizeHero}
          hud={hud}
          chestRoll={chestRoll}
          chestFeedback={chestFeedback}
          runSummary={runSummary}
          saveData={saveData}
          gearFeedback={gearFeedback}
          weaponFeedback={weaponFeedback}
          skillTreeFeedback={skillTreeFeedback}
          missionFeedback={missionFeedback}
          customizeFeedback={customizeFeedback}
          settings={saveData.settings}
          onUpdateSettings={handleUpdateSettings}
          onResetProgress={handleResetProgress}
          onCloseSettings={handleCloseSettings}
          onEquipItem={handleEquipItem}
          onUnequipSlot={handleUnequipSlot}
          onSellItem={handleSellItem}
          onCloseGear={handleCloseGear}
          onBuyOrEquipWeapon={handleBuyOrEquipWeapon}
          onCloseWeapons={handleCloseWeapons}
          onUnlockSkillNode={handleUnlockSkillNode}
          onResetSkillTree={handleResetSkillTree}
          onCloseSkillTree={handleCloseSkillTree}
          onClaimMission={handleClaimMission}
          onRefreshMissions={handleRefreshMissions}
          onCloseMissions={handleCloseMissions}
          onUnlockOrEquipCustom={handleUnlockOrEquipCustom}
          onCloseCustomize={handleCloseCustomize}
          onOpenChest={handleOpenChest}
          onProceedFromChest={handleProceedFromChest}
          onBuyUpgrade={handleBuyUpgrade}
          onNextStage={handleNextStage}
          onContinueVictory={handleContinueVictory}
          onResumeGame={handleResumeGame}
          onRestartRun={handleRestartRun}
          onChooseHero={handleChooseHero}
        />
      </div>
    </main>
  );
}
