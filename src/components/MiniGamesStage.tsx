import React, { useEffect, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import type { GameType } from '../types';

interface MiniGamesStageProps {
  activeGame: GameType;
  onSelectGame: (game: GameType) => void;
}

const GAME_OPTIONS: Array<{ id: GameType; label: string }> = [
  { id: 'pool', label: '8 Ball Pool' },
  { id: 'colors', label: 'Four Colors' },
  { id: 'golf', label: 'Mini Golf' },
];

export const MiniGamesStage: React.FC<MiniGamesStageProps> = ({
  activeGame,
  onSelectGame,
}) => {
  return (
    <div className="w-full h-full flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          role="tablist"
          aria-label="Oyun seçimi"
          className="inline-flex items-center gap-1 p-1 rounded-xl bg-amber-950/8 dark:bg-white/6 border border-amber-950/10 dark:border-white/10"
        >
          {GAME_OPTIONS.map((g) => (
            <button
              key={g.id}
              type="button"
              role="tab"
              aria-selected={activeGame === g.id}
              onClick={() => onSelectGame(g.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                activeGame === g.id
                  ? 'bg-white dark:bg-slate-800 text-amber-950 dark:text-emerald-300 shadow-sm'
                  : 'text-amber-900/70 dark:text-slate-400 hover:text-amber-950 dark:hover:text-white'
              }`}
            >
              {g.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 min-h-[340px] rounded-2xl overflow-hidden onyx-glass p-3 sm:p-4 flex flex-col">
        {activeGame === 'pool' && <PoolCanvasGame />}
        {activeGame === 'colors' && <FourColorsCardGame />}
        {activeGame === 'golf' && <MiniGolfCanvasGame />}
      </div>
    </div>
  );
};

// ==========================================
// 1. 8 BALL POOL (CANVAS PHYSICS)
// ==========================================

interface Ball {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  num: number;
  potted: boolean;
}

function createInitialPoolBalls(): Ball[] {
  const cue: Ball = { x: 180, y: 170, vx: 0, vy: 0, color: '#F8FAFC', num: 0, potted: false };
  const rackColors = [
    '#EAB308', '#2563EB', '#DC2626', '#7C3AED', '#EA580C',
    '#16A34A', '#991B1B', '#0F172A', '#FACC15', '#3B82F6',
  ];
  const balls: Ball[] = [cue];
  let idx = 0;
  const startX = 470;
  const startY = 170;
  const r = 11;
  for (let col = 0; col < 4; col++) {
    for (let row = 0; row <= col; row++) {
      const bx = startX + col * (r * 1.85);
      const by = startY - (col * r) + row * (r * 2.08);
      balls.push({
        x: bx,
        y: by,
        vx: 0,
        vy: 0,
        color: rackColors[idx % rackColors.length],
        num: idx + 1,
        potted: false,
      });
      idx++;
    }
  }
  return balls;
}

const PoolCanvasGame: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const ballsRef = useRef<Ball[]>(createInitialPoolBalls());
  const dragRef = useRef<{ active: boolean; x: number; y: number }>({ active: false, x: 0, y: 0 });
  const [shots, setShots] = useState(0);
  const [pottedCount, setPottedCount] = useState(0);

  const resetTable = () => {
    ballsRef.current = createInitialPoolBalls();
    setShots(0);
    setPottedCount(0);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 680;
    const H = 340;
    const margin = 24;
    const r = 11;
    const pockets = [
      { x: margin, y: margin },
      { x: W / 2, y: margin - 4 },
      { x: W - margin, y: margin },
      { x: margin, y: H - margin },
      { x: W / 2, y: H - margin + 4 },
      { x: W - margin, y: H - margin },
    ];

    let raf = 0;
    const loop = () => {
      const balls = ballsRef.current;
      let potted = 0;

      // Physics step
      for (const b of balls) {
        if (b.potted) {
          if (b.num !== 0) potted++;
          continue;
        }
        b.x += b.vx;
        b.y += b.vy;
        b.vx *= 0.985;
        b.vy *= 0.985;
        if (Math.hypot(b.vx, b.vy) < 0.05) {
          b.vx = 0;
          b.vy = 0;
        }

        // Cushion bounce
        if (b.x - r < margin) {
          b.x = margin + r;
          b.vx = Math.abs(b.vx) * 0.88;
        } else if (b.x + r > W - margin) {
          b.x = W - margin - r;
          b.vx = -Math.abs(b.vx) * 0.88;
        }
        if (b.y - r < margin) {
          b.y = margin + r;
          b.vy = Math.abs(b.vy) * 0.88;
        } else if (b.y + r > H - margin) {
          b.y = H - margin - r;
          b.vy = -Math.abs(b.vy) * 0.88;
        }

        // Pocket detection
        for (const p of pockets) {
          if (Math.hypot(b.x - p.x, b.y - p.y) < 18) {
            if (b.num === 0) {
              b.x = 180;
              b.y = 170;
              b.vx = 0;
              b.vy = 0;
            } else {
              b.potted = true;
              b.vx = 0;
              b.vy = 0;
            }
          }
        }
      }

      // Elastic ball-to-ball collisions
      for (let i = 0; i < balls.length; i++) {
        for (let j = i + 1; j < balls.length; j++) {
          const a = balls[i];
          const b = balls[j];
          if (a.potted || b.potted) continue;
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 0 && dist < r * 2) {
            const nx = dx / dist;
            const ny = dy / dist;
            const overlap = r * 2 - dist;
            a.x -= nx * (overlap / 2);
            a.y -= ny * (overlap / 2);
            b.x += nx * (overlap / 2);
            b.y += ny * (overlap / 2);

            const dvx = a.vx - b.vx;
            const dvy = a.vy - b.vy;
            const relVel = dvx * nx + dvy * ny;
            if (relVel > 0) {
              a.vx -= relVel * nx;
              a.vy -= relVel * ny;
              b.vx += relVel * nx;
              b.vy += relVel * ny;
            }
          }
        }
      }

      setPottedCount((prev) => (prev !== potted ? potted : prev));

      // Draw Table
      ctx.fillStyle = '#3b2314';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#0f5132';
      ctx.fillRect(margin, margin, W - margin * 2, H - margin * 2);
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(margin + 1, margin + 1, W - margin * 2 - 2, H - margin * 2 - 2);

      // Pockets
      for (const p of pockets) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, 15, 0, Math.PI * 2);
        ctx.fillStyle = '#05080d';
        ctx.fill();
      }

      // Aim guide
      const cue = balls[0];
      if (dragRef.current.active && cue && !cue.potted) {
        ctx.beginPath();
        ctx.moveTo(cue.x, cue.y);
        ctx.lineTo(dragRef.current.x, dragRef.current.y);
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.85)';
        ctx.lineWidth = 2.5;
        ctx.setLineDash([5, 5]);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Balls
      for (const b of balls) {
        if (b.potted) continue;
        ctx.beginPath();
        ctx.arc(b.x, b.y, r, 0, Math.PI * 2);
        ctx.fillStyle = b.color;
        ctx.fill();
        ctx.strokeStyle = 'rgba(0,0,0,0.35)';
        ctx.lineWidth = 1;
        ctx.stroke();

        if (b.num > 0) {
          ctx.fillStyle = '#FFFFFF';
          ctx.font = 'bold 9px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(String(b.num), b.x, b.y + 0.5);
        }
      }

      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  const getPointerPos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * 680,
      y: ((e.clientY - rect.top) / rect.height) * 340,
    };
  };

  return (
    <div className="flex flex-col gap-3 h-full">
      <div className="flex items-center justify-between gap-3 text-xs">
        <span className="text-amber-950/75 dark:text-slate-300">
          Beyaz topa basılı tutup geri çekerek vuruş yapın
        </span>
        <div className="flex items-center gap-3 font-mono">
          <span>Vuruş: {shots}</span>
          <span>Giren: {pottedCount}/10</span>
          <button
            type="button"
            onClick={resetTable}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-950/10 dark:bg-white/10 hover:bg-amber-950/15 dark:hover:bg-white/15 cursor-pointer"
          >
            <RotateCcw size={12} />
            Sıfırla
          </button>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center">
        <canvas
          ref={canvasRef}
          width={680}
          height={340}
          onPointerDown={(e) => {
            const pos = getPointerPos(e);
            dragRef.current = { active: true, x: pos.x, y: pos.y };
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            if (!dragRef.current.active) return;
            const pos = getPointerPos(e);
            dragRef.current.x = pos.x;
            dragRef.current.y = pos.y;
          }}
          onPointerUp={(e) => {
            if (!dragRef.current.active) return;
            const pos = getPointerPos(e);
            const cue = ballsRef.current[0];
            if (cue && Math.hypot(cue.vx, cue.vy) < 0.2) {
              const dx = cue.x - pos.x;
              const dy = cue.y - pos.y;
              const power = Math.min(18, Math.hypot(dx, dy) * 0.14);
              const angle = Math.atan2(dy, dx);
              cue.vx = Math.cos(angle) * power;
              cue.vy = Math.sin(angle) * power;
              setShots((s) => s + 1);
            }
            dragRef.current.active = false;
          }}
          className="w-full max-w-[680px] aspect-[2/1] rounded-xl shadow-lg cursor-crosshair touch-none"
        />
      </div>
    </div>
  );
};

// ==========================================
// 2. FOUR COLORS (UNO-STYLE CARD SHEDDING)
// ==========================================

type CardColor = 'red' | 'blue' | 'emerald' | 'amber';
interface UnoCard {
  id: string;
  color: CardColor;
  value: string;
}

const COLORS: CardColor[] = ['red', 'blue', 'emerald', 'amber'];
const VALUES = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '+2', 'Pas'];

function randomCard(): UnoCard {
  return {
    id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    color: COLORS[Math.floor(Math.random() * COLORS.length)],
    value: VALUES[Math.floor(Math.random() * VALUES.length)],
  };
}

const CARD_BG: Record<CardColor, string> = {
  red: 'bg-rose-600 border-rose-300/50',
  blue: 'bg-sky-600 border-sky-300/50',
  emerald: 'bg-emerald-600 border-emerald-300/50',
  amber: 'bg-amber-500 border-amber-200/60',
};

const FourColorsCardGame: React.FC = () => {
  const [hand, setHand] = useState<UnoCard[]>(() => Array.from({ length: 6 }, randomCard));
  const [botCount, setBotCount] = useState(6);
  const [topCard, setTopCard] = useState<UnoCard>(() => ({
    id: 'start',
    color: 'emerald',
    value: '5',
  }));
  const [note, setNote] = useState('Aynı renk veya aynı sembollü kartı oynayın.');

  const resetGame = () => {
    setHand(Array.from({ length: 6 }, randomCard));
    setBotCount(6);
    setTopCard(randomCard());
    setNote('Yeni el başlatıldı.');
  };

  const playCard = (card: UnoCard) => {
    if (card.color !== topCard.color && card.value !== topCard.value) {
      setNote('Bu kart ortadaki kartla eşleşmiyor!');
      return;
    }
    const nextHand = hand.filter((c) => c.id !== card.id);
    setHand(nextHand);
    setTopCard(card);

    if (nextHand.length === 0) {
      setNote('Tebrikler! Tüm kartları bitirdiniz.');
      return;
    }

    if (card.value === '+2') {
      setBotCount((c) => c + 2);
      setNote('Rakip +2 kart çekti, sıra tekrar sizde!');
      return;
    }

    // Simulated quick opponent move
    window.setTimeout(() => {
      setBotCount((c) => Math.max(0, c - 1));
      setNote('Sıra sizde.');
    }, 350);
  };

  const drawCard = () => {
    setHand((prev) => [...prev, randomCard()]);
    setNote('Desteden 1 kart çektiniz.');
  };

  return (
    <div className="flex flex-col justify-between gap-4 h-full">
      <div className="flex items-center justify-between gap-3 text-xs">
        <span className="text-amber-950/80 dark:text-slate-300 font-medium">{note}</span>
        <div className="flex items-center gap-3 font-mono shrink-0">
          <span>Rakip: {botCount} kart</span>
          <button
            type="button"
            onClick={resetGame}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-950/10 dark:bg-white/10 cursor-pointer"
          >
            <RotateCcw size={12} />
            Yeni El
          </button>
        </div>
      </div>

      {/* Center Pile */}
      <div className="flex items-center justify-center gap-6 py-4">
        <button
          type="button"
          onClick={drawCard}
          className="w-20 h-28 rounded-2xl border-2 border-dashed border-amber-900/30 dark:border-white/25 bg-amber-950/10 dark:bg-white/5 flex flex-col items-center justify-center text-xs font-semibold text-amber-950 dark:text-slate-200 hover:scale-105 transition-transform cursor-pointer"
        >
          <span>Kart Çek</span>
          <span className="text-[10px] opacity-70 mt-1">+1</span>
        </button>

        <div
          className={`w-22 h-30 rounded-2xl border-2 shadow-xl flex items-center justify-center text-white font-display text-2xl font-extrabold ${CARD_BG[topCard.color]}`}
        >
          {topCard.value}
        </div>
      </div>

      {/* Player Hand */}
      <div className="flex flex-wrap items-center justify-center gap-2">
        {hand.map((card) => {
          const playable = card.color === topCard.color || card.value === topCard.value;
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => playCard(card)}
              className={`w-14 h-20 rounded-xl border-2 text-white font-display text-lg font-bold flex items-center justify-center transition-transform cursor-pointer ${
                CARD_BG[card.color]
              } ${playable ? 'hover:-translate-y-1.5 ring-2 ring-white/60' : 'opacity-60'}`}
            >
              {card.value}
            </button>
          );
        })}
      </div>
    </div>
  );
};

// ==========================================
// 3. MINI GOLF (CANVAS PUTTER)
// ==========================================

const MiniGolfCanvasGame: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const ballRef = useRef({ x: 90, y: 170, vx: 0, vy: 0 });
  const dragRef = useRef({ active: false, x: 0, y: 0 });
  const [strokes, setStrokes] = useState(0);
  const [holed, setHoled] = useState(false);

  const resetHole = () => {
    ballRef.current = { x: 90, y: 170, vx: 0, vy: 0 };
    setStrokes(0);
    setHoled(false);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 680;
    const H = 340;
    const hole = { x: 590, y: 170, r: 15 };
    const obstacle = { x: 340, y: 115, w: 22, h: 110 };

    let raf = 0;
    const loop = () => {
      const ball = ballRef.current;
      ball.x += ball.vx;
      ball.y += ball.vy;
      ball.vx *= 0.975;
      ball.vy *= 0.975;
      if (Math.hypot(ball.vx, ball.vy) < 0.05) {
        ball.vx = 0;
        ball.vy = 0;
      }

      // Outer walls
      if (ball.x - 8 < 20) { ball.x = 28; ball.vx = Math.abs(ball.vx) * 0.85; }
      if (ball.x + 8 > W - 20) { ball.x = W - 28; ball.vx = -Math.abs(ball.vx) * 0.85; }
      if (ball.y - 8 < 20) { ball.y = 28; ball.vy = Math.abs(ball.vy) * 0.85; }
      if (ball.y + 8 > H - 20) { ball.y = H - 28; ball.vy = -Math.abs(ball.vy) * 0.85; }

      // Obstacle bounce
      if (
        ball.x + 8 > obstacle.x &&
        ball.x - 8 < obstacle.x + obstacle.w &&
        ball.y + 8 > obstacle.y &&
        ball.y - 8 < obstacle.y + obstacle.h
      ) {
        ball.vx *= -0.9;
        ball.x += ball.vx > 0 ? 6 : -6;
      }

      // Hole check
      if (Math.hypot(ball.x - hole.x, ball.y - hole.y) < hole.r && Math.hypot(ball.vx, ball.vy) < 6) {
        ball.vx = 0;
        ball.vy = 0;
        ball.x = hole.x;
        ball.y = hole.y;
        setHoled(true);
      }

      // Draw course
      ctx.fillStyle = '#064e3b';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#10b981';
      ctx.fillRect(20, 20, W - 40, H - 40);

      // Obstacle bumper
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(obstacle.x, obstacle.y, obstacle.w, obstacle.h);

      // Hole & flag
      ctx.beginPath();
      ctx.arc(hole.x, hole.y, hole.r, 0, Math.PI * 2);
      ctx.fillStyle = '#090d16';
      ctx.fill();

      // Aim vector
      if (dragRef.current.active) {
        ctx.beginPath();
        ctx.moveTo(ball.x, ball.y);
        ctx.lineTo(dragRef.current.x, dragRef.current.y);
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }

      // Golf ball
      ctx.beginPath();
      ctx.arc(ball.x, ball.y, 8, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();

      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  const getPointerPos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * 680,
      y: ((e.clientY - rect.top) / rect.height) * 340,
    };
  };

  return (
    <div className="flex flex-col gap-3 h-full">
      <div className="flex items-center justify-between gap-3 text-xs">
        <span className="text-amber-950/75 dark:text-slate-300">
          {holed ? `Deliğe girdi! Toplam ${strokes} vuruş.` : 'Topu deliğe sokmak için sürükleyip bırakın'}
        </span>
        <div className="flex items-center gap-3 font-mono">
          <span>Vuruş: {strokes}</span>
          <button
            type="button"
            onClick={resetHole}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-950/10 dark:bg-white/10 cursor-pointer"
          >
            <RotateCcw size={12} />
            Sıfırla
          </button>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center">
        <canvas
          ref={canvasRef}
          width={680}
          height={340}
          onPointerDown={(e) => {
            if (holed) return;
            const pos = getPointerPos(e);
            dragRef.current = { active: true, x: pos.x, y: pos.y };
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            if (!dragRef.current.active) return;
            const pos = getPointerPos(e);
            dragRef.current.x = pos.x;
            dragRef.current.y = pos.y;
          }}
          onPointerUp={(e) => {
            if (!dragRef.current.active) return;
            const pos = getPointerPos(e);
            const b = ballRef.current;
            const dx = b.x - pos.x;
            const dy = b.y - pos.y;
            const power = Math.min(16, Math.hypot(dx, dy) * 0.13);
            const angle = Math.atan2(dy, dx);
            b.vx = Math.cos(angle) * power;
            b.vy = Math.sin(angle) * power;
            setStrokes((s) => s + 1);
            dragRef.current.active = false;
          }}
          className="w-full max-w-[680px] aspect-[2/1] rounded-xl shadow-lg cursor-crosshair touch-none"
        />
      </div>
    </div>
  );
};
