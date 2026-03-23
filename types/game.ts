export type Player = 1 | 2;

export type Point = {
  checkers: number;
  player: Player | null;
};

export type GameState = {
  points: Point[];
  bar: { p1: number; p2: number };
  bearOff: { p1: number; p2: number };
  dice: number[];
  usedDice: boolean[];
  currentPlayer: Player;
  selectedPoint: number | null;
  validMoves: number[];
  phase: "rolling" | "moving" | "gameover";
  winner: Player | null;
  cubeValue: number;          // 2, 4, 8, 16, 32, 64 (starts at 2, meaning "not yet doubled")
  cubeHolder: Player | null;  // null = centered (either can offer), 1 or 2 = holds the cube
  doubleOffered: boolean;     // pending offer waiting for response
};
