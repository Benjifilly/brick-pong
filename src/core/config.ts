/** Tunable game constants. Logical units; time in seconds. */
export const LOGICAL_WIDTH = 800;
export const LOGICAL_HEIGHT = 600;

export const PHYSICS_STEP = 1 / 120;   // fixed timestep
export const MAX_FRAME_DELTA = 0.25;   // clamp to avoid the spiral of death

export const BALL_RADIUS = 8;
export const BALL_SPEED = 420;         // units/s

export const PADDLE_WIDTH = 110;
export const PADDLE_HEIGHT = 16;
export const PADDLE_SPEED = 620;       // units/s
export const PADDLE_Y = LOGICAL_HEIGHT - 48;
export const PADDLE_MARGIN = 10;       // min gap from the side walls

export const MAX_BOUNCE_ANGLE = (60 * Math.PI) / 180; // radians from paddle normal
export const PADDLE_SPIN_FACTOR = 0.25;               // how much paddle motion bends the ball

// --- M2: bricks ---
export const BRICK_ROWS = 5;
export const BRICK_COLS = 9;
export const BRICK_GAP = 6;
export const BRICK_TOP = 70;            // y of the first brick row
export const BRICK_SIDE_PADDING = 40;   // left/right margin of the grid
export const BRICK_HEIGHT = 24;
export const NORMAL_HP = 1;
export const REINFORCED_HP = 2;
export const REINFORCED_ROWS = 2;       // the top N rows are reinforced

// --- M2: scoring & lives ---
export const POINTS_PER_HIT = 10;       // base points per brick hit, scaled by combo
export const STARTING_LIVES = 3;

// --- M2: input ---
export const LAUNCH_KEY = ' ';          // Space launches the ball / restarts
