import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Crosshair,
  Heart,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';

const LOBBY_ART_URL = '/src/assets/images/sabji_lobby_art_1795437496974.jpg';

/**
 * Original PUBG-inspired Level-3 Spetsnaz Helmet icon for Sabji
 */
export const SabjiLogo: React.FC<{ className?: string }> = ({ className = 'w-7 h-7' }) => (
  <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" className={className}>
    <defs>
      <linearGradient id="sabjiHelmetGrad" x1="32" y1="6" x2="32" y2="58" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#27272A" />
        <stop offset="100%" stopColor="#09090B" />
      </linearGradient>
      <linearGradient id="sabjiVisorRim" x1="16" y1="26" x2="48" y2="26" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#F59E0B" />
        <stop offset="50%" stopColor="#FDE68A" />
        <stop offset="100%" stopColor="#EA580C" />
      </linearGradient>
    </defs>
    {/* Tactical Shoulders & Vest Collar */}
    <path
      d="M10 58C11.5 47.5 19 42.5 32 42.5C45 42.5 52.5 47.5 54 58H10Z"
      fill="url(#sabjiHelmetGrad)"
    />
    <path d="M22 44L32 51L42 44" stroke="#F59E0B" strokeWidth="2.2" strokeLinejoin="round" />
    {/* Outer Level-3 Helmet Dome */}
    <path
      d="M16 26C16 14.8 23.2 8 32 8C40.8 8 48 14.8 48 26V34C48 39.5 41.2 44.5 32 44.5C22.8 44.5 16 39.5 16 34V26Z"
      fill="url(#sabjiHelmetGrad)"
      stroke="#FEF3C7"
      strokeOpacity="0.22"
      strokeWidth="1.2"
    />
    {/* Top Helmet Ridge & Side Ear Plates */}
    <path d="M26 10.5C29.8 9.2 34.2 9.2 38 10.5L36.5 19.5H27.5L26 10.5Z" fill="#3F3F46" />
    <rect x="13.5" y="22.5" width="4" height="10.5" rx="1.8" fill="#18181B" stroke="#F59E0B" strokeWidth="1" />
    <rect x="46.5" y="22.5" width="4" height="10.5" rx="1.8" fill="#18181B" stroke="#F59E0B" strokeWidth="1" />
    {/* Armored Faceplate & Glowing Narrow Visor Slit */}
    <path
      d="M19 22.5H45V35.5C45 38.8 39.5 42 32 42C24.5 42 19 38.8 19 35.5V22.5Z"
      fill="#18181B"
      stroke="#71717A"
      strokeWidth="1.2"
    />
    <rect x="21.5" y="25.5" width="21" height="4.2" rx="1.2" fill="url(#sabjiVisorRim)" />
    {/* Center Nose Bridge & Weld Rivets */}
    <rect x="30.8" y="25" width="2.4" height="5.2" fill="#18181B" />
    <circle cx="22.5" cy="34.5" r="1.1" fill="#A1A1AA" />
    <circle cx="41.5" cy="34.5" r="1.1" fill="#A1A1AA" />
    <path d="M26 35.5H38" stroke="#52525B" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

type GameState = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'VICTORY' | 'GAME_OVER';
type WeaponId = 'p92' | 'ump45' | 'm416' | 'awm';
type MapPreset = 'erangel' | 'pochinki';
type Difficulty = 'casual' | 'ace';

interface WeaponSpec {
  id: WeaponId;
  name: string;
  damage: number;
  fireRateMs: number;
  magSize: number;
  reloadMs: number;
  bulletSpeed: number;
  spread: number;
  range: number;
  color: string;
}

const WEAPONS: Record<WeaponId, WeaponSpec> = {
  p92: {
    id: 'p92',
    name: 'P92',
    damage: 18,
    fireRateMs: 280,
    magSize: 15,
    reloadMs: 1100,
    bulletSpeed: 560,
    spread: 0.06,
    range: 340,
    color: '#CBD5E1',
  },
  ump45: {
    id: 'ump45',
    name: 'UMP45',
    damage: 20,
    fireRateMs: 120,
    magSize: 25,
    reloadMs: 1450,
    bulletSpeed: 620,
    spread: 0.09,
    range: 370,
    color: '#38BDF8',
  },
  m416: {
    id: 'm416',
    name: 'M416',
    damage: 27,
    fireRateMs: 135,
    magSize: 30,
    reloadMs: 1650,
    bulletSpeed: 740,
    spread: 0.045,
    range: 460,
    color: '#F59E0B',
  },
  awm: {
    id: 'awm',
    name: 'AWM',
    damage: 78,
    fireRateMs: 850,
    magSize: 5,
    reloadMs: 2000,
    bulletSpeed: 1020,
    spread: 0.01,
    range: 640,
    color: '#EF4444',
  },
};

interface Obstacle {
  x: number;
  y: number;
  w: number;
  h: number;
  kind: 'wall' | 'crate' | 'rock';
}

interface Bush {
  x: number;
  y: number;
  r: number;
}

interface LootItem {
  id: string;
  x: number;
  y: number;
  kind: 'weapon' | 'medkit' | 'armor' | 'ammo' | 'airdrop';
  weaponId?: WeaponId;
  label: string;
}

interface Bullet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  dist: number;
  maxRange: number;
  damage: number;
  ownerId: string;
  ownerName: string;
  color: string;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  r: number;
}

interface BotActor {
  id: string;
  name: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  hp: number;
  maxHp: number;
  armor: number;
  weapon: WeaponId;
  mag: number;
  lastShotAt: number;
  reloadingUntil: number;
  wanderAngle: number;
  nextDecisionAt: number;
  alive: boolean;
}

interface WeaponSlotState {
  weaponId: WeaponId;
  mag: number;
  reserve: number;
}

interface HudSnapshot {
  hp: number;
  maxHp: number;
  armor: number;
  aliveCount: number;
  totalCount: number;
  kills: number;
  damageDealt: number;
  zoneSecLeft: number;
  zonePhase: number;
  outsideZone: boolean;
  medkits: number;
  healingPct: number;
  reloadingPct: number;
  activeSlot: 0 | 1;
  slots: [WeaponSlotState, WeaponSlotState | null];
  killFeed: string | null;
  airdropActive: boolean;
  rank: number;
  eliminatedBy: string;
  survivalSec: number;
}

interface SabjiAppProps {
  volume: number;
  onLog: (subsystem: 'LVGL' | 'WLROOTS' | 'KERNEL', message: string) => void;
  onToast: (msg: string) => void;
}

const WORLD_SIZE = 1120;
const BOT_NAMES = [
  'SharmaSniper',
  'TapriCamper',
  'ChaiRush99',
  'PochinkiBhai',
  'DesiClutch',
  'HostelPro',
  'SamosaKing',
  'MohallaBot',
  'AwmBaba',
  'NallaGamer',
  'KalluP92',
  'RajuM416',
  'ChintuZone',
  'BabuBhaiya',
  'AuntyRadar',
];

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function circleRectResolve(
  cx: number,
  cy: number,
  r: number,
  rect: Obstacle
): { x: number; y: number } {
  const closestX = clamp(cx, rect.x, rect.x + rect.w);
  const closestY = clamp(cy, rect.y, rect.y + rect.h);
  const dx = cx - closestX;
  const dy = cy - closestY;
  const distSq = dx * dx + dy * dy;
  if (distSq >= r * r) return { x: cx, y: cy };
  const dist = Math.sqrt(distSq) || 0.001;
  const push = r - dist;
  return { x: cx + (dx / dist) * push, y: cy + (dy / dist) * push };
}

function pointInRect(px: number, py: number, rect: Obstacle): boolean {
  return px >= rect.x && px <= rect.x + rect.w && py >= rect.y && py <= rect.y + rect.h;
}

function segmentBlocked(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  obstacles: Obstacle[]
): boolean {
  const steps = 10;
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const px = x1 + (x2 - x1) * t;
    const py = y1 + (y2 - y1) * t;
    for (const ob of obstacles) {
      if (pointInRect(px, py, ob)) return true;
    }
  }
  return false;
}

function buildMapGeometry(preset: MapPreset): { obstacles: Obstacle[]; bushes: Bush[] } {
  const obstacles: Obstacle[] = [];
  const bushes: Bush[] = [];

  if (preset === 'pochinki') {
    // Dense compound cluster around center + flanking shacks
    const compounds = [
      { cx: 430, cy: 420 },
      { cx: 690, cy: 420 },
      { cx: 430, cy: 690 },
      { cx: 690, cy: 690 },
      { cx: 560, cy: 230 },
      { cx: 560, cy: 890 },
      { cx: 230, cy: 560 },
      { cx: 890, cy: 560 },
    ];
    for (const c of compounds) {
      obstacles.push({ x: c.cx - 48, y: c.cy - 48, w: 34, h: 12, kind: 'wall' });
      obstacles.push({ x: c.cx + 14, y: c.cy - 48, w: 34, h: 12, kind: 'wall' });
      obstacles.push({ x: c.cx - 48, y: c.cy + 36, w: 96, h: 12, kind: 'wall' });
      obstacles.push({ x: c.cx - 48, y: c.cy - 36, w: 12, h: 72, kind: 'wall' });
      obstacles.push({ x: c.cx + 36, y: c.cy - 10, w: 12, h: 46, kind: 'wall' });
    }
    // Central crates
    obstacles.push({ x: 542, y: 542, w: 36, h: 36, kind: 'crate' });
    obstacles.push({ x: 500, y: 560, w: 24, h: 24, kind: 'crate' });
    obstacles.push({ x: 600, y: 530, w: 24, h: 24, kind: 'crate' });
  } else {
    // Erangel rolling fields + scattered tactical compounds & rocks
    const huts = [
      { cx: 280, cy: 280 },
      { cx: 820, cy: 270 },
      { cx: 290, cy: 830 },
      { cx: 830, cy: 820 },
      { cx: 560, cy: 560 },
    ];
    for (const h of huts) {
      obstacles.push({ x: h.cx - 52, y: h.cy - 44, w: 40, h: 12, kind: 'wall' });
      obstacles.push({ x: h.cx + 12, y: h.cy - 44, w: 40, h: 12, kind: 'wall' });
      obstacles.push({ x: h.cx - 52, y: h.cy + 32, w: 104, h: 12, kind: 'wall' });
      obstacles.push({ x: h.cx - 52, y: h.cy - 32, w: 12, h: 64, kind: 'wall' });
      obstacles.push({ x: h.cx + 40, y: h.cy - 32, w: 12, h: 28, kind: 'wall' });
    }
    const rocks = [
      { x: 420, y: 360, w: 30, h: 26 },
      { x: 700, y: 380, w: 32, h: 28 },
      { x: 400, y: 710, w: 28, h: 28 },
      { x: 720, y: 690, w: 30, h: 24 },
      { x: 540, y: 210, w: 40, h: 24 },
      { x: 540, y: 890, w: 40, h: 24 },
      { x: 180, y: 550, w: 26, h: 36 },
      { x: 910, y: 550, w: 26, h: 36 },
    ];
    for (const r of rocks) {
      obstacles.push({ ...r, kind: 'rock' });
    }
  }

  for (let i = 0; i < 22; i++) {
    const angle = (i / 22) * Math.PI * 2;
    const rad = 180 + ((i * 97) % 340);
    bushes.push({
      x: clamp(WORLD_SIZE / 2 + Math.cos(angle) * rad, 80, WORLD_SIZE - 80),
      y: clamp(WORLD_SIZE / 2 + Math.sin(angle) * rad, 80, WORLD_SIZE - 80),
      r: 22 + (i % 3) * 6,
    });
  }

  return { obstacles, bushes };
}

export const SabjiApp: React.FC<SabjiAppProps> = ({ volume, onLog, onToast }) => {
  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [mapPreset, setMapPreset] = useState<MapPreset>('erangel');
  const [difficulty, setDifficulty] = useState<Difficulty>('casual');
  const [muted, setMuted] = useState<boolean>(false);
  const [artError, setArtError] = useState<boolean>(false);
  const [careerStats, setCareerStats] = useState({ matches: 0, wins: 0, bestKills: 0 });

  const [hud, setHud] = useState<HudSnapshot>({
    hp: 100,
    maxHp: 100,
    armor: 0,
    aliveCount: 16,
    totalCount: 16,
    kills: 0,
    damageDealt: 0,
    zoneSecLeft: 25,
    zonePhase: 1,
    outsideZone: false,
    medkits: 1,
    healingPct: 0,
    reloadingPct: 0,
    activeSlot: 0,
    slots: [{ weaponId: 'p92', mag: 15, reserve: 45 }, null],
    killFeed: null,
    airdropActive: false,
    rank: 16,
    eliminatedBy: '',
    survivalSec: 0,
  });

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const gameStateRef = useRef<GameState>(gameState);
  gameStateRef.current = gameState;
  const mutedRef = useRef<boolean>(muted);
  mutedRef.current = muted;
  const volumeRef = useRef<number>(volume);
  volumeRef.current = volume;

  // Input state refs for smooth 60fps loop
  const keysRef = useRef<Record<string, boolean>>({});
  const joyVecRef = useRef<{ dx: number; dy: number; active: boolean; knobX: number; knobY: number }>({
    dx: 0,
    dy: 0,
    active: false,
    knobX: 0,
    knobY: 0,
  });
  const [joyKnobUi, setJoyKnobUi] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const touchFiringRef = useRef<boolean>(false);
  const mouseAimRef = useRef<{ x: number; y: number; active: boolean; firing: boolean }>({
    x: 0,
    y: 0,
    active: false,
    firing: false,
  });

  const engineRef = useRef<{
    player: {
      x: number;
      y: number;
      angle: number;
      hp: number;
      maxHp: number;
      armor: number;
      medkits: number;
      activeSlot: 0 | 1;
      slots: [WeaponSlotState, WeaponSlotState | null];
      lastShotAt: number;
      reloadingUntil: number;
      reloadDuration: number;
      healingUntil: number;
      kills: number;
      damageDealt: number;
      hitFlashUntil: number;
    };
    bots: BotActor[];
    bullets: Bullet[];
    particles: Particle[];
    loot: LootItem[];
    obstacles: Obstacle[];
    bushes: Bush[];
    zone: {
      x: number;
      y: number;
      radius: number;
      targetRadius: number;
      phase: number;
      phaseElapsed: number;
      phaseDuration: number;
    };
    airdrop: {
      dropped: boolean;
      planeX: number;
      planeY: number;
      dropX: number;
      dropY: number;
    };
    startTimeMs: number;
    lastFrameMs: number;
    lastZoneTickMs: number;
    killFeedText: string | null;
    killFeedUntil: number;
  } | null>(null);

  const playFx = useCallback((kind: 'shot' | 'awm' | 'hit' | 'loot' | 'heal' | 'win' | 'die') => {
    if (mutedRef.current || volumeRef.current <= 0) return;
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioCtx();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') {
        void ctx.resume();
      }
      const now = ctx.currentTime;
      const gain = ctx.createGain();
      const master = (volumeRef.current / 100) * 0.14;
      gain.connect(ctx.destination);

      if (kind === 'shot' || kind === 'awm') {
        const osc = ctx.createOscillator();
        osc.type = kind === 'awm' ? 'sawtooth' : 'square';
        osc.frequency.setValueAtTime(kind === 'awm' ? 210 : 340, now);
        osc.frequency.exponentialRampToValueAtTime(55, now + (kind === 'awm' ? 0.16 : 0.08));
        gain.gain.setValueAtTime(master * (kind === 'awm' ? 1.4 : 0.8), now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + (kind === 'awm' ? 0.18 : 0.09));
        osc.connect(gain);
        osc.start(now);
        osc.stop(now + (kind === 'awm' ? 0.19 : 0.1));
      } else if (kind === 'hit') {
        const osc = ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(980, now);
        osc.frequency.exponentialRampToValueAtTime(420, now + 0.05);
        gain.gain.setValueAtTime(master * 0.7, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
        osc.connect(gain);
        osc.start(now);
        osc.stop(now + 0.07);
      } else if (kind === 'loot' || kind === 'heal') {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(kind === 'heal' ? 523.25 : 660, now);
        osc.frequency.setValueAtTime(kind === 'heal' ? 783.99 : 880, now + 0.06);
        gain.gain.setValueAtTime(master * 0.65, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
        osc.connect(gain);
        osc.start(now);
        osc.stop(now + 0.17);
      } else if (kind === 'win') {
        [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, now + idx * 0.1);
          g.gain.setValueAtTime(master, now + idx * 0.1);
          g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.1 + 0.28);
          osc.connect(g);
          g.connect(ctx.destination);
          osc.start(now + idx * 0.1);
          osc.stop(now + idx * 0.1 + 0.3);
        });
      } else if (kind === 'die') {
        const osc = ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(240, now);
        osc.frequency.exponentialRampToValueAtTime(65, now + 0.35);
        gain.gain.setValueAtTime(master, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
        osc.connect(gain);
        osc.start(now);
        osc.stop(now + 0.4);
      }
    } catch {
      // Ignore Web Audio autoplay blocks
    }
  }, []);

  const initMatch = useCallback(
    (preset: MapPreset, diff: Difficulty) => {
      const { obstacles, bushes } = buildMapGeometry(preset);
      const center = WORLD_SIZE / 2;

      // Spawn player near safe edge or central compound depending on preset
      const startAngle = Math.random() * Math.PI * 2;
      const startDist = preset === 'pochinki' ? 190 : 320;
      let px = clamp(center + Math.cos(startAngle) * startDist, 70, WORLD_SIZE - 70);
      let py = clamp(center + Math.sin(startAngle) * startDist, 70, WORLD_SIZE - 70);
      for (const ob of obstacles) {
        const resolved = circleRectResolve(px, py, 14, ob);
        px = resolved.x;
        py = resolved.y;
      }

      // Spawn 15 bots around the island
      const bots: BotActor[] = BOT_NAMES.map((name, idx) => {
        const a = ((idx + 0.5) / BOT_NAMES.length) * Math.PI * 2;
        const d = 170 + ((idx * 137) % 330);
        let bx = clamp(center + Math.cos(a) * d, 65, WORLD_SIZE - 65);
        let by = clamp(center + Math.sin(a) * d, 65, WORLD_SIZE - 65);
        for (const ob of obstacles) {
          const resolved = circleRectResolve(bx, by, 14, ob);
          bx = resolved.x;
          by = resolved.y;
        }
        const botWeapon: WeaponId =
          idx % 4 === 0 ? 'm416' : idx % 2 === 0 ? 'ump45' : 'p92';
        return {
          id: `bot_${idx}`,
          name,
          x: bx,
          y: by,
          vx: 0,
          vy: 0,
          angle: Math.random() * Math.PI * 2,
          hp: diff === 'ace' ? 105 : 85,
          maxHp: diff === 'ace' ? 105 : 85,
          armor: idx % 3 === 0 ? 35 : 0,
          weapon: botWeapon,
          mag: WEAPONS[botWeapon].magSize,
          lastShotAt: 0,
          reloadingUntil: 0,
          wanderAngle: Math.random() * Math.PI * 2,
          nextDecisionAt: 0,
          alive: true,
        };
      });

      // Populate loot across map
      const loot: LootItem[] = [];
      const weaponSpots: Array<{ x: number; y: number; w: WeaponId }> = [
        { x: 560, y: 505, w: 'm416' },
        { x: 430, y: 420, w: 'm416' },
        { x: 690, y: 690, w: 'ump45' },
        { x: 280, y: 280, w: 'ump45' },
        { x: 820, y: 270, w: 'm416' },
        { x: 290, y: 830, w: 'ump45' },
        { x: 830, y: 820, w: 'm416' },
        { x: 560, y: 250, w: 'ump45' },
        { x: 560, y: 870, w: 'm416' },
      ];
      weaponSpots.forEach((spot, i) => {
        loot.push({
          id: `loot_w_${i}`,
          x: spot.x,
          y: spot.y,
          kind: 'weapon',
          weaponId: spot.w,
          label: WEAPONS[spot.w].name,
        });
      });

      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2 + 0.25;
        const d = 140 + ((i * 89) % 360);
        const lx = clamp(center + Math.cos(a) * d, 65, WORLD_SIZE - 65);
        const ly = clamp(center + Math.sin(a) * d, 65, WORLD_SIZE - 65);
        const kind = i % 3 === 0 ? 'medkit' : i % 3 === 1 ? 'armor' : 'ammo';
        loot.push({
          id: `loot_s_${i}`,
          x: lx,
          y: ly,
          kind,
          label: kind === 'medkit' ? 'Medkit' : kind === 'armor' ? 'Lv.2 Vest' : 'Ammo',
        });
      }

      const now = performance.now();
      engineRef.current = {
        player: {
          x: px,
          y: py,
          angle: 0,
          hp: 100,
          maxHp: 100,
          armor: 0,
          medkits: 1,
          activeSlot: 0,
          slots: [{ weaponId: 'p92', mag: 15, reserve: 45 }, null],
          lastShotAt: 0,
          reloadingUntil: 0,
          reloadDuration: 1100,
          healingUntil: 0,
          kills: 0,
          damageDealt: 0,
          hitFlashUntil: 0,
        },
        bots,
        bullets: [],
        particles: [],
        loot,
        obstacles,
        bushes,
        zone: {
          x: center + (Math.random() - 0.5) * 80,
          y: center + (Math.random() - 0.5) * 80,
          radius: 620,
          targetRadius: 430,
          phase: 1,
          phaseElapsed: 0,
          phaseDuration: 22,
        },
        airdrop: {
          dropped: false,
          planeX: -120,
          planeY: center + (Math.random() - 0.5) * 160,
          dropX: center + (Math.random() - 0.5) * 140,
          dropY: center + (Math.random() - 0.5) * 140,
        },
        startTimeMs: now,
        lastFrameMs: now,
        lastZoneTickMs: now,
        killFeedText: null,
        killFeedUntil: 0,
      };

      setHud({
        hp: 100,
        maxHp: 100,
        armor: 0,
        aliveCount: 16,
        totalCount: 16,
        kills: 0,
        damageDealt: 0,
        zoneSecLeft: 22,
        zonePhase: 1,
        outsideZone: false,
        medkits: 1,
        healingPct: 0,
        reloadingPct: 0,
        activeSlot: 0,
        slots: [{ weaponId: 'p92', mag: 15, reserve: 45 }, null],
        killFeed: 'Dropped onto island — Loot & survive!',
        airdropActive: false,
        rank: 16,
        eliminatedBy: '',
        survivalSec: 0,
      });

      touchFiringRef.current = false;
      mouseAimRef.current.firing = false;
      setGameState('PLAYING');
      onLog('LVGL', `Sabji match started (${preset.toUpperCase()} · ${diff})`);
    },
    [onLog]
  );

  const triggerReload = useCallback(() => {
    const eng = engineRef.current;
    if (!eng || gameStateRef.current !== 'PLAYING') return;
    const p = eng.player;
    const slot = p.slots[p.activeSlot];
    if (!slot || p.reloadingUntil > 0) return;
    const spec = WEAPONS[slot.weaponId];
    if (slot.mag >= spec.magSize || slot.reserve <= 0) return;
    p.reloadingUntil = performance.now() + spec.reloadMs;
    p.reloadDuration = spec.reloadMs;
  }, []);

  const triggerHeal = useCallback(() => {
    const eng = engineRef.current;
    if (!eng || gameStateRef.current !== 'PLAYING') return;
    const p = eng.player;
    if (p.medkits <= 0 || p.hp >= p.maxHp || p.healingUntil > 0) return;
    p.healingUntil = performance.now() + 1400;
  }, []);

  const switchWeapon = useCallback((slotIndex?: 0 | 1) => {
    const eng = engineRef.current;
    if (!eng || gameStateRef.current !== 'PLAYING') return;
    const p = eng.player;
    const target: 0 | 1 =
      slotIndex !== undefined ? slotIndex : p.activeSlot === 0 ? 1 : 0;
    if (!p.slots[target]) return;
    p.activeSlot = target;
    p.reloadingUntil = 0;
  }, []);

  // Keyboard shortcuts for desktop browser play
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      keysRef.current[k] = true;
      if (gameStateRef.current !== 'PLAYING') {
        if (k === 'escape' && gameStateRef.current === 'PAUSED') {
          setGameState('PLAYING');
        }
        return;
      }
      if (k === 'r') triggerReload();
      if (k === 'h') triggerHeal();
      if (k === '1') switchWeapon(0);
      if (k === '2' || k === 'q') switchWeapon();
      if (k === 'p' || k === 'escape') setGameState('PAUSED');
      if (k === ' ') {
        e.preventDefault();
        mouseAimRef.current.firing = true;
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      keysRef.current[k] = false;
      if (k === ' ') {
        mouseAimRef.current.firing = false;
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [triggerHeal, triggerReload, switchWeapon]);

  // Clean up Web Audio on unmount
  useEffect(() => {
    return () => {
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        void audioCtxRef.current.close();
      }
    };
  }, []);

  // Main 60 FPS Game Loop
  useEffect(() => {
    if (gameState !== 'PLAYING') return;
    let rafId = 0;
    let hudSyncAt = 0;

    const tick = (now: number) => {
      const eng = engineRef.current;
      const canvas = canvasRef.current;
      if (!eng || !canvas) return;

      const dt = Math.min(0.05, Math.max(0.004, (now - eng.lastFrameMs) / 1000));
      eng.lastFrameMs = now;

      const p = eng.player;
      const activeWeaponSlot = p.slots[p.activeSlot] || p.slots[0];
      const weaponSpec = WEAPONS[activeWeaponSlot.weaponId];

      // 1. Player Movement
      let mx = 0;
      let my = 0;
      const keys = keysRef.current;
      if (keys['w'] || keys['arrowup']) my -= 1;
      if (keys['s'] || keys['arrowdown']) my += 1;
      if (keys['a'] || keys['arrowleft']) mx -= 1;
      if (keys['d'] || keys['arrowright']) mx += 1;

      if (joyVecRef.current.active) {
        mx = joyVecRef.current.dx;
        my = joyVecRef.current.dy;
      }

      const mLen = Math.hypot(mx, my);
      if (mLen > 0.05) {
        const nx = mx / Math.max(1, mLen);
        const ny = my / Math.max(1, mLen);
        const speed = p.healingUntil > 0 ? 75 : 148;
        p.x = clamp(p.x + nx * speed * dt, 24, WORLD_SIZE - 24);
        p.y = clamp(p.y + ny * speed * dt, 24, WORLD_SIZE - 24);
        for (const ob of eng.obstacles) {
          const res = circleRectResolve(p.x, p.y, 13, ob);
          p.x = res.x;
          p.y = res.y;
        }
        if (!mouseAimRef.current.active && !touchFiringRef.current) {
          p.angle = Math.atan2(ny, nx);
        }
      }

      // 2. Player Aiming (Mouse or Auto-Target for Touch)
      if (mouseAimRef.current.active) {
        p.angle = Math.atan2(
          mouseAimRef.current.y - canvas.height / 2,
          mouseAimRef.current.x - canvas.width / 2
        );
      } else {
        // Auto-snap aim to closest visible enemy within weapon range
        let bestDist = weaponSpec.range * 1.05;
        let bestBot: BotActor | null = null;
        for (const b of eng.bots) {
          if (!b.alive) continue;
          const d = Math.hypot(b.x - p.x, b.y - p.y);
          if (d < bestDist && !segmentBlocked(p.x, p.y, b.x, b.y, eng.obstacles)) {
            bestDist = d;
            bestBot = b;
          }
        }
        if (bestBot) {
          p.angle = Math.atan2(bestBot.y - p.y, bestBot.x - p.x);
        }
      }

      // 3. Reload & Medkit Completion
      if (p.reloadingUntil > 0 && now >= p.reloadingUntil) {
        const needed = weaponSpec.magSize - activeWeaponSlot.mag;
        const take = Math.min(needed, activeWeaponSlot.reserve);
        activeWeaponSlot.mag += take;
        activeWeaponSlot.reserve -= take;
        p.reloadingUntil = 0;
      }

      if (p.healingUntil > 0 && now >= p.healingUntil) {
        p.hp = Math.min(p.maxHp, p.hp + 55);
        p.medkits = Math.max(0, p.medkits - 1);
        p.healingUntil = 0;
        playFx('heal');
      }

      // 4. Player Firing
      const wantsFire = mouseAimRef.current.firing || touchFiringRef.current;
      if (
        wantsFire &&
        p.reloadingUntil === 0 &&
        now - p.lastShotAt >= weaponSpec.fireRateMs
      ) {
        if (activeWeaponSlot.mag > 0) {
          activeWeaponSlot.mag -= 1;
          p.lastShotAt = now;
          p.healingUntil = 0; // Firing cancels bandage channel
          const spreadAngle = p.angle + (Math.random() - 0.5) * weaponSpec.spread;
          eng.bullets.push({
            x: p.x + Math.cos(spreadAngle) * 16,
            y: p.y + Math.sin(spreadAngle) * 16,
            vx: Math.cos(spreadAngle) * weaponSpec.bulletSpeed,
            vy: Math.sin(spreadAngle) * weaponSpec.bulletSpeed,
            dist: 0,
            maxRange: weaponSpec.range,
            damage: weaponSpec.damage,
            ownerId: 'player',
            ownerName: 'You',
            color: weaponSpec.color,
          });
          playFx(weaponSpec.id === 'awm' ? 'awm' : 'shot');
          if (activeWeaponSlot.mag === 0 && activeWeaponSlot.reserve > 0) {
            p.reloadingUntil = now + weaponSpec.reloadMs;
            p.reloadDuration = weaponSpec.reloadMs;
          }
        } else if (activeWeaponSlot.reserve > 0) {
          p.reloadingUntil = now + weaponSpec.reloadMs;
          p.reloadDuration = weaponSpec.reloadMs;
        }
      }

      // 5. Loot Pickups
      for (let i = eng.loot.length - 1; i >= 0; i--) {
        const item = eng.loot[i];
        if (Math.hypot(item.x - p.x, item.y - p.y) > 22) continue;

        if (item.kind === 'medkit') {
          p.medkits += 1;
          eng.loot.splice(i, 1);
          playFx('loot');
          onToast('Picked up Medkit');
        } else if (item.kind === 'armor') {
          p.armor = Math.min(100, Math.max(p.armor, 65));
          eng.loot.splice(i, 1);
          playFx('loot');
          onToast('Equipped Lv.2 Armor');
        } else if (item.kind === 'ammo') {
          activeWeaponSlot.reserve += 30;
          eng.loot.splice(i, 1);
          playFx('loot');
          onToast('+30 Reserve Ammo');
        } else if (item.kind === 'airdrop') {
          const awmSlot: WeaponSlotState = { weaponId: 'awm', mag: 5, reserve: 15 };
          if (!p.slots[1]) {
            p.slots[1] = awmSlot;
            p.activeSlot = 1;
          } else {
            p.slots[p.activeSlot] = awmSlot;
          }
          p.armor = 100;
          p.medkits += 1;
          eng.loot.splice(i, 1);
          playFx('loot');
          onToast('Airdrop: AWM + Lv.3 Armor');
        } else if (item.kind === 'weapon' && item.weaponId) {
          const w = item.weaponId;
          const newSlot: WeaponSlotState = {
            weaponId: w,
            mag: WEAPONS[w].magSize,
            reserve: WEAPONS[w].magSize * 3,
          };
          const alreadyHas = p.slots.some((s) => s?.weaponId === w);
          if (alreadyHas) {
            const matchIdx = p.slots[0].weaponId === w ? 0 : 1;
            const slotRef = p.slots[matchIdx];
            if (slotRef) slotRef.reserve += WEAPONS[w].magSize * 2;
            eng.loot.splice(i, 1);
            playFx('loot');
          } else if (!p.slots[1]) {
            p.slots[1] = newSlot;
            p.activeSlot = 1;
            eng.loot.splice(i, 1);
            playFx('loot');
            onToast(`Equipped ${WEAPONS[w].name}`);
          } else if (p.slots[p.activeSlot]?.weaponId === 'p92') {
            p.slots[p.activeSlot] = newSlot;
            eng.loot.splice(i, 1);
            playFx('loot');
            onToast(`Swapped to ${WEAPONS[w].name}`);
          }
        }
      }

      // 6. Zone Shrinking & Airdrop Plane
      eng.zone.phaseElapsed += dt;
      if (eng.zone.phaseElapsed >= eng.zone.phaseDuration && eng.zone.phase < 5) {
        eng.zone.phase += 1;
        eng.zone.phaseElapsed = 0;
        eng.zone.phaseDuration = 18;
        eng.zone.targetRadius = Math.max(105, eng.zone.targetRadius * 0.68);
      }
      if (eng.zone.radius > eng.zone.targetRadius) {
        eng.zone.radius = Math.max(eng.zone.targetRadius, eng.zone.radius - 16 * dt);
      }

      if (!eng.airdrop.dropped) {
        eng.airdrop.planeX += 115 * dt;
        if (eng.airdrop.planeX >= eng.airdrop.dropX) {
          eng.airdrop.dropped = true;
          eng.loot.push({
            id: 'airdrop_crate',
            x: eng.airdrop.dropX,
            y: eng.airdrop.dropY,
            kind: 'airdrop',
            label: 'AWM Drop',
          });
          eng.killFeedText = 'Airdrop crate landed near center!';
          eng.killFeedUntil = now + 3500;
        }
      }

      const playerDistFromZone = Math.hypot(p.x - eng.zone.x, p.y - eng.zone.y);
      const outsideZone = playerDistFromZone > eng.zone.radius;
      if (now - eng.lastZoneTickMs >= 1000) {
        eng.lastZoneTickMs = now;
        if (outsideZone) {
          p.hp = Math.max(0, p.hp - (2 + eng.zone.phase));
          p.hitFlashUntil = now + 150;
          if (p.hp <= 0) {
            playFx('die');
            const aliveLeft = eng.bots.filter((b) => b.alive).length + 1;
            setCareerStats((prev) => ({
              matches: prev.matches + 1,
              wins: prev.wins,
              bestKills: Math.max(prev.bestKills, p.kills),
            }));
            setHud((h) => ({
              ...h,
              hp: 0,
              rank: aliveLeft,
              eliminatedBy: 'Playzone',
              survivalSec: Math.round((now - eng.startTimeMs) / 1000),
            }));
            setGameState('GAME_OVER');
            return;
          }
        }
        // Zone damage for bots outside
        for (const b of eng.bots) {
          if (!b.alive) continue;
          if (Math.hypot(b.x - eng.zone.x, b.y - eng.zone.y) > eng.zone.radius) {
            b.hp -= 4 + eng.zone.phase * 2;
            if (b.hp <= 0) {
              b.alive = false;
              eng.killFeedText = `${b.name} died outside Playzone`;
              eng.killFeedUntil = now + 2600;
            }
          }
        }
      }

      // 7. Bot AI Update
      const botFireScale = difficulty === 'ace' ? 0.85 : 1.25;
      const botSpeed = difficulty === 'ace' ? 112 : 92;

      for (const b of eng.bots) {
        if (!b.alive) continue;

        // Find nearest visible target (player or another bot)
        let targetX = 0;
        let targetY = 0;
        let targetDist = 330;
        let hasTarget = false;

        const dp = Math.hypot(p.x - b.x, p.y - b.y);
        if (dp < targetDist && !segmentBlocked(b.x, b.y, p.x, p.y, eng.obstacles)) {
          targetDist = dp;
          targetX = p.x;
          targetY = p.y;
          hasTarget = true;
        }
        for (const other of eng.bots) {
          if (!other.alive || other.id === b.id) continue;
          const d = Math.hypot(other.x - b.x, other.y - b.y);
          if (d < targetDist && !segmentBlocked(b.x, b.y, other.x, other.y, eng.obstacles)) {
            targetDist = d;
            targetX = other.x;
            targetY = other.y;
            hasTarget = true;
          }
        }

        const distToZoneCenter = Math.hypot(eng.zone.x - b.x, eng.zone.y - b.y);
        if (distToZoneCenter > eng.zone.radius * 0.78) {
          b.wanderAngle = Math.atan2(eng.zone.y - b.y, eng.zone.x - b.x);
        } else if (now >= b.nextDecisionAt) {
          b.wanderAngle += (Math.random() - 0.5) * 1.8;
          b.nextDecisionAt = now + 900 + Math.random() * 1100;
        }

        if (hasTarget) {
          b.angle = Math.atan2(targetY - b.y, targetX - b.x);
          // Strafe gently while engaging
          const moveAngle = targetDist < 120 ? b.angle + Math.PI * 0.65 : b.wanderAngle;
          b.x = clamp(b.x + Math.cos(moveAngle) * (botSpeed * 0.7) * dt, 24, WORLD_SIZE - 24);
          b.y = clamp(b.y + Math.sin(moveAngle) * (botSpeed * 0.7) * dt, 24, WORLD_SIZE - 24);

          const bw = WEAPONS[b.weapon];
          if (b.reloadingUntil > 0 && now >= b.reloadingUntil) {
            b.mag = bw.magSize;
            b.reloadingUntil = 0;
          }
          if (
            b.reloadingUntil === 0 &&
            now - b.lastShotAt >= bw.fireRateMs * botFireScale * 1.4
          ) {
            if (b.mag > 0) {
              b.mag -= 1;
              b.lastShotAt = now;
              const aimErr = (Math.random() - 0.5) * (difficulty === 'ace' ? 0.14 : 0.28);
              const shotAng = b.angle + aimErr;
              eng.bullets.push({
                x: b.x + Math.cos(shotAng) * 15,
                y: b.y + Math.sin(shotAng) * 15,
                vx: Math.cos(shotAng) * bw.bulletSpeed * 0.85,
                vy: Math.sin(shotAng) * bw.bulletSpeed * 0.85,
                dist: 0,
                maxRange: bw.range,
                damage: Math.round(bw.damage * (difficulty === 'ace' ? 0.68 : 0.45)),
                ownerId: b.id,
                ownerName: b.name,
                color: '#FCA5A5',
              });
            } else {
              b.reloadingUntil = now + bw.reloadMs;
            }
          }
        } else {
          b.angle = b.wanderAngle;
          b.x = clamp(b.x + Math.cos(b.wanderAngle) * botSpeed * dt, 24, WORLD_SIZE - 24);
          b.y = clamp(b.y + Math.sin(b.wanderAngle) * botSpeed * dt, 24, WORLD_SIZE - 24);
        }

        for (const ob of eng.obstacles) {
          const res = circleRectResolve(b.x, b.y, 13, ob);
          if (res.x !== b.x || res.y !== b.y) {
            b.x = res.x;
            b.y = res.y;
            b.wanderAngle += 1.2;
          }
        }
      }

      // 8. Bullet Simulation & Collisions
      for (let i = eng.bullets.length - 1; i >= 0; i--) {
        const bul = eng.bullets[i];
        const stepX = bul.vx * dt;
        const stepY = bul.vy * dt;
        bul.x += stepX;
        bul.y += stepY;
        bul.dist += Math.hypot(stepX, stepY);

        if (
          bul.dist >= bul.maxRange ||
          bul.x < 0 ||
          bul.x > WORLD_SIZE ||
          bul.y < 0 ||
          bul.y > WORLD_SIZE
        ) {
          eng.bullets.splice(i, 1);
          continue;
        }

        let hitWall = false;
        for (const ob of eng.obstacles) {
          if (pointInRect(bul.x, bul.y, ob)) {
            hitWall = true;
            break;
          }
        }
        if (hitWall) {
          eng.particles.push({
            x: bul.x,
            y: bul.y,
            vx: (Math.random() - 0.5) * 60,
            vy: (Math.random() - 0.5) * 60,
            life: 0.16,
            maxLife: 0.16,
            color: '#FDE68A',
            r: 2.5,
          });
          eng.bullets.splice(i, 1);
          continue;
        }

        // Hit Player?
        if (bul.ownerId !== 'player' && Math.hypot(bul.x - p.x, bul.y - p.y) < 14) {
          const armorAbsorb = p.armor > 0 ? Math.min(p.armor, Math.round(bul.damage * 0.45)) : 0;
          p.armor = Math.max(0, p.armor - armorAbsorb);
          const dmg = Math.max(3, bul.damage - armorAbsorb);
          p.hp = Math.max(0, p.hp - dmg);
          p.hitFlashUntil = now + 180;
          eng.bullets.splice(i, 1);
          if (p.hp <= 0) {
            playFx('die');
            const aliveLeft = eng.bots.filter((b) => b.alive).length + 1;
            setCareerStats((prev) => ({
              matches: prev.matches + 1,
              wins: prev.wins,
              bestKills: Math.max(prev.bestKills, p.kills),
            }));
            setHud((h) => ({
              ...h,
              hp: 0,
              kills: p.kills,
              damageDealt: p.damageDealt,
              rank: aliveLeft,
              eliminatedBy: bul.ownerName,
              survivalSec: Math.round((now - eng.startTimeMs) / 1000),
            }));
            setGameState('GAME_OVER');
            return;
          }
          continue;
        }

        // Hit Bots?
        let consumed = false;
        for (const b of eng.bots) {
          if (!b.alive || bul.ownerId === b.id) continue;
          if (Math.hypot(bul.x - b.x, bul.y - b.y) < 14) {
            const armorAbsorb = b.armor > 0 ? Math.min(b.armor, Math.round(bul.damage * 0.4)) : 0;
            b.armor = Math.max(0, b.armor - armorAbsorb);
            const dmg = Math.max(4, bul.damage - armorAbsorb);
            b.hp -= dmg;
            if (bul.ownerId === 'player') {
              p.damageDealt += dmg;
              playFx('hit');
            }
            for (let s = 0; s < 3; s++) {
              eng.particles.push({
                x: bul.x,
                y: bul.y,
                vx: (Math.random() - 0.5) * 90,
                vy: (Math.random() - 0.5) * 90,
                life: 0.22,
                maxLife: 0.22,
                color: '#EF4444',
                r: 2.5,
              });
            }
            if (b.hp <= 0) {
              b.alive = false;
              // Drop bot weapon/medkit box
              eng.loot.push({
                id: `drop_${b.id}`,
                x: b.x,
                y: b.y,
                kind: b.weapon !== 'p92' ? 'weapon' : 'medkit',
                weaponId: b.weapon !== 'p92' ? b.weapon : undefined,
                label: b.weapon !== 'p92' ? WEAPONS[b.weapon].name : 'Medkit',
              });
              if (bul.ownerId === 'player') {
                p.kills += 1;
                eng.killFeedText = `Eliminated ${b.name} (${WEAPONS[activeWeaponSlot.weaponId].name})`;
                eng.killFeedUntil = now + 3000;
              } else {
                eng.killFeedText = `${bul.ownerName} eliminated ${b.name}`;
                eng.killFeedUntil = now + 2400;
              }
            }
            consumed = true;
            break;
          }
        }
        if (consumed) {
          eng.bullets.splice(i, 1);
        }
      }

      // 9. Particles
      for (let i = eng.particles.length - 1; i >= 0; i--) {
        const pt = eng.particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.life -= dt;
        if (pt.life <= 0) eng.particles.splice(i, 1);
      }

      // 10. Check Victory Condition
      const aliveBots = eng.bots.filter((b) => b.alive).length;
      if (aliveBots === 0) {
        playFx('win');
        setCareerStats((prev) => ({
          matches: prev.matches + 1,
          wins: prev.wins + 1,
          bestKills: Math.max(prev.bestKills, p.kills),
        }));
        setHud((h) => ({
          ...h,
          aliveCount: 1,
          kills: p.kills,
          damageDealt: p.damageDealt,
          rank: 1,
          survivalSec: Math.round((now - eng.startTimeMs) / 1000),
        }));
        onLog('LVGL', `Sabji Victory! ${p.kills} kills`);
        setGameState('VICTORY');
        return;
      }

      // 11. Render Frame on Canvas
      const ctx = canvas.getContext('2d');
      if (ctx) {
        const w = canvas.width;
        const h = canvas.height;
        const camX = p.x - w / 2;
        const camY = p.y - h / 2;

        // Grass Base
        ctx.fillStyle = mapPreset === 'pochinki' ? '#323E29' : '#2C4227';
        ctx.fillRect(0, 0, w, h);

        ctx.save();
        ctx.translate(-camX, -camY);

        // Tactical Grid & Dirt Roads
        ctx.strokeStyle = 'rgba(255,255,255,0.035)';
        ctx.lineWidth = 1;
        for (let gx = 0; gx <= WORLD_SIZE; gx += 80) {
          ctx.beginPath();
          ctx.moveTo(gx, 0);
          ctx.lineTo(gx, WORLD_SIZE);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(0, gx);
          ctx.lineTo(WORLD_SIZE, gx);
          ctx.stroke();
        }
        ctx.fillStyle = 'rgba(138, 114, 78, 0.35)';
        ctx.fillRect(WORLD_SIZE / 2 - 22, 0, 44, WORLD_SIZE);
        ctx.fillRect(0, WORLD_SIZE / 2 - 22, WORLD_SIZE, 44);

        // Map Outer Boundary
        ctx.strokeStyle = '#EF4444';
        ctx.lineWidth = 4;
        ctx.strokeRect(10, 10, WORLD_SIZE - 20, WORLD_SIZE - 20);

        // Loot Pickups
        for (const item of eng.loot) {
          if (item.kind === 'airdrop') {
            ctx.fillStyle = '#DC2626';
            ctx.fillRect(item.x - 11, item.y - 11, 22, 22);
            ctx.strokeStyle = '#FACC15';
            ctx.lineWidth = 2;
            ctx.strokeRect(item.x - 11, item.y - 11, 22, 22);
          } else {
            ctx.beginPath();
            ctx.arc(item.x, item.y, 7.5, 0, Math.PI * 2);
            ctx.fillStyle =
              item.kind === 'medkit'
                ? '#10B981'
                : item.kind === 'armor'
                ? '#38BDF8'
                : item.kind === 'ammo'
                ? '#A3E635'
                : '#F59E0B';
            ctx.fill();
            ctx.strokeStyle = '#0B0F17';
            ctx.lineWidth = 1.5;
            ctx.stroke();
          }
          ctx.font = 'bold 8px monospace';
          ctx.fillStyle = '#F8FAFC';
          ctx.textAlign = 'center';
          ctx.fillText(item.label, item.x, item.y - 11);
        }

        // Obstacles (Walls, Crates, Rocks)
        for (const ob of eng.obstacles) {
          if (ob.kind === 'wall') {
            ctx.fillStyle = '#475569';
            ctx.fillRect(ob.x, ob.y, ob.w, ob.h);
            ctx.strokeStyle = '#1E293B';
            ctx.lineWidth = 1.5;
            ctx.strokeRect(ob.x, ob.y, ob.w, ob.h);
          } else if (ob.kind === 'crate') {
            ctx.fillStyle = '#92400E';
            ctx.fillRect(ob.x, ob.y, ob.w, ob.h);
            ctx.strokeStyle = '#F59E0B';
            ctx.lineWidth = 1;
            ctx.strokeRect(ob.x, ob.y, ob.w, ob.h);
          } else {
            ctx.fillStyle = '#64748B';
            ctx.beginPath();
            ctx.roundRect(ob.x, ob.y, ob.w, ob.h, 6);
            ctx.fill();
          }
        }

        // Bots
        for (const b of eng.bots) {
          if (!b.alive) continue;
          ctx.save();
          ctx.translate(b.x, b.y);
          ctx.rotate(b.angle);
          ctx.fillStyle = '#E11D48';
          ctx.beginPath();
          ctx.arc(0, 0, 11, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#18181B';
          ctx.lineWidth = 2;
          ctx.stroke();
          // Gun Barrel
          ctx.fillStyle = '#0F172A';
          ctx.fillRect(6, -2.5, 13, 5);
          ctx.restore();

          // Bot Mini HP Bar
          ctx.fillStyle = 'rgba(0,0,0,0.65)';
          ctx.fillRect(b.x - 12, b.y - 18, 24, 3);
          ctx.fillStyle = '#F43F5E';
          ctx.fillRect(b.x - 12, b.y - 18, 24 * clamp(b.hp / b.maxHp, 0, 1), 3);
        }

        // Player (Spetsnaz Helmet Dot + Barrel)
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle);
        // Aim Laser Sight
        ctx.strokeStyle = 'rgba(245, 158, 11, 0.26)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(14, 0);
        ctx.lineTo(145, 0);
        ctx.stroke();

        ctx.fillStyle = p.hitFlashUntil > now ? '#EF4444' : '#F59E0B';
        ctx.beginPath();
        ctx.arc(0, 0, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#FEF3C7';
        ctx.lineWidth = 2;
        ctx.stroke();
        // Level-3 Visor Stripe & Gun Barrel
        ctx.fillStyle = '#18181B';
        ctx.fillRect(4, -5, 4, 10);
        ctx.fillStyle = '#09090B';
        ctx.fillRect(7, -2.5, 14, 5);
        ctx.restore();

        // Bushes (semi-transparent canopy)
        for (const bush of eng.bushes) {
          ctx.fillStyle = 'rgba(21, 128, 61, 0.58)';
          ctx.beginPath();
          ctx.arc(bush.x, bush.y, bush.r, 0, Math.PI * 2);
          ctx.fill();
        }

        // Bullets & Particles
        for (const bul of eng.bullets) {
          ctx.strokeStyle = bul.color;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(bul.x, bul.y);
          ctx.lineTo(bul.x - bul.vx * 0.018, bul.y - bul.vy * 0.018);
          ctx.stroke();
        }
        for (const pt of eng.particles) {
          ctx.globalAlpha = clamp(pt.life / pt.maxLife, 0, 1);
          ctx.fillStyle = pt.color;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
        }

        // Airdrop Plane Shadow
        if (!eng.airdrop.dropped) {
          ctx.fillStyle = 'rgba(0,0,0,0.35)';
          ctx.beginPath();
          ctx.moveTo(eng.airdrop.planeX + 18, eng.airdrop.planeY);
          ctx.lineTo(eng.airdrop.planeX - 14, eng.airdrop.planeY - 22);
          ctx.lineTo(eng.airdrop.planeX - 8, eng.airdrop.planeY);
          ctx.lineTo(eng.airdrop.planeX - 14, eng.airdrop.planeY + 22);
          ctx.closePath();
          ctx.fill();
        }

        // Blue Zone Perimeter
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(eng.zone.x, eng.zone.y, eng.zone.radius, 0, Math.PI * 2);
        ctx.stroke();

        // Next Safe Zone Ring (White Dashed)
        ctx.save();
        ctx.setLineDash([6, 6]);
        ctx.strokeStyle = 'rgba(255,255,255,0.55)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(eng.zone.x, eng.zone.y, eng.zone.targetRadius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        ctx.restore();

        // Red Zone Screen Vignette if outside
        if (outsideZone) {
          ctx.strokeStyle = 'rgba(239, 68, 68, 0.5)';
          ctx.lineWidth = 10;
          ctx.strokeRect(5, 5, w - 10, h - 10);
        }

        // Top-Right Compact Radar Minimap (64x64)
        const mmSize = 62;
        const mmX = w - mmSize - 8;
        const mmY = 44;
        ctx.fillStyle = 'rgba(11, 15, 23, 0.82)';
        ctx.fillRect(mmX, mmY, mmSize, mmSize);
        ctx.strokeStyle = 'rgba(255,255,255,0.22)';
        ctx.lineWidth = 1;
        ctx.strokeRect(mmX, mmY, mmSize, mmSize);
        const scale = mmSize / WORLD_SIZE;

        // Minimap Zone Circle
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(
          mmX + eng.zone.x * scale,
          mmY + eng.zone.y * scale,
          eng.zone.radius * scale,
          0,
          Math.PI * 2
        );
        ctx.stroke();

        // Minimap Airdrop
        if (eng.airdrop.dropped) {
          ctx.fillStyle = '#EF4444';
          ctx.fillRect(mmX + eng.airdrop.dropX * scale - 2, mmY + eng.airdrop.dropY * scale - 2, 4, 4);
        }

        // Minimap Player Dot
        ctx.fillStyle = '#F59E0B';
        ctx.beginPath();
        ctx.arc(mmX + p.x * scale, mmY + p.y * scale, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // 12. Throttled HUD Sync (~12 Hz to keep React ultra-fast)
      if (now - hudSyncAt >= 80) {
        hudSyncAt = now;
        setHud({
          hp: Math.ceil(p.hp),
          maxHp: p.maxHp,
          armor: Math.ceil(p.armor),
          aliveCount: aliveBots + 1,
          totalCount: 16,
          kills: p.kills,
          damageDealt: p.damageDealt,
          zoneSecLeft: Math.max(0, Math.ceil(eng.zone.phaseDuration - eng.zone.phaseElapsed)),
          zonePhase: eng.zone.phase,
          outsideZone,
          medkits: p.medkits,
          healingPct:
            p.healingUntil > 0
              ? clamp(((1400 - (p.healingUntil - now)) / 1400) * 100, 0, 100)
              : 0,
          reloadingPct:
            p.reloadingUntil > 0
              ? clamp(
                  ((p.reloadDuration - (p.reloadingUntil - now)) / p.reloadDuration) * 100,
                  0,
                  100
                )
              : 0,
          activeSlot: p.activeSlot,
          slots: [
            { ...p.slots[0] },
            p.slots[1] ? { ...p.slots[1] } : null,
          ],
          killFeed: eng.killFeedUntil > now ? eng.killFeedText : null,
          airdropActive: eng.airdrop.dropped,
          rank: aliveBots + 1,
          eliminatedBy: '',
          survivalSec: Math.round((now - eng.startTimeMs) / 1000),
        });
      }

      rafId = requestAnimationFrame(tick);
    };

    if (engineRef.current) {
      engineRef.current.lastFrameMs = performance.now();
    }
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [difficulty, gameState, mapPreset, onLog, onToast, playFx]);

  // Virtual Thumbstick Handlers
  const joyOriginRef = useRef<{ x: number; y: number } | null>(null);
  const handleJoyDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = e.currentTarget.getBoundingClientRect();
    joyOriginRef.current = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    updateJoy(e.clientX, e.clientY);
  };
  const updateJoy = (cx: number, cy: number) => {
    if (!joyOriginRef.current) return;
    const dx = cx - joyOriginRef.current.x;
    const dy = cy - joyOriginRef.current.y;
    const maxR = 26;
    const dist = Math.hypot(dx, dy);
    const clampedDist = Math.min(maxR, dist);
    const ang = Math.atan2(dy, dx);
    const kx = Math.cos(ang) * clampedDist;
    const ky = Math.sin(ang) * clampedDist;
    joyVecRef.current = {
      dx: dist > 4 ? kx / maxR : 0,
      dy: dist > 4 ? ky / maxR : 0,
      active: true,
      knobX: kx,
      knobY: ky,
    };
    setJoyKnobUi({ x: kx, y: ky });
  };
  const handleJoyUp = () => {
    joyOriginRef.current = null;
    joyVecRef.current = { dx: 0, dy: 0, active: false, knobX: 0, knobY: 0 };
    setJoyKnobUi({ x: 0, y: 0 });
  };

  // Canvas Mouse Aim & Fire Handlers
  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.pointerType === 'touch') return;
    const rect = e.currentTarget.getBoundingClientRect();
    mouseAimRef.current.x = ((e.clientX - rect.left) / rect.width) * e.currentTarget.width;
    mouseAimRef.current.y = ((e.clientY - rect.top) / rect.height) * e.currentTarget.height;
    mouseAimRef.current.active = true;
  };

  const activeWeapon = hud.slots[hud.activeSlot] || hud.slots[0];

  return (
    <div className="flex flex-col h-full bg-[#0B0E14] text-slate-100 relative overflow-hidden select-none">
      {/* TITLE / LOBBY MENU */}
      {gameState === 'TITLE_MENU' && (
        <div className="flex-1 flex flex-col justify-between relative overflow-y-auto os-scroll">
          {/* Lobby Hero Artwork */}
          <div className="relative h-52 shrink-0 overflow-hidden bg-gradient-to-br from-amber-900 via-stone-900 to-black">
            {!artError ? (
              <img
                src={LOBBY_ART_URL}
                alt="Sabji Erangel Sunset"
                referrerPolicy="no-referrer"
                onError={() => setArtError(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-gradient-to-b from-amber-600/35 to-stone-950">
                <SabjiLogo className="w-20 h-20" />
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-[#0B0E14] via-black/45 to-black/20" />

            {/* PUBG-Style Horizontal Bar Title Lockup */}
            <div className="absolute bottom-3 left-4 right-4 flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-amber-500 to-orange-700 p-1.5 shadow-lg border border-amber-300/40 shrink-0">
                <SabjiLogo className="w-full h-full" />
              </div>
              <div className="min-w-0">
                <div className="inline-flex flex-col">
                  <div className="h-[2px] w-full bg-amber-400" />
                  <h1 className="text-2xl font-display font-extrabold tracking-widest text-white leading-tight py-0.5">
                    SABJI
                  </h1>
                  <div className="h-[2px] w-full bg-amber-400" />
                </div>
                <p className="text-[11px] text-amber-200/90 mt-1">
                  16-Survivor Tactical Drop · 68.4 MB RAM
                </p>
              </div>
            </div>
          </div>

          {/* Match Configuration */}
          <div className="p-4 space-y-3.5 flex-1 flex flex-col justify-between">
            <div className="space-y-3">
              {/* Career Strip */}
              <div className="grid grid-cols-3 gap-2 text-center bg-[#141923] border border-white/10 rounded-xl py-2.5 px-2">
                <div>
                  <div className="text-sm font-mono font-bold text-white tabular-nums">
                    {careerStats.matches}
                  </div>
                  <div className="text-[10px] text-slate-400">Matches</div>
                </div>
                <div>
                  <div className="text-sm font-mono font-bold text-amber-400 tabular-nums">
                    {careerStats.wins}
                  </div>
                  <div className="text-[10px] text-slate-400">Dinners</div>
                </div>
                <div>
                  <div className="text-sm font-mono font-bold text-emerald-400 tabular-nums">
                    {careerStats.bestKills}
                  </div>
                  <div className="text-[10px] text-slate-400">Best Kills</div>
                </div>
              </div>

              {/* Map Mode */}
              <div className="space-y-1.5">
                <span className="text-[11px] font-semibold text-slate-300">Drop Zone</span>
                <div className="grid grid-cols-2 gap-1.5 p-1 bg-[#141923] rounded-xl border border-white/10">
                  <button
                    onClick={() => setMapPreset('erangel')}
                    className={`py-2 px-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                      mapPreset === 'erangel'
                        ? 'bg-amber-500 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Erangel Fields
                  </button>
                  <button
                    onClick={() => setMapPreset('pochinki')}
                    className={`py-2 px-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                      mapPreset === 'pochinki'
                        ? 'bg-amber-500 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Pochinki Hotdrop
                  </button>
                </div>
              </div>

              {/* Difficulty */}
              <div className="space-y-1.5">
                <span className="text-[11px] font-semibold text-slate-300">Bot Tier</span>
                <div className="grid grid-cols-2 gap-1.5 p-1 bg-[#141923] rounded-xl border border-white/10">
                  <button
                    onClick={() => setDifficulty('casual')}
                    className={`py-1.5 px-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                      difficulty === 'casual'
                        ? 'bg-white/15 text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Casual
                  </button>
                  <button
                    onClick={() => setDifficulty('ace')}
                    className={`py-1.5 px-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                      difficulty === 'ace'
                        ? 'bg-rose-500/80 text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Ace Tier
                  </button>
                </div>
              </div>

              {/* Brief Controls Guide */}
              <div className="text-[11px] text-slate-400 leading-relaxed bg-[#141923]/70 border border-white/5 rounded-xl p-2.5">
                <span className="text-slate-200 font-medium">Controls:</span> Drag the left pad or use WASD to move. Tap Fire (auto-targets nearest enemy) or aim with cursor. Loot M416, Lv.2 Armor, and AWM Airdrops while staying inside the shrinking Blue Zone.
              </div>
            </div>

            <button
              onClick={() => initMatch(mapPreset, difficulty)}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 hover:brightness-110 text-slate-950 font-display font-bold text-sm tracking-wide shadow-lg active:scale-95 transition-transform"
            >
              Start Match
            </button>
          </div>
        </div>
      )}

      {/* ACTIVE ARENA + HUD */}
      {gameState !== 'TITLE_MENU' && (
        <div className="flex-1 flex flex-col relative overflow-hidden">
          {/* Top Unobtrusive HUD */}
          <div className="h-10 px-2.5 bg-[#0D1119]/95 border-b border-white/10 flex items-center justify-between gap-2 shrink-0 z-10">
            <div className="flex items-center gap-2.5 text-[11px] font-mono tabular-nums">
              <span className="text-white font-bold">
                ALIVE <span className="text-amber-400">{hud.aliveCount}</span>
              </span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span className="text-slate-200">
                KILLS <span className="text-emerald-400 font-bold">{hud.kills}</span>
              </span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span className={hud.outsideZone ? 'text-rose-400 font-bold' : 'text-sky-300'}>
                Z{hud.zonePhase} {String(Math.floor(hud.zoneSecLeft / 60))}:{String(hud.zoneSecLeft % 60).padStart(2, '0')}
              </span>
            </div>

            <div className="flex items-center gap-1">
              <button
                onClick={() => setMuted((m) => !m)}
                aria-label={muted ? 'Unmute audio' : 'Mute audio'}
                className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-slate-200"
              >
                {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
              </button>
              <button
                onClick={() =>
                  setGameState((s) => (s === 'PLAYING' ? 'PAUSED' : s === 'PAUSED' ? 'PLAYING' : s))
                }
                aria-label="Pause game"
                className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-slate-200"
              >
                {gameState === 'PAUSED' ? (
                  <Play className="w-3.5 h-3.5" />
                ) : (
                  <Pause className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          </div>

          {/* Kill Feed / Zone Warning Strip */}
          {(hud.killFeed || hud.outsideZone) && gameState === 'PLAYING' && (
            <div className="pointer-events-none absolute top-11 left-2.5 right-20 z-10 space-y-1">
              {hud.outsideZone && (
                <div className="text-[10px] font-semibold text-rose-200 bg-rose-950/85 border border-rose-500/40 px-2 py-0.5 rounded inline-block">
                  Outside Safe Zone — Move inward
                </div>
              )}
              {hud.killFeed && (
                <div className="text-[10px] font-medium text-amber-100 bg-black/75 border border-amber-500/30 px-2 py-0.5 rounded truncate">
                  {hud.killFeed}
                </div>
              )}
            </div>
          )}

          {/* Main Arena Canvas */}
          <div className="relative flex-1 bg-[#1A2417] overflow-hidden">
            <canvas
              ref={canvasRef}
              width={346}
              height={420}
              onPointerMove={handleCanvasPointerMove}
              onPointerDown={(e) => {
                if (e.pointerType !== 'touch') {
                  mouseAimRef.current.firing = true;
                }
              }}
              onPointerUp={() => {
                mouseAimRef.current.firing = false;
              }}
              onPointerLeave={() => {
                mouseAimRef.current.firing = false;
                mouseAimRef.current.active = false;
              }}
              className="w-full h-full block cursor-crosshair touch-none"
            />

            {/* Touch Thumbstick (Bottom-Left) */}
            {gameState === 'PLAYING' && (
              <div
                onPointerDown={handleJoyDown}
                onPointerMove={(e) => joyOriginRef.current && updateJoy(e.clientX, e.clientY)}
                onPointerUp={handleJoyUp}
                onPointerCancel={handleJoyUp}
                className="absolute bottom-3 left-3 w-20 h-20 rounded-full bg-black/45 border border-white/20 flex items-center justify-center touch-none"
              >
                <div
                  className="w-9 h-9 rounded-full bg-amber-400/90 border border-white/50 shadow-md pointer-events-none"
                  style={{
                    transform: `translate(${joyKnobUi.x}px, ${joyKnobUi.y}px)`,
                  }}
                />
              </div>
            )}

            {/* Touch Fire + Quick Action Pad (Bottom-Right) */}
            {gameState === 'PLAYING' && (
              <div className="absolute bottom-3 right-3 flex items-end gap-2">
                <button
                  onClick={triggerReload}
                  className="w-11 h-11 rounded-full bg-black/65 border border-white/25 text-[10px] font-bold text-white flex flex-col items-center justify-center active:scale-90"
                  title="Reload (R)"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{hud.reloadingPct > 0 ? `${Math.round(hud.reloadingPct)}%` : 'RLD'}</span>
                </button>
                <button
                  onPointerDown={() => {
                    touchFiringRef.current = true;
                  }}
                  onPointerUp={() => {
                    touchFiringRef.current = false;
                  }}
                  onPointerCancel={() => {
                    touchFiringRef.current = false;
                  }}
                  onPointerLeave={() => {
                    touchFiringRef.current = false;
                  }}
                  aria-label="Fire weapon"
                  className="w-16 h-16 rounded-full bg-gradient-to-br from-amber-500 to-orange-600 border-2 border-amber-200/70 text-slate-950 font-bold shadow-xl flex flex-col items-center justify-center active:scale-90 touch-none"
                >
                  <Crosshair className="w-6 h-6" />
                  <span className="text-[9px] font-extrabold tracking-wider">FIRE</span>
                </button>
              </div>
            )}
          </div>

          {/* Bottom Weapon & Vitals Bar */}
          <div className="bg-[#0D1119] border-t border-white/10 px-2.5 py-2 space-y-1.5 shrink-0">
            {/* HP & Armor Bars with Explicit Counts */}
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-0.5">
                <div className="flex items-center justify-between text-[10px] font-mono tabular-nums">
                  <span className="text-emerald-400 flex items-center gap-1">
                    <Heart className="w-3 h-3" />
                    HP
                  </span>
                  <span className="text-white">{hud.hp}/100</span>
                </div>
                <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full transition-all duration-150 ${
                      hud.hp > 45 ? 'bg-emerald-500' : hud.hp > 20 ? 'bg-amber-500' : 'bg-rose-500'
                    }`}
                    style={{ width: `${hud.hp}%` }}
                  />
                </div>
              </div>

              <div className="space-y-0.5">
                <div className="flex items-center justify-between text-[10px] font-mono tabular-nums">
                  <span className="text-sky-400 flex items-center gap-1">
                    <Shield className="w-3 h-3" />
                    ARMOR
                  </span>
                  <span className="text-white">{hud.armor}%</span>
                </div>
                <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-sky-500 transition-all duration-150"
                    style={{ width: `${hud.armor}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Weapon Slots & Medkit Button */}
            <div className="flex items-center gap-1.5">
              {([0, 1] as const).map((slotIdx) => {
                const slot = hud.slots[slotIdx];
                const isSelected = hud.activeSlot === slotIdx;
                return (
                  <button
                    key={slotIdx}
                    disabled={!slot}
                    onClick={() => switchWeapon(slotIdx)}
                    className={`flex-1 py-1.5 px-2 rounded-lg border text-left transition-colors ${
                      !slot
                        ? 'bg-[#141923]/50 border-white/5 text-slate-600'
                        : isSelected
                        ? 'bg-amber-500/15 border-amber-400/60 text-white'
                        : 'bg-[#141923] border-white/10 text-slate-300 hover:text-white'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[10.5px] font-semibold">
                      <span>{slot ? WEAPONS[slot.weaponId].name : 'Empty Slot'}</span>
                      {slot && (
                        <span className="font-mono text-amber-300 tabular-nums">
                          {slot.mag}/{slot.reserve}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}

              <button
                onClick={triggerHeal}
                disabled={hud.medkits <= 0 || hud.hp >= hud.maxHp}
                className="py-1.5 px-2.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/35 disabled:opacity-40 border border-emerald-500/40 text-[10.5px] font-semibold text-emerald-200 whitespace-nowrap shrink-0 tabular-nums"
              >
                {hud.healingPct > 0 ? `Heal ${Math.round(hud.healingPct)}%` : `Medkit (${hud.medkits})`}
              </button>
            </div>
          </div>

          {/* PAUSE MODAL */}
          {gameState === 'PAUSED' && (
            <div className="absolute inset-0 z-30 bg-black/80 backdrop-blur-sm flex items-center justify-center p-5">
              <div className="w-full max-w-[260px] rounded-2xl bg-[#141923] border border-white/15 p-4 text-center space-y-3">
                <h2 className="text-base font-display font-bold text-white">Match Paused</h2>
                <p className="text-xs text-slate-400">
                  {hud.aliveCount} survivors remaining · {WEAPONS[activeWeapon.weaponId].name} equipped
                </p>
                <div className="space-y-2 pt-1">
                  <button
                    onClick={() => setGameState('PLAYING')}
                    className="w-full py-2.5 rounded-xl bg-amber-500 text-slate-950 font-semibold text-xs"
                  >
                    Resume Match
                  </button>
                  <button
                    onClick={() => initMatch(mapPreset, difficulty)}
                    className="w-full py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white font-semibold text-xs"
                  >
                    Restart Match
                  </button>
                  <button
                    onClick={() => setGameState('TITLE_MENU')}
                    className="w-full py-2 rounded-xl bg-transparent hover:bg-white/5 text-slate-400 text-xs"
                  >
                    Exit to Lobby
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* VICTORY / GAME OVER MODAL */}
          {(gameState === 'VICTORY' || gameState === 'GAME_OVER') && (
            <div className="absolute inset-0 z-30 bg-black/85 backdrop-blur-md flex items-center justify-center p-5">
              <div className="w-full rounded-2xl bg-[#141923] border border-amber-500/35 p-5 text-center space-y-4 shadow-2xl">
                <div
                  className={`w-12 h-12 rounded-2xl mx-auto flex items-center justify-center ${
                    gameState === 'VICTORY'
                      ? 'bg-amber-500/20 text-amber-400 border border-amber-400/40'
                      : 'bg-rose-500/20 text-rose-400 border border-rose-400/40'
                  }`}
                >
                  {gameState === 'VICTORY' ? (
                    <Trophy className="w-6 h-6" />
                  ) : (
                    <SabjiLogo className="w-8 h-8" />
                  )}
                </div>

                <div className="space-y-1">
                  <div className="text-[11px] font-mono text-amber-400 tabular-nums">
                    RANK #{hud.rank} / {hud.totalCount}
                  </div>
                  <h2 className="text-lg font-display font-extrabold text-white">
                    {gameState === 'VICTORY'
                      ? 'Winner Winner Sabji Dinner!'
                      : 'Better Luck Next Time'}
                  </h2>
                  {gameState === 'GAME_OVER' && hud.eliminatedBy && (
                    <p className="text-xs text-rose-300">Eliminated by {hud.eliminatedBy}</p>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-2 bg-[#0B0E14] rounded-xl p-2.5 border border-white/10">
                  <div>
                    <div className="text-sm font-mono font-bold text-white tabular-nums">
                      {hud.kills}
                    </div>
                    <div className="text-[10px] text-slate-400">Kills</div>
                  </div>
                  <div>
                    <div className="text-sm font-mono font-bold text-amber-400 tabular-nums">
                      {hud.damageDealt}
                    </div>
                    <div className="text-[10px] text-slate-400">Damage</div>
                  </div>
                  <div>
                    <div className="text-sm font-mono font-bold text-sky-300 tabular-nums">
                      {hud.survivalSec}s
                    </div>
                    <div className="text-[10px] text-slate-400">Survived</div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => initMatch(mapPreset, difficulty)}
                    className="flex-1 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs whitespace-nowrap"
                  >
                    Play Again
                  </button>
                  <button
                    onClick={() => setGameState('TITLE_MENU')}
                    className="py-2.5 px-4 rounded-xl bg-white/10 hover:bg-white/15 text-white font-semibold text-xs whitespace-nowrap"
                  >
                    Lobby
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
