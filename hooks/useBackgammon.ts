"use client";

import { useState, useCallback } from "react";
import type { GameState, Player, Point } from "@/types/game";

// Standard backgammon starting position
// Points are 1-indexed in backgammon; index 0 = point 1, index 23 = point 24
function buildInitialPoints(): Point[] {
  const points: Point[] = Array.from({ length: 24 }, () => ({
    checkers: 0,
    player: null,
  }));

  // Player 1 (white) starts: point 24=2, 13=5, 8=3, 6=5
  // Array index = pointNumber - 1
  points[23] = { checkers: 2, player: 1 }; // point 24
  points[12] = { checkers: 5, player: 1 }; // point 13
  points[7] = { checkers: 3, player: 1 };  // point 8
  points[5] = { checkers: 5, player: 1 };  // point 6

  // Player 2 (dark) starts: point 1=2, 12=5, 17=3, 19=5
  points[0] = { checkers: 2, player: 2 };  // point 1
  points[11] = { checkers: 5, player: 2 }; // point 12
  points[16] = { checkers: 3, player: 2 }; // point 17
  points[18] = { checkers: 5, player: 2 }; // point 19

  return points;
}

function buildInitialState(): GameState {
  return {
    points: buildInitialPoints(),
    bar: { p1: 0, p2: 0 },
    bearOff: { p1: 0, p2: 0 },
    dice: [],
    usedDice: [],
    currentPlayer: 1,
    selectedPoint: null,
    validMoves: [],
    phase: "rolling",
    winner: null,
    cubeValue: 2,
    cubeHolder: null,
    doubleOffered: false,
  };
}

function rollOneDie(): number {
  return Math.floor(Math.random() * 6) + 1;
}

// Returns the point index (0-based) where a checker enters from bar
// P1 enters at points 19-24 (indices 18-23), P2 enters at points 1-6 (indices 0-5)
function getBarEntryPoints(player: Player): number[] {
  if (player === 1) return [18, 19, 20, 21, 22, 23];
  return [0, 1, 2, 3, 4, 5];
}

// P1 moves from high to low (24→1), P2 moves from low to high (1→24)
function getDestination(fromIndex: number, dieValue: number, player: Player): number {
  if (player === 1) return fromIndex - dieValue;
  return fromIndex + dieValue;
}

function isValidDestination(
  toIndex: number,
  player: Player,
  points: Point[]
): boolean {
  if (toIndex < 0 || toIndex > 23) return false;
  const point = points[toIndex];
  if (point.player === null || point.checkers === 0) return true;
  if (point.player === player) return true;
  if (point.player !== player && point.checkers === 1) return true; // can hit blot
  return false;
}

function allCheckersInHome(player: Player, points: Point[], bar: GameState["bar"]): boolean {
  const barCount = player === 1 ? bar.p1 : bar.p2;
  if (barCount > 0) return false;

  if (player === 1) {
    // Home board is points 1-6 (indices 0-5)
    for (let i = 6; i < 24; i++) {
      if (points[i].player === 1 && points[i].checkers > 0) return false;
    }
  } else {
    // Home board is points 19-24 (indices 18-23)
    for (let i = 0; i < 18; i++) {
      if (points[i].player === 2 && points[i].checkers > 0) return false;
    }
  }
  return true;
}

function getBearOffMoves(player: Player, points: Point[], unusedDice: number[]): number[] {
  if (!allCheckersInHome(player, points, { p1: 0, p2: 0 })) return [];
  // Bear-off destinations encoded as -1 (P1) or 24 (P2) — we return special value
  const bearOffIndex = player === 1 ? -1 : 24;
  const reachable: number[] = [];

  if (player === 1) {
    for (const die of unusedDice) {
      for (let i = 0; i < 6; i++) {
        if (points[i].player === 1 && points[i].checkers > 0) {
          const dest = i - die;
          if (dest < 0) {
            reachable.push(bearOffIndex);
            break;
          } else if (dest === -1) {
            reachable.push(bearOffIndex);
          }
        }
      }
    }
  }
  return reachable;
}

function computeValidMoves(
  fromIndex: number,
  isFromBar: boolean,
  state: GameState
): number[] {
  const { points, dice, usedDice, currentPlayer: player, bar } = state;
  const unusedDice = dice.filter((_, i) => !usedDice[i]);
  const seen = new Set<number>();

  // If there are checkers on bar, only bar entry moves allowed
  const barCount = player === 1 ? bar.p1 : bar.p2;
  if (barCount > 0 && !isFromBar) return [];

  if (isFromBar) {
    for (const die of unusedDice) {
      const entryPoints = getBarEntryPoints(player);
      const targetIndex = player === 1 ? 24 - die : die - 1;
      if (entryPoints.includes(targetIndex) && isValidDestination(targetIndex, player, points)) {
        seen.add(targetIndex);
      }
    }
    return Array.from(seen);
  }

  // Check if source has player's checkers
  if (points[fromIndex].player !== player || points[fromIndex].checkers === 0) return [];

  // Bear-off check
  const canBearOff = allCheckersInHome(player, points, bar);

  for (const die of unusedDice) {
    const dest = getDestination(fromIndex, die, player);

    if (canBearOff) {
      if (player === 1 && dest < 0) {
        seen.add(-1); // special: bear off
        continue;
      }
      if (player === 2 && dest > 23) {
        seen.add(24); // special: bear off
        continue;
      }
    }

    if (isValidDestination(dest, player, points)) {
      seen.add(dest);
    }
  }

  return Array.from(seen);
}

function getDieUsedForMove(
  fromIndex: number,
  toIndex: number,
  isFromBar: boolean,
  player: Player,
  dice: number[],
  usedDice: boolean[]
): number {
  const distance = Math.abs(fromIndex - toIndex);

  for (let i = 0; i < dice.length; i++) {
    if (!usedDice[i] && dice[i] === distance) return i;
  }

  // Bear-off: might use larger die
  for (let i = 0; i < dice.length; i++) {
    if (!usedDice[i] && (toIndex === -1 || toIndex === 24)) {
      if (player === 1 && dice[i] >= fromIndex + 1) return i;
      if (player === 2 && dice[i] >= 24 - fromIndex) return i;
    }
  }

  // Bar entry: distance = point number
  if (isFromBar) {
    const entryDist = player === 1 ? 24 - toIndex : toIndex + 1;
    for (let i = 0; i < dice.length; i++) {
      if (!usedDice[i] && dice[i] === entryDist) return i;
    }
  }

  return -1;
}

// Pure helper: apply one move step without touching React state
function applyMoveHelper(
  state: GameState,
  fromIdx: number,
  toIdx: number,
  dieArrayIdx: number
): GameState {
  const player = state.currentPlayer;
  const newPoints = state.points.map(p => ({ ...p }));
  const newBar = { ...state.bar };
  const newBearOff = { ...state.bearOff };
  const newUsedDice = [...state.usedDice];

  newUsedDice[dieArrayIdx] = true;

  if (fromIdx >= 0) {
    newPoints[fromIdx].checkers--;
    if (newPoints[fromIdx].checkers === 0) newPoints[fromIdx].player = null;
  } else {
    if (player === 1) newBar.p1 = Math.max(0, newBar.p1 - 1);
    else newBar.p2 = Math.max(0, newBar.p2 - 1);
  }

  if (toIdx === -1 || toIdx === 24) {
    if (player === 1) newBearOff.p1++;
    else newBearOff.p2++;
  } else {
    const opp: Player = player === 1 ? 2 : 1;
    if (newPoints[toIdx].player === opp && newPoints[toIdx].checkers === 1) {
      if (opp === 1) newBar.p1++;
      else newBar.p2++;
      newPoints[toIdx] = { player: null, checkers: 0 };
    }
    newPoints[toIdx].checkers++;
    newPoints[toIdx].player = player;
  }

  return { ...state, points: newPoints, bar: newBar, bearOff: newBearOff, usedDice: newUsedDice };
}

function checkWinner(bearOff: GameState["bearOff"]): Player | null {
  if (bearOff.p1 >= 15) return 1;
  if (bearOff.p2 >= 15) return 2;
  return null;
}

function hasAnyValidMove(state: GameState): boolean {
  const { points, bar, currentPlayer: player, dice, usedDice } = state;
  const unusedDice = dice.filter((_, i) => !usedDice[i]);
  if (unusedDice.length === 0) return false;

  const barCount = player === 1 ? bar.p1 : bar.p2;
  if (barCount > 0) {
    // Can we enter from bar?
    for (const die of unusedDice) {
      const targetIndex = player === 1 ? 24 - die : die - 1;
      if (targetIndex >= 0 && targetIndex < 24 && isValidDestination(targetIndex, player, points)) {
        return true;
      }
    }
    return false;
  }

  for (let i = 0; i < 24; i++) {
    if (points[i].player === player && points[i].checkers > 0) {
      if (computeValidMoves(i, false, state).length > 0) return true;
    }
  }
  return false;
}

export type UseBackgammonReturn = {
  state: GameState;
  rollDice: () => void;
  selectChecker: (pointIndex: number, isBar?: boolean) => void;
  moveChecker: (toIndex: number) => void;
  moveCombined: (fromIndex: number, toIndex: number) => void;
  moveAI: (fromIndex: number, toIndex: number, isFromBar: boolean) => void;
  skipAITurn: () => void;
  deselect: () => void;
  resetGame: () => void;
  offerDouble: () => void;
  acceptDouble: () => void;
  rejectDouble: () => void;
};

export function useBackgammon(): UseBackgammonReturn {
  const [state, setState] = useState<GameState>(buildInitialState);

  const rollDice = useCallback(() => {
    setState((prev) => {
      if (prev.phase !== "rolling") return prev;

      const d1 = rollOneDie();
      const d2 = rollOneDie();
      const newDice = d1 === d2 ? [d1, d1, d1, d1] : [d1, d2];
      const newUsed = newDice.map(() => false);

      return {
        ...prev,
        dice: newDice,
        usedDice: newUsed,
        phase: "moving",
        selectedPoint: null,
        validMoves: [],
      };
    });
  }, []);

  const selectChecker = useCallback((pointIndex: number, isBar = false) => {
    setState((prev) => {
      if (prev.phase !== "moving") return prev;

      const validMoves = computeValidMoves(pointIndex, isBar, prev);
      if (validMoves.length === 0) return { ...prev, selectedPoint: null, validMoves: [] };

      return {
        ...prev,
        selectedPoint: isBar ? -100 : pointIndex,
        validMoves,
      };
    });
  }, []);

  const moveChecker = useCallback((toIndex: number) => {
    setState((prev) => {
      if (prev.phase !== "moving" || prev.selectedPoint === null) return prev;

      const player = prev.currentPlayer;
      const isFromBar = prev.selectedPoint === -100;
      const fromIndex = isFromBar
        ? player === 1
          ? 23
          : 0
        : prev.selectedPoint;

      const isBearOff = toIndex === -1 || toIndex === 24;

      // Find which die to consume
      const dieIndex = getDieUsedForMove(
        isFromBar
          ? player === 1
            ? 24
            : -1
          : fromIndex,
        toIndex,
        isFromBar,
        player,
        prev.dice,
        prev.usedDice
      );

      if (dieIndex === -1) return prev;

      const newPoints = prev.points.map((p) => ({ ...p }));
      const newBar = { ...prev.bar };
      const newBearOff = { ...prev.bearOff };
      const newUsedDice = [...prev.usedDice];

      // Remove checker from source
      if (isFromBar) {
        if (player === 1) newBar.p1 -= 1;
        else newBar.p2 -= 1;
      } else {
        newPoints[fromIndex].checkers -= 1;
        if (newPoints[fromIndex].checkers === 0) {
          newPoints[fromIndex].player = null;
        }
      }

      if (isBearOff) {
        if (player === 1) newBearOff.p1 += 1;
        else newBearOff.p2 += 1;
      } else {
        const opponent: Player = player === 1 ? 2 : 1;
        // Hit blot?
        if (newPoints[toIndex].player === opponent && newPoints[toIndex].checkers === 1) {
          if (opponent === 1) newBar.p1 += 1;
          else newBar.p2 += 1;
          newPoints[toIndex].checkers = 0;
          newPoints[toIndex].player = null;
        }
        // Place checker
        newPoints[toIndex].checkers += 1;
        newPoints[toIndex].player = player;
      }

      newUsedDice[dieIndex] = true;

      // Check for winner
      const potentialWinner = checkWinner(newBearOff);
      if (potentialWinner !== null) {
        return {
          ...prev,
          points: newPoints,
          bar: newBar,
          bearOff: newBearOff,
          usedDice: newUsedDice,
          selectedPoint: null,
          validMoves: [],
          phase: "gameover",
          winner: potentialWinner,
        };
      }

      // Check remaining moves
      const updatedState: GameState = {
        ...prev,
        points: newPoints,
        bar: newBar,
        bearOff: newBearOff,
        usedDice: newUsedDice,
        selectedPoint: null,
        validMoves: [],
        phase: "moving",
        winner: null,
      };

      const stillHasMoves = hasAnyValidMove(updatedState);
      const allDiceUsed = newUsedDice.every(Boolean);

      if (allDiceUsed || !stillHasMoves) {
        const nextPlayer: Player = player === 1 ? 2 : 1;
        return {
          ...updatedState,
          currentPlayer: nextPlayer,
          dice: [],
          usedDice: [],
          phase: "rolling",
        };
      }

      return updatedState;
    });
  }, []);

  // Move checker using 2 dice in a single click (from → intermediate → toIndex)
  const moveCombined = useCallback((fromIndex: number, toIndex: number) => {
    setState((prev) => {
      if (prev.phase !== "moving") return prev;

      const { dice, usedDice, currentPlayer: player, points } = prev;
      const unused = dice.map((val, i) => ({ val, i })).filter((_, i) => !usedDice[i]);

      if (unused.length < 2) return prev;

      for (let a = 0; a < unused.length; a++) {
        const mid = getDestination(fromIndex, unused[a].val, player);
        if (mid < 0 || mid > 23) continue;
        if (!isValidDestination(mid, player, points)) continue;

        for (let b = 0; b < unused.length; b++) {
          if (b === a) continue;
          const raw = getDestination(mid, unused[b].val, player);
          const isBear = player === 1 ? raw < 0 : raw > 23;
          const dest = isBear ? (player === 1 ? -1 : 24) : raw;

          if (dest !== toIndex) continue;
          if (!isBear && !isValidDestination(raw, player, prev.points)) continue;

          const st1 = applyMoveHelper(prev, fromIndex, mid, unused[a].i);
          const st2 = applyMoveHelper(st1, mid, dest, unused[b].i);

          const potentialWinner = checkWinner(st2.bearOff);
          if (potentialWinner) {
            return { ...st2, selectedPoint: null, validMoves: [], phase: "gameover", winner: potentialWinner };
          }

          const next: GameState = { ...st2, selectedPoint: null, validMoves: [], phase: "moving", winner: null };
          if (next.usedDice.every(Boolean) || !hasAnyValidMove(next)) {
            const nextP: Player = player === 1 ? 2 : 1;
            return { ...next, currentPlayer: nextP, dice: [], usedDice: [], phase: "rolling" };
          }
          return next;
        }
      }

      return prev;
    });
  }, []);

  // Direct AI move — no need to select first, avoids triggering re-renders mid-animation
  const moveAI = useCallback((fromIndex: number, toIndex: number, isFromBar: boolean) => {
    setState((prev) => {
      if (prev.phase !== "moving") return prev;

      const player = prev.currentPlayer;
      const isBearOff = toIndex === -1 || toIndex === 24;

      // Try standard lookup first, then fallback to any unused die that reaches
      let dieIndex = getDieUsedForMove(
        isFromBar ? (player === 1 ? 24 : -1) : fromIndex,
        toIndex,
        isFromBar,
        player,
        prev.dice,
        prev.usedDice
      );

      // Fallback: find any unused die that produces this move (handles edge cases)
      if (dieIndex === -1) {
        for (let i = 0; i < prev.dice.length; i++) {
          if (prev.usedDice[i]) continue;
          const d = prev.dice[i];
          if (isFromBar) {
            const entryIdx = player === 1 ? 24 - d : d - 1;
            if (entryIdx === toIndex) { dieIndex = i; break; }
          } else if (isBearOff) {
            const dest = player === 1 ? fromIndex - d : fromIndex + d;
            if (player === 1 ? dest < 0 : dest > 23) { dieIndex = i; break; }
          } else {
            const dest = player === 1 ? fromIndex - d : fromIndex + d;
            if (dest === toIndex) { dieIndex = i; break; }
          }
        }
      }

      if (dieIndex === -1) return prev;

      const newPoints = prev.points.map((p) => ({ ...p }));
      const newBar = { ...prev.bar };
      const newBearOff = { ...prev.bearOff };
      const newUsedDice = [...prev.usedDice];

      if (isFromBar) {
        if (player === 1) newBar.p1 -= 1;
        else newBar.p2 -= 1;
      } else {
        newPoints[fromIndex].checkers -= 1;
        if (newPoints[fromIndex].checkers === 0) newPoints[fromIndex].player = null;
      }

      if (isBearOff) {
        if (player === 1) newBearOff.p1 += 1;
        else newBearOff.p2 += 1;
      } else {
        const opponent: Player = player === 1 ? 2 : 1;
        if (newPoints[toIndex].player === opponent && newPoints[toIndex].checkers === 1) {
          if (opponent === 1) newBar.p1 += 1;
          else newBar.p2 += 1;
          newPoints[toIndex].checkers = 0;
          newPoints[toIndex].player = null;
        }
        newPoints[toIndex].checkers += 1;
        newPoints[toIndex].player = player;
      }

      newUsedDice[dieIndex] = true;

      const potentialWinner = checkWinner(newBearOff);
      if (potentialWinner !== null) {
        return {
          ...prev,
          points: newPoints,
          bar: newBar,
          bearOff: newBearOff,
          usedDice: newUsedDice,
          selectedPoint: null,
          validMoves: [],
          phase: "gameover",
          winner: potentialWinner,
        };
      }

      const updatedState: GameState = {
        ...prev,
        points: newPoints,
        bar: newBar,
        bearOff: newBearOff,
        usedDice: newUsedDice,
        selectedPoint: null,
        validMoves: [],
        phase: "moving",
        winner: null,
      };

      const allDiceUsed = newUsedDice.every(Boolean);
      const stillHasMoves = hasAnyValidMove(updatedState);

      if (allDiceUsed || !stillHasMoves) {
        const nextPlayer: Player = player === 1 ? 2 : 1;
        return {
          ...updatedState,
          currentPlayer: nextPlayer,
          dice: [],
          usedDice: [],
          phase: "rolling",
        };
      }

      return updatedState;
    });
  }, []);

  // Skip turn when AI has no legal moves
  const skipAITurn = useCallback(() => {
    setState((prev) => {
      if (prev.phase !== "moving" || prev.currentPlayer !== 2) return prev;
      return {
        ...prev,
        currentPlayer: 1,
        dice: [],
        usedDice: [],
        phase: "rolling",
        selectedPoint: null,
        validMoves: [],
      };
    });
  }, []);

  const deselect = useCallback(() => {
    setState((prev) => ({ ...prev, selectedPoint: null, validMoves: [] }));
  }, []);

  const resetGame = useCallback(() => {
    setState(buildInitialState());
  }, []);

  const offerDouble = useCallback(() => {
    setState((prev) => {
      if (prev.phase !== "rolling" || prev.doubleOffered) return prev;
      if (prev.cubeHolder !== null && prev.cubeHolder !== prev.currentPlayer) return prev;
      if (prev.cubeValue >= 64) return prev;
      return { ...prev, doubleOffered: true };
    });
  }, []);

  const acceptDouble = useCallback(() => {
    setState((prev) => {
      if (!prev.doubleOffered) return prev;
      const newValue = Math.min(prev.cubeValue * 2, 64);
      const newHolder: Player = prev.currentPlayer === 1 ? 2 : 1; // cube goes to opponent
      return { ...prev, doubleOffered: false, cubeValue: newValue, cubeHolder: newHolder, phase: "rolling" };
    });
  }, []);

  const rejectDouble = useCallback(() => {
    setState((prev) => {
      if (!prev.doubleOffered) return prev;
      // The player who offered wins
      const offerer: Player = prev.currentPlayer;
      return { ...prev, doubleOffered: false, phase: "gameover", winner: offerer };
    });
  }, []);

  return { state, rollDice, selectChecker, moveChecker, moveCombined, moveAI, skipAITurn, deselect, resetGame, offerDouble, acceptDouble, rejectDouble };
}
