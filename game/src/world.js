// The run itself: the turkey's physics, the farmer's pursuit, the obstacles,
// pickups and thrown knives, and the three stages from farmyard to kitchen.
// Everything here is pure state — rendering lives in render.js.
import {
  ESCAPE_DISTANCE, FARMER, FIELD, INVULNERABLE_SECONDS, KNIFE, LIVES,
  OBSTACLE, PICKUP, SCORE, STAGES, TURKEY,
} from './config.js';

export const EVENT_NONE = 0;
export const EVENT_HIT = 1;
export const EVENT_CORN = 2;
export const EVENT_FEATHER = 4;
export const EVENT_HEART = 8;
export const EVENT_THROW = 16;
export const EVENT_SPOTTED = 32;
export const EVENT_ESCAPED = 64;
export const EVENT_CAUGHT = 128;
export const EVENT_HIDE = 256;

const KIND_FENCE = 'fence';
const KIND_HAY = 'hay';
const KIND_CRATE = 'crate';
const KIND_PUDDLE = 'puddle';
const KIND_OVEN = 'oven';
const KIND_POT = 'pot';

const STAGE_OBSTACLES = [
  [KIND_FENCE, KIND_HAY, KIND_PUDDLE],
  [KIND_CRATE, KIND_HAY, KIND_FENCE, KIND_PUDDLE],
  [KIND_OVEN, KIND_POT, KIND_CRATE, KIND_FENCE],
];

function stageIndexFor(distance) {
  let index = 0;
  for (let i = 0; i < STAGES.length; i += 1) {
    if (distance >= STAGES[i].start) index = i;
  }
  return index;
}

export function stageFor(distance) {
  return STAGES[stageIndexFor(distance)];
}

export function createWorld(random) {
  const state = {
    distance: 0,
    score: 0,
    lives: LIVES,
    pursuit: FARMER.start,
    stamina: TURKEY.maxStamina,
    stage: 0,
    time: 0,
    /** The turkey's own physics state. */
    x: TURKEY.x,
    y: FIELD.groundY - TURKEY.height,
    vy: 0,
    grounded: true,
    sliding: false,
    slideTimer: 0,
    dashTimer: 0,
    dashCooldown: 0,
    hiding: false,
    hideTimer: 0,
    invulnerable: 0,
    runCycle: 0,
    speed: TURKEY.runSpeed,
    caught: false,
    escaped: false,
    reason: '',
    message: '',
    messageTimer: 0,
    /** Scrolling scenery, spawned decorations and the farmer's mood. */
    scroll: 0,
    spawnTimer: 1.0,
    cornTimer: 0.8,
    knifeTimer: KNIFE.interval,
    knifeWarnTimer: 0,
    obstacles: [],
    pickups: [],
    knives: [],
    decorations: [],
    farmerMood: 'walk',
    farmerAnim: 0,
    bestCombo: 0,
    cornStreak: 0,
  };

  function reset() {
    state.distance = 0;
    state.score = 0;
    state.lives = LIVES;
    state.pursuit = FARMER.start;
    state.stamina = TURKEY.maxStamina;
    state.stage = 0;
    state.time = 0;
    state.x = TURKEY.x;
    state.y = FIELD.groundY - TURKEY.height;
    state.vy = 0;
    state.grounded = true;
    state.sliding = false;
    state.slideTimer = 0;
    state.dashTimer = 0;
    state.dashCooldown = 0;
    state.hiding = false;
    state.hideTimer = 0;
    state.invulnerable = 0;
    state.runCycle = 0;
    state.speed = TURKEY.runSpeed;
    state.caught = false;
    state.escaped = false;
    state.reason = '';
    state.message = '';
    state.messageTimer = 0;
    state.scroll = 0;
    state.spawnTimer = 1.0;
    state.cornTimer = 0.8;
    state.knifeTimer = KNIFE.interval;
    state.knifeWarnTimer = 0;
    state.obstacles.length = 0;
    state.pickups.length = 0;
    state.knives.length = 0;
    state.decorations.length = 0;
    state.farmerMood = 'walk';
    state.farmerAnim = 0;
    state.bestCombo = 0;
    state.cornStreak = 0;
    seedDecorations();
  }

  function seedDecorations() {
    let x = 60;
    while (x < FIELD.width + 400) {
      state.decorations.push(makeDecoration(x));
      x += random.range(160, 320);
    }
  }

  function makeDecoration(x) {
    const stage = state.stage;
    const kinds = stage === 2
      ? ['window', 'pan', 'tile']
      : ['tree', 'fencepost', 'pumpkin', 'bush', 'barn'];
    return { x, kind: random.pick(kinds), seed: random.next(), scale: random.range(0.8, 1.25) };
  }

  function obstacleSize(kind) {
    switch (kind) {
      case KIND_FENCE: return { w: 40, h: 74 };
      case KIND_HAY: return { w: 76, h: 78 };
      case KIND_CRATE: return { w: 60, h: 66 };
      case KIND_PUDDLE: return { w: 120, h: 14 };
      case KIND_OVEN: return { w: 92, h: 96 };
      case KIND_POT: return { w: 84, h: 56 };
      default: return { w: 60, h: 60 };
    }
  }

  function spawnObstacle() {
    // Keep obstacles spaced so the turkey can land between two of them: the
    // last one must be well clear of the spawn point before another appears.
    const nearest = state.obstacles.reduce((far, o) => Math.max(far, o.x), -Infinity);
    if (nearest > FIELD.width + 60 - 380) return;
    const kinds = STAGE_OBSTACLES[state.stage];
    const kind = random.pick(kinds);
    const size = obstacleSize(kind);
    state.obstacles.push({
      kind,
      x: FIELD.width + 60,
      y: FIELD.groundY - size.h,
      w: size.w,
      h: size.h,
      passed: false,
      hit: false,
    });
  }

  function spawnPickup() {
    const roll = random.next();
    let kind = 'corn';
    if (roll < PICKUP.heartChance && state.lives < LIVES) kind = 'heart';
    else if (roll < PICKUP.heartChance + PICKUP.featherChance) kind = 'feather';
    const low = random.chance(0.55);
    state.pickups.push({
      kind,
      x: FIELD.width + 60,
      y: low ? FIELD.groundY - 46 : FIELD.groundY - 190,
      w: 34,
      h: 34,
      bob: random.next() * Math.PI * 2,
      taken: false,
    });
  }

  function turkeyBox() {
    const sliding = state.sliding || state.hiding;
    return {
      x: state.x + 6,
      y: state.y + (sliding ? 26 : 0),
      w: TURKEY.width - 12,
      h: TURKEY.height - (sliding ? 26 : 0),
    };
  }

  function overlaps(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  function applyHit(reason) {
    if (state.invulnerable > 0 || state.hiding) return EVENT_NONE;
    state.lives -= 1;
    state.pursuit = Math.min(100, state.pursuit + FARMER.hitPenalty);
    state.invulnerable = INVULNERABLE_SECONDS;
    state.cornStreak = 0;
    state.message = reason;
    state.messageTimer = 1.6;
    if (state.lives <= 0) {
      state.caught = true;
      state.reason = 'caught';
      return EVENT_HIT | EVENT_CAUGHT;
    }
    return EVENT_HIT;
  }

  /**
   * Advance the run one fixed step.
   * `steer` is -1, 0 or 1; `actions` is the input bitmask (see input.js).
   * `attract` is true on the title screen, where the world idles behind the menu.
   * Returns a bitmask of EVENT_* flags.
   */
  function step(dt, steer, actions, attract) {
    let events = EVENT_NONE;
    state.time += dt;
    if (state.messageTimer > 0) state.messageTimer -= dt;
    if (state.invulnerable > 0) state.invulnerable -= dt;
    if (state.dashCooldown > 0) state.dashCooldown -= dt;

    const scrollSpeed = Math.min(
      OBSTACLE.maxScroll,
      OBSTACLE.scroll + OBSTACLE.scrollPerMetre * state.distance,
    );
    state.scroll += scrollSpeed * dt;
    for (const deco of state.decorations) {
      deco.x -= scrollSpeed * dt * 0.55;
      if (deco.x < -160) {
        Object.assign(deco, makeDecoration(FIELD.width + random.range(40, 220)));
      }
    }

    if (attract) {
      // The title screen shows the farm drifting by with the turkey running in place.
      state.runCycle += dt * 9;
      state.farmerAnim += dt * 6;
      return EVENT_NONE;
    }

    if (state.caught || state.escaped) return EVENT_NONE;

    // --- the turkey ---
    const dashing = state.dashTimer > 0;
    if ((actions & 8) && state.dashCooldown <= 0 && state.stamina > 20 && !state.hiding) {
      state.dashTimer = TURKEY.dashTime;
      state.dashCooldown = TURKEY.dashCooldown;
      events |= EVENT_NONE;
    }
    if (state.dashTimer > 0) {
      state.dashTimer -= dt;
      state.stamina = Math.max(0, state.stamina - TURKEY.staminaDrain * dt);
      state.pursuit = Math.max(0, state.pursuit - FARMER.dashReliefPerSecond * dt);
    } else {
      state.stamina = Math.min(TURKEY.maxStamina, state.stamina + TURKEY.staminaRegen * dt);
    }
    const targetSpeed = dashing ? TURKEY.dashSpeed : TURKEY.runSpeed;
    state.speed += Math.max(-TURKEY.accel * dt, Math.min(TURKEY.accel * dt, targetSpeed - state.speed));
    // In the air the turkey can push forward over an obstacle but cannot drift
    // back: drifting back while jumping would stretch the jump over the obstacle
    // until the turkey came down on it.
    const steerSpeed = state.grounded || steer > 0 ? 260 : 0;
    state.x = Math.max(TURKEY.minX, Math.min(TURKEY.maxX, state.x + steer * steerSpeed * dt));

    if ((actions & 2) && state.grounded && !state.hiding) {
      state.vy = TURKEY.jumpVelocity;
      state.grounded = false;
      state.sliding = false;
    }
    if ((actions & 4) && state.grounded && !state.hiding) {
      state.sliding = true;
      state.slideTimer = TURKEY.slideTime;
    }
    if (state.slideTimer > 0) {
      state.slideTimer -= dt;
      if (state.slideTimer <= 0) state.sliding = false;
    }
    state.vy += TURKEY.gravity * dt;
    state.y += state.vy * dt;
    if (state.y >= FIELD.groundY - TURKEY.height) {
      state.y = FIELD.groundY - TURKEY.height;
      state.vy = 0;
      state.grounded = true;
    }
    state.runCycle += dt * (dashing ? 16 : 10);

    // --- hiding in a haystack ---
    if ((actions & 16) && state.grounded && !state.hiding) {
      const near = state.obstacles.find((o) => o.kind === KIND_HAY && Math.abs(o.x - state.x) < 150 && !o.hit);
      if (near) {
        state.hiding = true;
        state.hideTimer = 2.0;
        near.hit = true;
        state.pursuit = Math.max(0, state.pursuit - FARMER.hideRelief);
        state.message = 'Hidden in the hay! The farmer runs past...';
        state.messageTimer = 2.0;
        events |= EVENT_HIDE;
      }
    }
    if (state.hiding) {
      state.hideTimer -= dt;
      if (state.hideTimer <= 0) state.hiding = false;
    }

    // --- distance, score and the farmer closing in ---
    const metres = (scrollSpeed * dt) / 12;
    state.distance += metres;
    state.score += metres * SCORE.perMetre;
    state.pursuit = Math.min(100, state.pursuit + (FARMER.creepPerSecond + FARMER.creepPerMetre * state.distance) * dt);
    const newStage = stageIndexFor(state.distance);
    if (newStage !== state.stage) {
      state.stage = newStage;
      state.message = newStage === 1 ? 'Into the barn — mind the pitchforks!' : 'The kitchen! Dodge the oven and knives!';
      state.messageTimer = 2.4;
      events |= EVENT_SPOTTED;
    }
    if (state.pursuit >= 100) {
      state.caught = true;
      state.reason = 'caught';
      return events | EVENT_CAUGHT;
    }
    if (state.distance >= ESCAPE_DISTANCE) {
      state.escaped = true;
      state.score += SCORE.escapeBonus;
      return events | EVENT_ESCAPED;
    }

    // --- farmer mood: he sprints when close, trudges when far ---
    state.farmerMood = state.pursuit > 75 ? 'sprint' : state.pursuit > 50 ? 'run' : 'walk';
    state.farmerAnim += dt * (state.pursuit > 75 ? 13 : state.pursuit > 50 ? 10 : 7);

    // --- spawning ---
    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      spawnObstacle();
      const tightness = Math.pow(OBSTACLE.intervalScale, state.distance / 60);
      state.spawnTimer = Math.max(OBSTACLE.minInterval, OBSTACLE.interval * tightness) * random.range(0.85, 1.2);
    }
    state.cornTimer -= dt;
    if (state.cornTimer <= 0) {
      spawnPickup();
      state.cornTimer = PICKUP.cornInterval * random.range(0.7, 1.3);
    }

    // --- the farmer throws a carving knife ---
    // Never while a solid obstacle is close ahead (the turkey could not both
    // jump the obstacle and dodge the knife) and never while the turkey is
    // mid-jump (it could land on the knife): wait half a second instead.
    state.knifeTimer -= dt;
    if (state.knifeTimer <= 0 && !state.hiding) {
      const obstacleNear = state.obstacles.some(
        (o) => o.kind !== 'puddle' && o.x > state.x - 50 && o.x < state.x + 600,
      );
      if (!obstacleNear && state.grounded) {
        const high = random.chance(0.5);
        state.knives.push({
          x: 60,
          // Low knives skim the ground (jump them); high knives fly at head
          // height (slide under them, or jump with good timing).
          y: high ? FIELD.groundY - 60 : FIELD.groundY - 22,
          vx: KNIFE.speed + state.distance * 0.08,
          vy: 0,
          size: KNIFE.size,
          spin: 0,
          high,
        });
        state.knifeTimer = Math.max(KNIFE.minInterval, KNIFE.interval - state.pursuit * 0.014) * random.range(0.85, 1.2);
        state.knifeWarnTimer = 0.5;
        events |= EVENT_THROW;
      } else {
        state.knifeTimer = 0.5;
      }
    }
    if (state.knifeWarnTimer > 0) state.knifeWarnTimer -= dt;

    // --- move everything left ---
    for (const obstacle of state.obstacles) obstacle.x -= scrollSpeed * dt;
    for (const pickup of state.pickups) {
      pickup.x -= scrollSpeed * dt;
      pickup.bob += dt * 4;
    }
    for (const knife of state.knives) {
      knife.x += knife.vx * dt;
      knife.spin += dt * 14;
    }
    state.obstacles = state.obstacles.filter((o) => o.x + o.w > -80);
    state.pickups = state.pickups.filter((p) => p.x + p.w > -40 && !p.taken);
    state.knives = state.knives.filter((k) => k.x < FIELD.width + 80);

    // --- collisions ---
    const box = turkeyBox();
    for (const obstacle of state.obstacles) {
      if (obstacle.hit || obstacle.passed) continue;
      const solid = obstacle.kind !== KIND_PUDDLE;
      if (solid && overlaps(box, obstacle)) {
        obstacle.hit = true;
        const hit = applyHit(obstacle.kind === KIND_OVEN ? 'Ouch! The oven is HOT!' : 'Bonk! Tripped over the ' + obstacle.kind + '!');
        events |= hit;
        if (events & EVENT_CAUGHT) return events;
      } else if (!solid && overlaps(box, obstacle)) {
        // A puddle (or a spilled pot) only slows the turkey and lets the farmer gain.
        obstacle.passed = true;
        state.pursuit = Math.min(100, state.pursuit + FARMER.stumblePenalty);
        state.message = 'Splash! The farmer gains ground!';
        state.messageTimer = 1.4;
      } else if (obstacle.x + obstacle.w < state.x) {
        obstacle.passed = true;
      }
    }
    for (const pickup of state.pickups) {
      if (pickup.taken) continue;
      const pickupBox = { x: pickup.x, y: pickup.y + Math.sin(pickup.bob) * 5, w: pickup.w, h: pickup.h };
      if (overlaps(box, pickupBox)) {
        pickup.taken = true;
        if (pickup.kind === 'corn') {
          state.score += SCORE.corn;
          state.pursuit = Math.max(0, state.pursuit - FARMER.cornRelief);
          state.cornStreak += 1;
          state.bestCombo = Math.max(state.bestCombo, state.cornStreak);
          events |= EVENT_CORN;
        } else if (pickup.kind === 'feather') {
          state.score += SCORE.feather;
          state.pursuit = Math.max(0, state.pursuit - FARMER.featherRelief);
          state.message = 'Golden feather! +50';
          state.messageTimer = 1.2;
          events |= EVENT_FEATHER;
        } else {
          state.lives = Math.min(LIVES, state.lives + 1);
          state.message = 'A heart! +1 life';
          state.messageTimer = 1.2;
          events |= EVENT_HEART;
        }
      }
    }
    for (const knife of state.knives) {
      const knifeBox = { x: knife.x - 17, y: knife.y - 17, w: 34, h: 34 };
      if (overlaps(box, knifeBox)) {
        knife.x = FIELD.width + 999;
        const hit = applyHit('A carving knife grazed the turkey!');
        events |= hit;
        if (events & EVENT_CAUGHT) return events;
      }
    }
    return events;
  }

  reset();
  return { state, reset, step };
}
