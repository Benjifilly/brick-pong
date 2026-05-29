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

// --- M3: special bricks ---
export const MOVING_ROW = 2;            // this grid row oscillates horizontally
export const MOVING_AMPLITUDE = 30;     // units of horizontal oscillation
export const MOVING_SPEED = 1.4;        // radians/second of the sine
export const SURPRISE_EVERY = 7;        // every Nth non-special brick drops a capsule

// --- M3: power-up capsules ---
export const POWERUP_SIZE = 34;         // capsule square side (units)
export const POWERUP_FALL_SPEED = 160;  // units/s downward

// --- M3: power-up effects ---
export const FIREBALL_DURATION = 8;     // seconds the ball pierces bricks
export const MAGNET_DURATION = 10;      // seconds the paddle catches balls
export const PADDLE_SIZE_DURATION = 10; // seconds a grow/shrink lasts
export const PADDLE_GROW_FACTOR = 1.6;
export const PADDLE_SHRINK_FACTOR = 0.6;

// --- M3: multiball ---
export const MULTIBALL_SPREAD = (18 * Math.PI) / 180; // angle between split balls
export const MAX_BALLS = 9;             // safety cap on simultaneous balls
