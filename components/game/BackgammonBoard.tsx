"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useBackgammon } from "@/hooks/useBackgammon";
import type { Player, GameState } from "@/types/game";
import styles from "./BackgammonBoard.module.css";

// ─── Computer AI — Expert level ──────────────────────────────────────────────

function getUnusedDice(state: GameState): number[] {
  return state.dice.filter((_, i) => !state.usedDice[i]);
}

function computeValidMovesForAI(fromIndex: number, isFromBar: boolean, state: GameState): number[] {
  const { points, dice, usedDice, bar } = state;
  const player: Player = 2;
  const unusedDice = dice.filter((_, i) => !usedDice[i]);
  const seen = new Set<number>();

  if (bar.p2 > 0 && !isFromBar) return [];

  if (isFromBar) {
    for (const die of unusedDice) {
      const idx = die - 1;
      if (idx >= 0 && idx < 6) {
        const pt = points[idx];
        if (!pt.player || pt.player === player || pt.checkers <= 1) seen.add(idx);
      }
    }
    return Array.from(seen);
  }

  if (points[fromIndex].player !== player || points[fromIndex].checkers === 0) return [];

  let allHome = bar.p2 === 0;
  if (allHome) {
    for (let i = 0; i < 18; i++) {
      if (points[i].player === 2 && points[i].checkers > 0) { allHome = false; break; }
    }
  }

  for (const die of unusedDice) {
    const dest = fromIndex + die;
    if (allHome && dest > 23) { seen.add(24); continue; }
    if (dest < 0 || dest > 23) continue;
    const pt = points[dest];
    if (!pt.player || pt.player === player || pt.checkers <= 1) seen.add(dest);
  }

  return Array.from(seen);
}

// Simulate AI move, properly marking which die was used
function simulateAIMove(state: GameState, fromIndex: number, toIndex: number, isBar: boolean): GameState {
  const newPoints = state.points.map(p => ({ ...p }));
  const newBar = { ...state.bar };
  const newBearOff = { ...state.bearOff };
  const newUsedDice = [...state.usedDice];

  // Find the die value used for this move
  let dieVal = 0;
  if (isBar) {
    dieVal = toIndex + 1; // P2 bar entry: die=1 → index 0
  } else if (toIndex === 24) {
    // Bear-off: find smallest unused die that reaches
    for (let i = 0; i < state.dice.length; i++) {
      if (!newUsedDice[i]) { dieVal = state.dice[i]; break; }
    }
  } else {
    dieVal = toIndex - fromIndex;
  }

  // Mark first matching unused die
  for (let i = 0; i < state.dice.length; i++) {
    if (!newUsedDice[i] && state.dice[i] === dieVal) { newUsedDice[i] = true; break; }
  }

  if (isBar) {
    newBar.p2 = Math.max(0, newBar.p2 - 1);
  } else {
    newPoints[fromIndex].checkers--;
    if (newPoints[fromIndex].checkers === 0) newPoints[fromIndex].player = null;
  }

  if (toIndex === 24) {
    newBearOff.p2++;
  } else if (newPoints[toIndex].player === 1 && newPoints[toIndex].checkers === 1) {
    newBar.p1++;
    newPoints[toIndex] = { player: 2, checkers: 1 };
  } else {
    newPoints[toIndex] = { player: 2, checkers: (newPoints[toIndex].checkers || 0) + 1 };
  }

  return { ...state, points: newPoints, bar: newBar, bearOff: newBearOff, usedDice: newUsedDice };
}

// Get all distinct valid moves for AI in current state
function getAllAIMoves(state: GameState): Array<{ from: number; to: number; isBar: boolean }> {
  const { points, bar } = state;
  const result: Array<{ from: number; to: number; isBar: boolean }> = [];
  const seen = new Set<string>();

  const add = (from: number, to: number, isBar: boolean) => {
    const k = `${from}:${to}`;
    if (!seen.has(k)) { seen.add(k); result.push({ from, to, isBar }); }
  };

  if (bar.p2 > 0) {
    for (const to of computeValidMovesForAI(0, true, state)) add(-100, to, true);
    return result;
  }

  for (let i = 0; i < 24; i++) {
    if (points[i].player !== 2 || points[i].checkers === 0) continue;
    for (const to of computeValidMovesForAI(i, false, state)) add(i, to, false);
  }
  return result;
}

// Is the game in a pure race (no more contact)?
function isRacingGame(state: GameState): boolean {
  const { points, bar } = state;
  if (bar.p1 > 0 || bar.p2 > 0) return false;
  let p2Backmost = -1;
  let p1Backmost = 24;
  for (let i = 0; i < 24; i++) {
    if (points[i].player === 2 && points[i].checkers > 0 && p2Backmost < 0) p2Backmost = i;
  }
  for (let i = 23; i >= 0; i--) {
    if (points[i].player === 1 && points[i].checkers > 0) { p1Backmost = i; break; }
  }
  return p2Backmost > p1Backmost;
}

// Expert position evaluation from P2's perspective
function evaluatePositionExpert(state: GameState): number {
  const { points, bar, bearOff } = state;
  let score = 0;
  const racing = isRacingGame(state);

  // 1. Net pip count (most important metric)
  let p2Pips = bar.p2 * 25;
  let p1Pips = bar.p1 * 25;
  for (let i = 0; i < 24; i++) {
    if (points[i].player === 2 && points[i].checkers > 0) p2Pips += points[i].checkers * (24 - i);
    if (points[i].player === 1 && points[i].checkers > 0) p1Pips += points[i].checkers * (i + 1);
  }
  score += (p1Pips - p2Pips) * (racing ? 2.5 : 1.5);

  // 2. Bear-off progress
  score += bearOff.p2 * 22;

  // 3. Bar effect
  score += bar.p1 * 30;
  score -= bar.p2 * 26;

  if (racing) return score;

  // 4. Made points — strategic value by position
  const POINT_BONUS: Record<number, number> = {
    19: 14, // P2's 5-point (most valuable)
    18: 12, // P2's 6-point
    20: 10, // P2's 4-point
    17: 11, // P2's bar-point (index 17)
    21: 8,
    22: 6,
    23: 4,
    12: 7, 11: 6, // mid-board
  };

  for (let i = 0; i < 24; i++) {
    if (points[i].player === 2 && points[i].checkers >= 2) {
      score += 6 + (POINT_BONUS[i] ?? 0);
    }
    // Stacking penalty
    if (points[i].player === 2 && points[i].checkers > 4) {
      score -= (points[i].checkers - 4) * 5;
    }
  }

  // 5. Prime analysis — exponential bonus for consecutive made points
  let maxPrime = 0, cur = 0, primeAnchor = -1;
  for (let i = 0; i < 24; i++) {
    if (points[i].player === 2 && points[i].checkers >= 2) {
      if (cur === 0) primeAnchor = i;
      cur++;
      maxPrime = Math.max(maxPrime, cur);
    } else { cur = 0; }
  }
  const primeBonus = [0, 0, 0, 18, 40, 80, 160];
  score += primeBonus[Math.min(maxPrime, 6)];

  // Bonus if P1 checkers are trapped behind our prime
  if (maxPrime >= 4 && primeAnchor >= 0) {
    let trapped = bar.p1;
    for (let i = 0; i < primeAnchor; i++) {
      if (points[i].player === 1) trapped += points[i].checkers;
    }
    // Check if prime spans P1's anchor — multiply trapped bonus by 1.5
    let p1HasAnchorBehindPrime = false;
    for (let i = 0; i < primeAnchor; i++) {
      if (points[i].player === 1 && points[i].checkers >= 2) { p1HasAnchorBehindPrime = true; break; }
    }
    const trappedMultiplier = p1HasAnchorBehindPrime ? 1.5 : 1;
    score += trapped * maxPrime * 4 * trappedMultiplier;
  }

  // 6. Anchor in P1's home board (indices 0-5)
  const ANCHOR_BONUS: Record<number, number> = { 4: 20, 3: 22, 2: 16, 1: 14, 5: 16, 0: 12 };
  // Mutual holding game: both have anchors in each other's home board — detect & adjust
  let p2HasAnchor = false;
  for (let i = 0; i < 6; i++) {
    if (points[i].player === 2 && points[i].checkers >= 2) { p2HasAnchor = true; break; }
  }
  let p1HasAnchor = false;
  for (let i = 18; i < 24; i++) {
    if (points[i].player === 1 && points[i].checkers >= 2) { p1HasAnchor = true; break; }
  }
  const mutualHolding = p2HasAnchor && p1HasAnchor;

  for (let i = 0; i < 6; i++) {
    if (points[i].player === 2 && points[i].checkers >= 2) {
      score += 14 + (ANCHOR_BONUS[i] ?? 0);
    }
  }

  // Home board closure: each closed point in P2's home board (indices 18-23) = +8 bonus
  for (let i = 18; i < 24; i++) {
    if (points[i].player === 2 && points[i].checkers >= 2) {
      score += 8;
    }
  }

  // Mutual holding: in a holding game, penalise advancing too fast — value hitting
  if (mutualHolding) {
    for (let i = 6; i < 18; i++) {
      if (points[i].player === 2 && points[i].checkers === 1) {
        score -= 5; // penalise blots in outfield during holding game
      }
    }
  }

  // Gammon threat: if P2 has >12 borne off and P1 has none borne off
  if (bearOff.p2 > 12 && bearOff.p1 === 0) {
    score += 40;
  }

  // 7. Blot safety — penalise exposed checkers weighted by shooters
  for (let i = 0; i < 24; i++) {
    if (points[i].player === 2 && points[i].checkers === 1) {
      let shots = 0;
      for (let d = 1; d <= 6; d++) {
        const att = i - d;
        if (att >= 0 && points[att].player === 1) shots += Math.min(points[att].checkers, 3);
      }
      for (let d = 7; d <= 11; d++) {
        const att = i - d;
        if (att >= 0 && points[att].player === 1 && points[att].checkers > 0) shots += 0.5;
      }
      score -= shots > 0 ? (10 + shots * 6 + (i < 6 ? 8 : 0)) : 3;
    }
  }

  // 8. Hitting opportunities for us
  for (let i = 0; i < 24; i++) {
    if (points[i].player === 1 && points[i].checkers === 1) {
      for (let d = 1; d <= 6; d++) {
        const shooter = i + d;
        if (shooter < 24 && points[shooter].player === 2 && points[shooter].checkers > 0) {
          score += 7;
          break;
        }
      }
    }
  }

  return score;
}

// 3-ply search (with performance guard): pick best first move
function pickAIMove(state: GameState): { from: number; to: number; isBar: boolean } | null {
  const moves = getAllAIMoves(state);
  if (moves.length === 0) return null;

  let bestMove = moves[0];
  let bestScore = -Infinity;

  for (const move of moves) {
    const after = simulateAIMove(state, move.from, move.to, move.isBar);
    const contMoves = getAllAIMoves(after);
    let score: number;

    if (contMoves.length === 0 || after.usedDice.every(Boolean)) {
      score = evaluatePositionExpert(after);
    } else {
      score = -Infinity;
      for (const cont of contMoves) {
        const after2 = simulateAIMove(after, cont.from, cont.to, cont.isBar);
        const contMoves2 = getAllAIMoves(after2);
        let s2: number;

        // 3rd ply only if few first moves (performance guard)
        if (contMoves2.length === 0 || after2.usedDice.every(Boolean) || moves.length > 6) {
          s2 = evaluatePositionExpert(after2);
        } else {
          s2 = -Infinity;
          for (const cont2 of contMoves2.slice(0, 8)) {
            const after3 = simulateAIMove(after2, cont2.from, cont2.to, cont2.isBar);
            const s3 = evaluatePositionExpert(after3);
            if (s3 > s2) s2 = s3;
          }
        }
        if (s2 > score) score = s2;
      }
    }

    if (score > bestScore) { bestScore = score; bestMove = move; }
  }

  return bestMove;
}

// ─── Board geometry constants ────────────────────────────────────────────────

// SVG canvas
const BW = 860;  // board width
const BH = 540;  // board height

const FRAME = 12;          // gold frame thickness
const BEAR_W = 48;         // bear-off column width (each side)
const BAR_W = 56;          // center bar width
// playable area = BW - 2*FRAME - 2*BEAR_W - BAR_W = 860 - 24 - 96 - 56 = 684
// 12 triangles → 684/12 = 57px each
const TRI_W = 57;          // triangle width
const TRI_H = 200;         // triangle height

// Board inner bounds
const INNER_X = FRAME + BEAR_W;           // x start of play area = 60
const INNER_Y = FRAME;                     // y start = 12
const INNER_H = BH - 2 * FRAME;           // inner height = 516

// Top triangles: tip at y = FRAME + TRI_H = 212
// Bottom triangles: tip at y = BH - FRAME - TRI_H = 328

// Center region (dice area): from y=212 to y=328, height=116
const CENTER_Y_TOP = FRAME + TRI_H;       // 212
const CENTER_Y_BOT = BH - FRAME - TRI_H; // 328
const CENTER_MID = (CENTER_Y_TOP + CENTER_Y_BOT) / 2; // 270

// Checker radius and step
const CR = 21;     // checker radius
const CSTEP = 43;  // checker center-to-center spacing

// ─── Color palette ───────────────────────────────────────────────────────────

const C = {
  frame: "#7a3c10",         // warm mahogany frame — visible on all sides
  boardSurface: "#c8905a",  // warm tan leather surface
  triA: "#8b0000",          // deep crimson
  triB: "#f5ede0",          // cream/ivory
  barBg: "#5a2808",         // slightly darker bar/bear column
  bearBg: "#5a2808",
  p1Fill: "#f8f4e6",        // ivory white — player 1
  p1Stroke: "#c8b88a",
  p2Fill: "#111111",        // near-black — player 2
  p2Stroke: "#333333",
  selected: "#ffd700",      // gold selection highlight
  validFill: "rgba(50,200,80,0.25)",
  validStroke: "#32c850",
  gold: "#8b6020",
  textDim: "rgba(44,22,0,0.4)",
  textBright: "#2c1600",
  dieBg: "#fffdf8",
  dieDot: "#1a0800",
  rollBtnGrad1: "#6b1a00",
  rollBtnGrad2: "#9b2a00",
};

// ─── Helper: get triangle X for slot 0-11 ───────────────────────────────────
// Left 6 slots (0-5): left half
// Right 6 slots (6-11): right half (after bar)
function getPointX(slot: number): number {
  const base = FRAME + BEAR_W; // 60
  if (slot < 6) return base + slot * TRI_W;
  // after bar
  return base + slot * TRI_W + BAR_W;
}

// ─── Helper: map point index (0-based) → SVG slot + isTop ───────────────────
//
// Board layout (standard backgammon):
//   TOP row,  left→right: points 13..18 | BAR | 19..24
//   BOT row,  left→right: points 12..7  | BAR | 6..1
//
// Top slots 0-5  → point indices 12,13,14,15,16,17
// Top slots 6-11 → point indices 18,19,20,21,22,23
// Bot slots 0-5  → point indices 11,10,9,8,7,6
// Bot slots 6-11 → point indices 5,4,3,2,1,0

function pointIndexToSlot(pointIndex: number): { slot: number; isTop: boolean } {
  // Top row
  if (pointIndex >= 12 && pointIndex <= 17) return { slot: pointIndex - 12, isTop: true };
  if (pointIndex >= 18 && pointIndex <= 23) return { slot: pointIndex - 12, isTop: true };
  // Bottom row
  if (pointIndex >= 6 && pointIndex <= 11) return { slot: 11 - pointIndex, isTop: false };
  if (pointIndex >= 0 && pointIndex <= 5) return { slot: 11 - pointIndex, isTop: false };
  return { slot: 0, isTop: true };
}

// Checker center position for point index + stack position (0-based)
function checkerPos(pointIndex: number, stackPos: number): { cx: number; cy: number } {
  const { slot, isTop } = pointIndexToSlot(pointIndex);
  const cx = getPointX(slot) + TRI_W / 2;
  if (isTop) {
    // First checker at y = FRAME + CR = 33, grows downward
    const cy = FRAME + CR + stackPos * CSTEP;
    return { cx, cy };
  } else {
    // First checker at y = BH - FRAME - CR = 507, grows upward
    const cy = BH - FRAME - CR - stackPos * CSTEP;
    return { cx, cy };
  }
}

// Valid move dot position (at triangle tip)
function validMoveDotPos(pointIndex: number): { cx: number; cy: number } {
  const { slot, isTop } = pointIndexToSlot(pointIndex);
  const cx = getPointX(slot) + TRI_W / 2;
  const cy = isTop ? CENTER_Y_TOP : CENTER_Y_BOT;
  return { cx, cy };
}

// ─── Die face dots ───────────────────────────────────────────────────────────

const DIE_DOTS: Record<number, [number, number][]> = {
  1: [[50, 50]],
  2: [[25, 25], [75, 75]],
  3: [[25, 25], [50, 50], [75, 75]],
  4: [[25, 25], [75, 25], [25, 75], [75, 75]],
  5: [[25, 25], [75, 25], [50, 50], [25, 75], [75, 75]],
  6: [[25, 18], [75, 18], [25, 50], [75, 50], [25, 82], [75, 82]],
};

// ─── SVG sub-components ───────────────────────────────────────────────────────

function renderTriangles(): React.ReactNode[] {
  const elements: React.ReactNode[] = [];

  for (let slot = 0; slot < 12; slot++) {
    const x = getPointX(slot);
    const color = slot % 2 === 0 ? C.triA : C.triB;
    const cx = x + TRI_W / 2;

    // Top triangle (points downward)
    const topPts = `${x},${FRAME} ${x + TRI_W},${FRAME} ${cx},${CENTER_Y_TOP}`;
    // Bottom triangle (points upward)
    const botPts = `${x},${BH - FRAME} ${x + TRI_W},${BH - FRAME} ${cx},${CENTER_Y_BOT}`;

    elements.push(
      <polygon key={`tri-top-${slot}`} points={topPts} fill={color} opacity={0.9} />,
      <polygon key={`tri-bot-${slot}`} points={botPts} fill={color} opacity={0.9} />
    );
  }

  return elements;
}

function renderPointNumbers(): React.ReactNode[] {
  const elements: React.ReactNode[] = [];

  // Top row: points 13..24 displayed left to right
  // slot 0→pt13, slot 1→pt14, ... slot 5→pt18, slot 6→pt19, ... slot 11→pt24
  for (let slot = 0; slot < 12; slot++) {
    const pointNum = slot + 13; // 13..24
    const x = getPointX(slot) + TRI_W / 2;
    elements.push(
      <text
        key={`num-top-${slot}`}
        x={x}
        y={FRAME - 2}
        textAnchor="middle"
        fontSize={9}
        fill={C.textDim}
        fontFamily="Rubik, sans-serif"
      >
        {pointNum}
      </text>
    );
  }

  // Bottom row: points 12..1 displayed left to right
  // slot 0→pt12, slot 1→pt11, ... slot 5→pt7, slot 6→pt6, ... slot 11→pt1
  for (let slot = 0; slot < 12; slot++) {
    const pointNum = 12 - slot;
    const x = getPointX(slot) + TRI_W / 2;
    elements.push(
      <text
        key={`num-bot-${slot}`}
        x={x}
        y={BH - 1}
        textAnchor="middle"
        fontSize={9}
        fill={C.textDim}
        fontFamily="Rubik, sans-serif"
      >
        {pointNum}
      </text>
    );
  }

  return elements;
}

interface RenderCheckersProps {
  pointIndex: number;
  checkers: number;
  player: Player;
  isSelected: boolean;
}

function renderCheckers({ pointIndex, checkers, player, isSelected }: RenderCheckersProps): React.ReactNode[] {
  if (checkers === 0) return [];

  const elements: React.ReactNode[] = [];
  const fill = player === 1 ? C.p1Fill : C.p2Fill;
  const stroke = player === 1 ? C.p1Stroke : C.p2Stroke;
  const innerFill = player === 1 ? "rgba(255,255,255,0.3)" : "rgba(255,255,255,0.06)";
  const MAX_DISPLAY = 5;
  const displayCount = Math.min(checkers, MAX_DISPLAY);

  for (let i = 0; i < displayCount; i++) {
    const { cx, cy } = checkerPos(pointIndex, i);
    const isTopChecker = i === displayCount - 1;
    const isHighlighted = isSelected && isTopChecker;

    elements.push(
      <g key={`checker-${pointIndex}-${i}`}>
        {isHighlighted && (
          <circle
            cx={cx}
            cy={cy}
            r={CR + 5}
            fill="none"
            stroke={C.selected}
            strokeWidth={2.5}
            opacity={0.8}
          />
        )}
        {/* Drop shadow */}
        <circle cx={cx + 1} cy={cy + 2} r={CR} fill="rgba(0,0,0,0.4)" />
        {/* Main checker */}
        <circle
          cx={cx}
          cy={cy}
          r={CR}
          fill={fill}
          stroke={isHighlighted ? C.selected : stroke}
          strokeWidth={isHighlighted ? 2.5 : 1.5}
        />
        {/* Inner highlight ring */}
        <circle
          cx={cx}
          cy={cy}
          r={CR * 0.6}
          fill="none"
          stroke={innerFill}
          strokeWidth={1.5}
        />
        {/* Center shine dot */}
        <circle
          cx={cx - CR * 0.2}
          cy={cy - CR * 0.2}
          r={CR * 0.15}
          fill={player === 1 ? "rgba(255,255,255,0.5)" : "rgba(255,255,255,0.1)"}
        />
        {/* Overflow count on last visible checker */}
        {checkers > MAX_DISPLAY && isTopChecker && (
          <text
            x={cx}
            y={cy + 4}
            textAnchor="middle"
            fontSize={13}
            fontWeight="900"
            fill={player === 1 ? "#333" : "#eee"}
            fontFamily="Rubik, sans-serif"
          >
            {checkers}
          </text>
        )}
      </g>
    );
  }

  return elements;
}

function renderDie(
  x: number,
  y: number,
  value: number,
  used: boolean
): React.ReactNode {
  const SIZE = 52;
  const DOT_R = 4.5;
  const dots = DIE_DOTS[value] ?? [];

  return (
    <g key={`die-${x}-${value}`} opacity={used ? 0.28 : 1}>
      {/* Shadow */}
      <rect
        x={x + 2}
        y={y + 3}
        width={SIZE}
        height={SIZE}
        rx={9}
        fill="rgba(0,0,0,0.4)"
      />
      {/* Die body */}
      <rect
        x={x}
        y={y}
        width={SIZE}
        height={SIZE}
        rx={9}
        fill={used ? "#1a2f48" : C.dieBg}
        stroke={used ? "#2a4060" : C.gold}
        strokeWidth={used ? 1 : 2}
      />
      {/* Dots */}
      {dots.map(([px, py], i) => (
        <circle
          key={i}
          cx={x + (px / 100) * SIZE}
          cy={y + (py / 100) * SIZE}
          r={DOT_R}
          fill={used ? "#2a4060" : C.dieDot}
        />
      ))}
    </g>
  );
}

// ─── Bar checker rendering ────────────────────────────────────────────────────

function renderBarCheckers(
  barP1: number,
  barP2: number,
  isBarSelected: boolean
): React.ReactNode[] {
  const elements: React.ReactNode[] = [];
  const barCx = FRAME + BEAR_W + 6 * TRI_W + BAR_W / 2; // center of bar

  // P2 checkers (black): stack downward from just above center gap
  for (let i = 0; i < Math.min(barP2, 4); i++) {
    const cy = CENTER_Y_TOP - CR - i * CSTEP; // 191, 148, 105, 62
    elements.push(
      <g key={`bar-p2-${i}`}>
        <circle cx={barCx + 1} cy={cy + 2} r={CR} fill="rgba(0,0,0,0.4)" />
        <circle cx={barCx} cy={cy} r={CR} fill={C.p2Fill} stroke={C.p2Stroke} strokeWidth={1.5} />
        <circle cx={barCx} cy={cy} r={CR * 0.6} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth={1.5} />
      </g>
    );
  }
  if (barP2 > 1) {
    const cy = CENTER_Y_TOP - CR;
    elements.push(
      <text key="bar-p2-count" x={barCx} y={cy + 5} textAnchor="middle" fontSize={12} fontWeight="900" fill="#eee" fontFamily="Rubik, sans-serif">
        {barP2}
      </text>
    );
  }

  // P1 checkers (white): stack upward from just below center gap
  for (let i = 0; i < Math.min(barP1, 4); i++) {
    const cy = CENTER_Y_BOT + CR + i * CSTEP; // 349, 392, 435, 478
    elements.push(
      <g key={`bar-p1-${i}`}>
        <circle cx={barCx + 1} cy={cy + 2} r={CR} fill="rgba(0,0,0,0.4)" />
        <circle
          cx={barCx}
          cy={cy}
          r={CR}
          fill={C.p1Fill}
          stroke={isBarSelected ? C.selected : C.p1Stroke}
          strokeWidth={isBarSelected ? 2.5 : 1.5}
        />
        {isBarSelected && i === 0 && (
          <circle cx={barCx} cy={cy} r={CR + 5} fill="none" stroke={C.selected} strokeWidth={2.5} opacity={0.8} />
        )}
        <circle cx={barCx} cy={cy} r={CR * 0.6} fill="none" stroke="rgba(255,255,255,0.3)" strokeWidth={1.5} />
      </g>
    );
  }
  if (barP1 > 1) {
    const cy = CENTER_Y_BOT + CR;
    elements.push(
      <text key="bar-p1-count" x={barCx} y={cy + 5} textAnchor="middle" fontSize={12} fontWeight="900" fill="#333" fontFamily="Rubik, sans-serif">
        {barP1}
      </text>
    );
  }

  return elements;
}

// ─── Bear-off rendering ───────────────────────────────────────────────────────

function renderBearOffCheckers(
  bearP1: number,
  bearP2: number,
  isP1BearOffValid: boolean,
  isP2BearOffValid: boolean
): React.ReactNode[] {
  const elements: React.ReactNode[] = [];
  const discW = 36;
  const discH = 10;
  const discGap = 3;
  const bearX = BW - FRAME - BEAR_W + (BEAR_W - discW) / 2; // right bear-off column

  // P1 borne off (bottom of right tray)
  for (let i = 0; i < Math.min(bearP1, 15); i++) {
    const y = BH - FRAME - discH - i * (discH + discGap);
    elements.push(
      <rect
        key={`bear-p1-${i}`}
        x={bearX}
        y={y}
        width={discW}
        height={discH}
        rx={3}
        fill={C.p1Fill}
        stroke={isP1BearOffValid ? C.validStroke : C.p1Stroke}
        strokeWidth={1}
      />
    );
  }

  // P2 borne off (top of right tray)
  for (let i = 0; i < Math.min(bearP2, 15); i++) {
    const y = FRAME + i * (discH + discGap);
    elements.push(
      <rect
        key={`bear-p2-${i}`}
        x={bearX}
        y={y}
        width={discW}
        height={discH}
        rx={3}
        fill={C.p2Fill}
        stroke={isP2BearOffValid ? C.validStroke : C.p2Stroke}
        strokeWidth={1}
      />
    );
  }

  // Bear-off count text
  if (bearP1 > 0) {
    elements.push(
      <text
        key="bear-p1-count"
        x={bearX + discW / 2}
        y={BH / 2 + 30}
        textAnchor="middle"
        fontSize={12}
        fill={C.textBright}
        fontFamily="Rubik, sans-serif"
      >
        {bearP1}
      </text>
    );
  }
  if (bearP2 > 0) {
    elements.push(
      <text
        key="bear-p2-count"
        x={bearX + discW / 2}
        y={BH / 2 - 20}
        textAnchor="middle"
        fontSize={12}
        fill={C.textBright}
        fontFamily="Rubik, sans-serif"
      >
        {bearP2}
      </text>
    );
  }

  // Bear-off valid move highlight
  if (isP1BearOffValid) {
    elements.push(
      <rect
        key="bear-p1-valid"
        x={bearX - 4}
        y={BH / 2 + 36}
        width={discW + 8}
        height={BH / 2 - FRAME - 40}
        rx={6}
        fill={C.validFill}
        stroke={C.validStroke}
        strokeWidth={1.5}
      />
    );
  }

  return elements;
}

// ─── Combined moves (2-dice in one click) ────────────────────────────────────

function localDest(from: number, die: number, player: Player): number {
  return player === 1 ? from - die : from + die;
}

function localIsOpen(to: number, player: Player, pts: GameState["points"]): boolean {
  if (to < 0 || to > 23) return false;
  const pt = pts[to];
  return !pt.player || pt.player === player || pt.checkers <= 1;
}

function computeLocalCombinedMoves(fromIndex: number, state: GameState): number[] {
  const { dice, usedDice, currentPlayer: player, points, bar } = state;
  const barCount = player === 1 ? bar.p1 : bar.p2;
  if (barCount > 0) return [];

  const unused = dice.map((val, i) => ({ val, i })).filter((_, i) => !usedDice[i]);
  if (unused.length < 2) return [];

  const seen = new Set<number>();

  for (let a = 0; a < unused.length; a++) {
    const mid = localDest(fromIndex, unused[a].val, player);
    if (!localIsOpen(mid, player, points)) continue;

    for (let b = 0; b < unused.length; b++) {
      if (b === a) continue;
      const raw = localDest(mid, unused[b].val, player);
      if (player === 1 && raw < 0) { seen.add(-1); continue; }
      if (player === 2 && raw > 23) { seen.add(24); continue; }
      if (raw >= 0 && raw <= 23 && localIsOpen(raw, player, points)) seen.add(raw);
    }
  }

  return Array.from(seen);
}

// ─── Web Audio dice roll sound ────────────────────────────────────────────────

function playDiceRollSound() {
  try {
    const ctx = new AudioContext();
    for (let i = 0; i < 6; i++) {
      const len = Math.floor(ctx.sampleRate * 0.12);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let j = 0; j < len; j++) {
        data[j] = (Math.random() * 2 - 1) * Math.exp(-j / (len * 0.25));
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const gain = ctx.createGain();
      gain.gain.value = 0.18;
      src.connect(gain);
      gain.connect(ctx.destination);
      src.start(ctx.currentTime + i * 0.11);
    }
  } catch { /* AudioContext not available */ }
}

// ─── Props ────────────────────────────────────────────────────────────────────

interface BackgammonBoardProps {
  winsNeeded?: number;
  matchScore?: { p1: number; p2: number };
  vsComputer?: boolean;
  playerName?: string;
  onResign?: () => void;
  onGameOver?: (winner: 1 | 2, points: number) => void;
}

// ─── Main component ───────────────────────────────────────────────────────────

export function BackgammonBoard({
  winsNeeded = 5,
  matchScore = { p1: 0, p2: 0 },
  vsComputer = false,
  playerName = "שחקן",
  onResign,
  onGameOver,
}: BackgammonBoardProps) {
  const { state, rollDice, selectChecker, moveChecker, moveCombined, moveAI, skipAITurn, deselect, resetGame, offerDouble, acceptDouble, rejectDouble } =
    useBackgammon();

  // ── Dice display animation state ────────────────────────────────────────────
  const [dispDice, setDispDice] = useState<[number, number]>([6, 1]);
  const [isDiceSpinning, setIsDiceSpinning] = useState(false);
  const [combinedValidMoves, setCombinedValidMoves] = useState<number[]>([]);
  const cycleRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // ── Sync dispDice with actual dice after roll ────────────────────────────────
  useEffect(() => {
    if (state.phase === "moving" && state.dice.length >= 2) {
      setDispDice([state.dice[0] as 1|2|3|4|5|6, state.dice[1] as 1|2|3|4|5|6]);
    }
  }, [state.phase, state.dice]);

  // ── Cleanup on unmount ───────────────────────────────────────────────────────
  useEffect(() => () => { if (cycleRef.current) clearInterval(cycleRef.current); }, []);

  // ── Notify parent when game ends so match score can be updated ───────────────
  useEffect(() => {
    if (state.winner !== null) {
      onGameOver?.(state.winner, state.cubeValue);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.winner]);

  // ── Combined valid moves when checker selected ───────────────────────────────
  useEffect(() => {
    if (state.selectedPoint !== null && state.phase === "moving") {
      const from = state.selectedPoint === -100
        ? (state.currentPlayer === 1 ? 23 : 0)
        : state.selectedPoint;
      const combined = computeLocalCombinedMoves(from, state);
      setCombinedValidMoves(combined.filter(d => !state.validMoves.includes(d)));
    } else {
      setCombinedValidMoves([]);
    }
  }, [state.selectedPoint, state.validMoves, state.phase, state.currentPlayer]);

  // ── Handle roll click (on SVG dice) ─────────────────────────────────────────
  const handleRollClick = useCallback(() => {
    if (state.phase !== "rolling" || isDiceSpinning || (vsComputer && state.currentPlayer === 2) || state.winner !== null) return;

    setIsDiceSpinning(true);
    playDiceRollSound();

    // Animate dice cycling
    cycleRef.current = setInterval(() => {
      setDispDice([
        (Math.ceil(Math.random() * 6)) as 1|2|3|4|5|6,
        (Math.ceil(Math.random() * 6)) as 1|2|3|4|5|6,
      ]);
    }, 80);

    // Stop animation after 700ms and commit the roll
    setTimeout(() => {
      if (cycleRef.current) {
        clearInterval(cycleRef.current);
        cycleRef.current = null;
      }
      rollDice();
      setIsDiceSpinning(false);
    }, 700);
  }, [state.phase, state.currentPlayer, state.winner, isDiceSpinning, vsComputer, rollDice]);

  // ── Safety reset: if isDiceSpinning gets stuck, release after 1.5s ──────────
  useEffect(() => {
    if (!isDiceSpinning) return;
    const safety = setTimeout(() => {
      if (cycleRef.current) { clearInterval(cycleRef.current); cycleRef.current = null; }
      setIsDiceSpinning(false);
    }, 1500);
    return () => clearTimeout(safety);
  }, [isDiceSpinning]);

  // ── Computer AI turns ───────────────────────────────────────────────────────
  // Use primitive deps only — avoids re-triggering on selectedPoint / validMoves changes
  const aiUsedCount = state.usedDice.filter(Boolean).length;
  const aiDiceLen = state.dice.length;

  useEffect(() => {
    if (!vsComputer || state.currentPlayer !== 2 || state.phase === "gameover") return;

    if (state.phase === "rolling") {
      // Don't auto-roll if waiting for player to respond to AI's double offer
      if (state.doubleOffered) return;
      const t = setTimeout(() => rollDice(), 900);
      return () => clearTimeout(t);
    }

    if (state.phase === "moving") {
      const unusedDice = getUnusedDice(state);
      if (unusedDice.length === 0) {
        // כל הקוביות שומשו אבל התור לא הועבר — מעביר ידנית
        const t = setTimeout(() => skipAITurn(), 300);
        return () => clearTimeout(t);
      }

      const move = pickAIMove(state);
      if (!move) {
        const t = setTimeout(() => skipAITurn(), 600);
        return () => clearTimeout(t);
      }

      const t = setTimeout(() => {
        moveAI(move.from, move.to, move.isBar);
      }, 700);
      return () => clearTimeout(t);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vsComputer, state.currentPlayer, state.phase, state.doubleOffered, aiUsedCount, aiDiceLen, rollDice, moveAI, skipAITurn]);

  // ── AI responds when player (P1) offers double ───────────────────────────────
  useEffect(() => {
    if (!vsComputer || !state.doubleOffered || state.currentPlayer !== 1) return;
    const score = evaluatePositionExpert(state);
    const t = setTimeout(() => {
      if (score < -80) {
        rejectDouble();
      } else {
        acceptDouble();
      }
    }, 800);
    return () => clearTimeout(t);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vsComputer, state.doubleOffered, state.currentPlayer]);

  // ── Watchdog: אם המחשב תקוע בפאזת moving — מעביר תור אחרי 2 שניות ──────────
  useEffect(() => {
    if (!vsComputer || state.currentPlayer !== 2 || state.phase !== "moving") return;
    const watchdog = setTimeout(() => skipAITurn(), 2000);
    return () => clearTimeout(watchdog);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vsComputer, state.currentPlayer, state.phase, aiUsedCount]);

  // ── Watchdog: אם המחשב תקוע בפאזת rolling — מכריח הטלת קוביות אחרי 3 שניות ─
  useEffect(() => {
    if (!vsComputer || state.currentPlayer !== 2 || state.phase !== "rolling") return;
    const watchdog = setTimeout(() => rollDice(), 3000);
    return () => clearTimeout(watchdog);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vsComputer, state.currentPlayer, state.phase, state.doubleOffered, rollDice]);

  const {
    points,
    bar,
    bearOff,
    dice,
    usedDice,
    currentPlayer,
    selectedPoint,
    validMoves,
    phase,
    winner,
    cubeValue,
    cubeHolder,
    doubleOffered,
  } = state;

  // ── Click handler ───────────────────────────────────────────────────────────
  const handlePointClick = useCallback(
    (pointIndex: number) => {
      if (phase !== "moving") return;
      if (validMoves.includes(pointIndex)) {
        moveChecker(pointIndex);
      } else if (combinedValidMoves.includes(pointIndex) && selectedPoint !== null) {
        const from = selectedPoint === -100
          ? (currentPlayer === 1 ? 23 : 0)
          : selectedPoint;
        moveCombined(from, pointIndex);
      } else if (
        points[pointIndex].player === currentPlayer &&
        points[pointIndex].checkers > 0
      ) {
        selectChecker(pointIndex);
      } else {
        deselect();
      }
    },
    [phase, validMoves, combinedValidMoves, selectedPoint, points, currentPlayer, moveChecker, moveCombined, selectChecker, deselect]
  );

  const handleBarClick = useCallback(() => {
    if (phase !== "moving") return;
    const barCount = currentPlayer === 1 ? bar.p1 : bar.p2;
    if (barCount > 0) {
      selectChecker(currentPlayer === 1 ? 23 : 0, true);
    }
  }, [phase, currentPlayer, bar, selectChecker]);

  const handleBearOffClick = useCallback(
    (index: number) => {
      if (validMoves.includes(index)) {
        moveChecker(index);
      }
    },
    [validMoves, moveChecker]
  );

  // ── Labels ──────────────────────────────────────────────────────────────────
  const p2Label = vsComputer ? "מחשב" : "שחקן 2";
  const playerLabel = currentPlayer === 1 ? `${playerName} (אתה)` : `${p2Label}`;
  const turnLabel =
    phase === "rolling"
      ? vsComputer && currentPlayer === 2
        ? "המחשב מטיל..."
        : `${playerLabel} — הטל קוביות`
      : phase === "moving"
      ? vsComputer && currentPlayer === 2
        ? "המחשב חושב..."
        : `${playerLabel} — בחר אבן`
      : "";

  const isBarSelected = selectedPoint === -100;
  const isP1BearOffValid = validMoves.includes(-1);
  const isP2BearOffValid = validMoves.includes(24);

  // Bar area x bounds for click detection
  const barX = FRAME + BEAR_W + 6 * TRI_W;

  // ── Dice positions (centered in the board's center gap) ─────────────────────
  // Center area: from y=212 to y=328. We place dice there.
  const diceStartX = BW / 2 - (dice.length * 58) / 2 + 4;
  const diceY = CENTER_MID - 26; // 270 - 26 = 244

  return (
    <div className={styles.wrapper}>
      {/* ── Score bar ──────────────────────────────────────────────────────── */}
      <div className={styles.scoreBar} data-board-width={BW}>
        <div className={styles.scoreP1Label}>
          {playerName} (אתה):&nbsp;
          <span className={styles.scoreValue}>{matchScore.p1}</span>
        </div>
        <div
          className={`${styles.scoreTurnLabel} ${winner !== null ? styles.scoreTurnLabelWinner : styles.scoreTurnLabelActive}`}
        >
          {winner !== null ? `${winner === 1 ? playerName : p2Label} ניצח!` : turnLabel}
        </div>
        <div className={styles.scoreP2Label}>
          {p2Label}:&nbsp;
          <span className={styles.scoreValue}>{matchScore.p2}</span>
          &nbsp;· עד {winsNeeded}
        </div>
      </div>

      {/* ── SVG Board ──────────────────────────────────────────────────────── */}
      <div className={styles.boardContainer}>
        <svg
          viewBox={`0 0 ${BW} ${BH}`}
          width={BW}
          height={BH}
          className={styles.boardSvg}
        >
          <defs>
            <filter id="glow-selected">
              <feGaussianBlur stdDeviation="3" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* ── Board surface ─────────────────────────────────────────────── */}
          <rect x={0} y={0} width={BW} height={BH} fill={C.frame} rx={12} />
          <rect
            x={FRAME}
            y={FRAME}
            width={BW - 2 * FRAME}
            height={BH - 2 * FRAME}
            fill={C.boardSurface}
          />

          {/* ── Left decorative wood column (mirrors right) ───────────────── */}
          <rect x={FRAME} y={FRAME} width={BEAR_W} height={BH - 2 * FRAME} fill={C.bearBg} />
          <line x1={FRAME + BEAR_W} y1={FRAME} x2={FRAME + BEAR_W} y2={BH - FRAME} stroke={`${C.gold}55`} strokeWidth={1} />

          {/* ── Bear-off tray (right side) ────────────────────────────────── */}
          <rect
            x={BW - FRAME - BEAR_W}
            y={FRAME}
            width={BEAR_W}
            height={BH - 2 * FRAME}
            fill={C.bearBg}
          />
          <line
            x1={BW - FRAME - BEAR_W}
            y1={FRAME}
            x2={BW - FRAME - BEAR_W}
            y2={BH - FRAME}
            stroke={`${C.gold}55`}
            strokeWidth={1}
          />
          {/* Bear-off label */}
          <text
            x={BW - FRAME - BEAR_W / 2}
            y={BH / 2 + 5}
            textAnchor="middle"
            fontSize={9}
            fill={C.textDim}
            fontFamily="Rubik, sans-serif"
            transform={`rotate(-90, ${BW - FRAME - BEAR_W / 2}, ${BH / 2})`}
            letterSpacing={3}
          >
            BEAR OFF
          </text>

          {/* ── Triangles ─────────────────────────────────────────────────── */}
          {renderTriangles()}

          {/* ── Center bar background ─────────────────────────────────────── */}
          <rect
            x={barX}
            y={FRAME}
            width={BAR_W}
            height={BH - 2 * FRAME}
            fill={C.barBg}
          />
          <line
            x1={barX}
            y1={FRAME}
            x2={barX}
            y2={BH - FRAME}
            stroke={`${C.gold}44`}
            strokeWidth={1}
          />
          <line
            x1={barX + BAR_W}
            y1={FRAME}
            x2={barX + BAR_W}
            y2={BH - FRAME}
            stroke={`${C.gold}44`}
            strokeWidth={1}
          />
          {/* BAR label */}
          <text
            x={barX + BAR_W / 2}
            y={BH / 2 + 5}
            textAnchor="middle"
            fontSize={9}
            fill={C.textDim}
            fontFamily="Rubik, sans-serif"
            transform={`rotate(-90, ${barX + BAR_W / 2}, ${BH / 2})`}
            letterSpacing={4}
          >
            BAR
          </text>

          {/* ── Center decorative line ────────────────────────────────────── */}
          <line
            x1={FRAME + BEAR_W}
            y1={BH / 2}
            x2={barX}
            y2={BH / 2}
            stroke={`${C.gold}18`}
            strokeWidth={1}
          />
          <line
            x1={barX + BAR_W}
            y1={BH / 2}
            x2={BW - FRAME - BEAR_W}
            y2={BH / 2}
            stroke={`${C.gold}18`}
            strokeWidth={1}
          />

          {/* ── Point numbers ─────────────────────────────────────────────── */}
          {renderPointNumbers()}

          {/* ── Checkers on all 24 points ─────────────────────────────────── */}
          {points.map((point, idx) => {
            if (point.checkers === 0 || point.player === null) return null;
            return renderCheckers({
              pointIndex: idx,
              checkers: point.checkers,
              player: point.player,
              isSelected: selectedPoint === idx,
            });
          })}

          {/* ── Bar checkers ──────────────────────────────────────────────── */}
          {renderBarCheckers(bar.p1, bar.p2, isBarSelected)}

          {/* ── Bear-off checkers ─────────────────────────────────────────── */}
          {renderBearOffCheckers(bearOff.p1, bearOff.p2, isP1BearOffValid, isP2BearOffValid)}

          {/* ── Valid move indicators (green dots at triangle tips) ────────── */}
          {validMoves
            .filter((idx) => idx >= 0 && idx <= 23)
            .map((idx) => {
              const { cx, cy } = validMoveDotPos(idx);
              return (
                <g key={`valid-${idx}`}>
                  <circle cx={cx} cy={cy} r={14} fill={C.validFill} stroke={C.validStroke} strokeWidth={2} />
                  <circle cx={cx} cy={cy} r={5} fill={C.validStroke} opacity={0.8} />
                </g>
              );
            })}

          {/* ── 2 Dice always shown in center — clickable in rolling phase ──── */}
          {phase !== "gameover" && (
            (() => {
              const isDoubles = dice.length === 4;
              const remaining = usedDice.filter(b => !b).length;
              const die1Used = isDoubles ? remaining === 0 : (usedDice[0] ?? false);
              const die2Used = isDoubles ? remaining <= 1 : (usedDice[1] ?? false);

              const D = 52;
              const gap = 10;
              const dx1 = BW / 2 - D - gap / 2;
              const dx2 = BW / 2 + gap / 2;
              const dy = CENTER_MID - D / 2;

              const isMyRoll = phase === "rolling" && !(vsComputer && currentPlayer === 2) && winner === null;
              const val1 = dispDice[0];
              const val2 = dispDice[1];
              const showDice = phase === "moving" || phase === "rolling";

              return showDice ? (
                <g
                  onClick={isMyRoll ? handleRollClick : undefined}
                  cursor={isMyRoll ? "pointer" : "default"}
                >
                  {/* Glow behind dice in rolling phase */}
                  {isMyRoll && (
                    <rect
                      x={dx1 - 10} y={dy - 10}
                      width={D * 2 + gap + 20} height={D + 20}
                      rx={14}
                      fill="rgba(255,215,0,0.07)"
                      stroke="rgba(255,215,0,0.3)"
                      strokeWidth={1.5}
                    />
                  )}
                  {renderDie(dx1, dy, val1, phase === "moving" ? die1Used : false)}
                  {renderDie(dx2, dy, val2, phase === "moving" ? die2Used : false)}

                  {/* Roll hint label */}
                  {isMyRoll && (
                    <text x={BW / 2} y={CENTER_Y_BOT - 5} textAnchor="middle" fontSize={10} fill="rgba(255,215,0,0.65)" fontFamily="Rubik, sans-serif">
                      לחץ להטיל
                    </text>
                  )}

                  {/* Doubles remaining badge */}
                  {phase === "moving" && isDoubles && remaining > 0 && remaining < 4 && (
                    <text x={BW / 2} y={dy - 6} textAnchor="middle" fontSize={13} fontWeight="700" fill="#ffd700" fontFamily="Rubik, sans-serif">
                      ×{remaining}
                    </text>
                  )}
                </g>
              ) : null;
            })()
          )}

          {/* ── Combined valid move indicators (gold diamonds) ─────────────── */}
          {combinedValidMoves
            .filter((idx) => idx >= 0 && idx <= 23)
            .map((idx) => {
              const { cx, cy } = validMoveDotPos(idx);
              return (
                <g key={`combined-${idx}`}>
                  <polygon
                    points={`${cx},${cy - 13} ${cx + 13},${cy} ${cx},${cy + 13} ${cx - 13},${cy}`}
                    fill="rgba(255,200,0,0.2)"
                    stroke="#ffd700"
                    strokeWidth={2}
                  />
                  <circle cx={cx} cy={cy} r={4} fill="#ffd700" opacity={0.85} />
                </g>
              );
            })}

          {/* ── Click overlays for each of the 24 points ──────────────────── */}
          {Array.from({ length: 24 }, (_, idx) => {
            const { slot, isTop } = pointIndexToSlot(idx);
            const x = getPointX(slot);
            const y = isTop ? FRAME : CENTER_Y_BOT;
            const height = TRI_H;
            const isClickable =
              phase === "moving" &&
              (validMoves.includes(idx) ||
                (points[idx].player === currentPlayer && points[idx].checkers > 0));

            return (
              <rect
                key={`click-${idx}`}
                x={x}
                y={y}
                width={TRI_W}
                height={height}
                fill="transparent"
                cursor={isClickable ? "pointer" : "default"}
                onClick={() => handlePointClick(idx)}
              />
            );
          })}

          {/* ── Click overlay for bar ─────────────────────────────────────── */}
          <rect
            x={barX}
            y={FRAME}
            width={BAR_W}
            height={BH - 2 * FRAME}
            fill="transparent"
            cursor={
              phase === "moving" && (currentPlayer === 1 ? bar.p1 : bar.p2) > 0
                ? "pointer"
                : "default"
            }
            onClick={handleBarClick}
          />

          {/* ── Click overlay for bear-off (right tray) ───────────────────── */}
          {(isP1BearOffValid || isP2BearOffValid) && (
            <rect
              x={BW - FRAME - BEAR_W}
              y={FRAME}
              width={BEAR_W}
              height={BH - 2 * FRAME}
              fill="transparent"
              cursor="pointer"
              onClick={() => {
                if (isP1BearOffValid) handleBearOffClick(-1);
                if (isP2BearOffValid) handleBearOffClick(24);
              }}
            />
          )}

          {/* ── Doubling cube on left decorative column ───────────────────── */}
          {phase !== "gameover" && (() => {
            const cubeCx = FRAME + BEAR_W / 2;
            const cubeCy = BH / 2;
            const cubeSize = 32;
            const cubeColor = doubleOffered ? "#ffd700" : "#fffdf8";
            const cubeTextColor = doubleOffered ? "#000" : "#2c1600";
            return (
              <g>
                <rect
                  x={cubeCx - cubeSize / 2 + 1}
                  y={cubeCy - cubeSize / 2 + 3}
                  width={cubeSize}
                  height={cubeSize}
                  rx={6}
                  fill="rgba(0,0,0,0.35)"
                />
                <rect
                  x={cubeCx - cubeSize / 2}
                  y={cubeCy - cubeSize / 2}
                  width={cubeSize}
                  height={cubeSize}
                  rx={6}
                  fill={cubeColor}
                  stroke={doubleOffered ? "#ffd700" : C.gold}
                  strokeWidth={doubleOffered ? 2.5 : 1.5}
                />
                <text
                  x={cubeCx}
                  y={cubeCy + 5}
                  textAnchor="middle"
                  fontSize={13}
                  fontWeight="900"
                  fill={cubeTextColor}
                  fontFamily="Rubik, sans-serif"
                >
                  {cubeValue}
                </text>
                {cubeHolder !== null && (
                  <text
                    x={cubeCx}
                    y={cubeCy + cubeSize / 2 + 13}
                    textAnchor="middle"
                    fontSize={8}
                    fill={C.textDim}
                    fontFamily="Rubik, sans-serif"
                  >
                    {cubeHolder === 1 ? "P1" : "P2"}
                  </text>
                )}
              </g>
            );
          })()}

          {/* ── Gold frame border on top ───────────────────────────────────── */}
          <rect
            x={0}
            y={0}
            width={BW}
            height={BH}
            fill="none"
            stroke={C.gold}
            strokeWidth={FRAME * 2}
            rx={12}
            strokeOpacity={0.0}
          />
        </svg>
      </div>

      {/* ── Double offer overlay ─────────────────────────────────────────── */}
      {doubleOffered && (
        <div className={styles.doubleOverlay}>
          <div className={styles.doubleOverlayBox}>
            <div className={styles.doubleOverlayTitle}>
              הצעת הכפלה × {cubeValue * 2}
            </div>
            <div className={styles.doubleOverlaySubtitle}>
              {currentPlayer === 1
                ? `${playerName} מציע להכפיל את הערך ל-${cubeValue * 2}`
                : `המחשב מציע להכפיל את הערך ל-${cubeValue * 2}`}
            </div>
            <div className={styles.doubleOverlayButtons}>
              {/* Only show buttons for the responding player */}
              {!(vsComputer && currentPlayer === 1) && (
                <>
                  <button
                    type="button"
                    className={styles.acceptDoubleBtn}
                    onClick={acceptDouble}
                  >
                    קבל
                  </button>
                  <button
                    type="button"
                    className={styles.rejectDoubleBtn}
                    onClick={rejectDouble}
                  >
                    סרב (הפסד)
                  </button>
                </>
              )}
              {vsComputer && currentPlayer === 1 && (
                <div className={styles.aiThinking}>המחשב מחליט...</div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── Action bar — double / game over / AI indicator ──────────────── */}
      <div className={styles.actionBar}>
        {vsComputer && currentPlayer === 2 && phase !== "gameover" && !doubleOffered && (
          <div className={styles.aiThinking}>המחשב חושב...</div>
        )}
        {/* Double button — shown when player can offer */}
        {phase === "rolling" && winner === null && !doubleOffered &&
          (cubeHolder === null || cubeHolder === currentPlayer) &&
          cubeValue < 64 &&
          !(vsComputer && currentPlayer === 2) && (
          <button
            type="button"
            onClick={offerDouble}
            className={styles.doubleBtn}
          >
            הכפל ×{cubeValue * 2}
          </button>
        )}
        {phase === "gameover" && (
          <button type="button" onClick={resetGame} className={styles.newGameBtn}>
            🎮 משחק חדש
          </button>
        )}
      </div>

      {/* ── Controls row below board ────────────────────────────────────── */}
      <div className={styles.controls}>
        <button
          type="button"
          onClick={onResign}
          className={styles.resignBtn}
        >
          כניעה
        </button>

        <div
          className={`${styles.controlsTurn} ${winner !== null ? styles.controlsTurnWinner : styles.controlsTurnActive}`}
        >
          {winner !== null ? `🏆 ${winner === 1 ? playerName : p2Label} ניצח!` : turnLabel}
        </div>

        <div className={styles.controlsWinsLabel}>
          עד {winsNeeded} ניצחונות
        </div>
      </div>
    </div>
  );
}
