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
