//! Fish-swarm simulation core for the browser.
//!
//! All state lives in this wasm module. JavaScript only reads the exported
//! render/stats/event views and drives time with `step` / `stepMany`.

const std = @import("std");
const builtin = @import("builtin");

pub const VERSION: u32 = 3;

// Single source of truth for population sizes. JS reads these through the
// exports below; the native trainer uses the same constants.
pub const PREY_COUNT: usize = 2000;
pub const PREDATOR_COUNT: usize = 10;

// Fixed-size wasm arrays hold exactly the configured population. Counts are
// compile-time constants, so no spare capacity or runtime ceiling is needed.
const MAX_AGENTS: usize = PREY_COUNT + PREDATOR_COUNT;

// Shared with the native trainer so headless and browser runs use one clock.
pub const DT: f32 = 1.0 / 60.0;

// Rendering / ABI layouts.
const RENDER_STRIDE: u32 = 8;
const STATS_STRIDE: u32 = 8;
const EVENT_STRIDE: u32 = 6;
const EVENT_CAPACITY: usize = 64;

// Neural network: 18 inputs -> 12 hidden -> 3 thrust outputs.
const INPUTS: usize = 18;
const HIDDEN: usize = 12;
const OUTPUTS: usize = 3;
const W1_SIZE: usize = INPUTS * HIDDEN;
const B1_SIZE: usize = HIDDEN;
const W2_SIZE: usize = HIDDEN * OUTPUTS;
const B2_SIZE: usize = OUTPUTS;
pub const WEIGHT_COUNT: usize = W1_SIZE + B1_SIZE + W2_SIZE + B2_SIZE;
pub const ELITE_COUNT: usize = 8;
const W1_OFF: usize = 0;
const B1_OFF: usize = W1_SIZE;
const W2_OFF: usize = B1_OFF + B1_SIZE;
const B2_OFF: usize = W2_OFF + W2_SIZE;

// Tunable simulation constants (see zig-implementation.md).
// No bounding box: a soft radial fence replaces it. Prey roam freely inside
// FREE_RADIUS; crossing it costs energy immediately and grows linearly, so
// twice that radius (100) is unsurvivable. Predators ignore the drain.
const FREE_RADIUS: f32 = 50;
const DRAIN_BASE: f32 = 10; // energy/s the instant r >= 50 (regen is only 3/s)
const DRAIN_PER_METER: f32 = 50; // +50 energy/s per metre outside, uncapped
const LETHAL_RADIUS: f32 = FREE_RADIUS * 2; // 100

// Hard floor at the old box's bottom; there is no ceiling any more.
const FLOOR_Y: f32 = -15;
const FLOOR_PENALTY: f32 = 70;

const PREY_MAX_SPEED: f32 = 12;
const PREY_MAX_ACCEL: f32 = 18;
const PRED_MAX_SPEED: f32 = 40;
const PRED_MAX_ACCEL: f32 = 20;
const DRAG: f32 = 0.8;
const REGEN: f32 = 3;
const ACCEL_COST: f32 = 0.05;
const MAX_ENERGY: f32 = 100;
const INITIAL_ENERGY: f32 = 100;
// Eat radius tracks the 3× bigger predator model in zig-demo.js.
const EAT_RADIUS: f32 = 3.6;
const EAT_COOLDOWN: f32 = 0.001;
const GRACE_TIME: f32 = 5;
const PERCEPTION: f32 = 12;
const MAX_NEIGHBORS: usize = 8;
const MUT_PROB: f32 = 0.08;
const RESET_PROB: f32 = 0.01;
const SIGMA: f32 = 0.25;

// Spatial hash grid (cell size = perception radius), covering the lethal radius.
const CELL_SIZE: f32 = PERCEPTION;
const GRID_HALF: f32 = LETHAL_RADIUS;
const GRID_X: usize = 17; // 2 * 100 / 12, rounded up
const GRID_Y: usize = 17;
const GRID_Z: usize = 17;
const CELL_COUNT: usize = GRID_X * GRID_Y * GRID_Z;

const Vec3 = struct {
    x: f32 = 0,
    y: f32 = 0,
    z: f32 = 0,

    fn add(self: Vec3, other: Vec3) Vec3 {
        return .{ .x = self.x + other.x, .y = self.y + other.y, .z = self.z + other.z };
    }
    fn sub(self: Vec3, other: Vec3) Vec3 {
        return .{ .x = self.x - other.x, .y = self.y - other.y, .z = self.z - other.z };
    }
    fn scale(self: Vec3, s: f32) Vec3 {
        return .{ .x = self.x * s, .y = self.y * s, .z = self.z * s };
    }
    fn lengthSq(self: Vec3) f32 {
        return self.x * self.x + self.y * self.y + self.z * self.z;
    }
};

const Agent = struct {
    pos: Vec3 = .{},
    vel: Vec3 = .{},
    thrust: Vec3 = .{}, // previous command, also used as NN input
    energy: f32 = INITIAL_ENERGY,
    age: f32 = 0,
    generation: u32 = 0,
    id: u32 = 0,
    fitness: f32 = 0,
    cooldown: f32 = 0,
    alive: bool = true,
};

const Genome = struct {
    weights: [WEIGHT_COUNT]f32 = undefined,
    generation: u32 = 0,
};

var agents: [MAX_AGENTS]Agent = undefined;
var genomes: [MAX_AGENTS]Genome = undefined;

// Top ELITE_COUNT genomes seen so far. Weights are flat/contiguous so both
// wasm (JS) and the native trainer can read/write them directly.
var elite_weights: [ELITE_COUNT][WEIGHT_COUNT]f32 = undefined;
var elite_generation: [ELITE_COUNT]u32 = undefined;
var elite_fitness: [ELITE_COUNT]f32 = undefined;
var genome_input: [ELITE_COUNT * WEIGHT_COUNT]f32 = undefined;

var sim_time: f32 = 0;
var accumulator: f32 = 0;
var next_id: u32 = 1;
var deaths_total: u32 = 0;
var births_total: u32 = 0;
var eats_total: u32 = 0;
var best_fitness: f32 = 0;
var rng_state: u64 = 1;

var render_buffer: [MAX_AGENTS * RENDER_STRIDE]f32 = undefined;
var ids_buffer: [MAX_AGENTS]u32 = undefined;
var stats_buffer: [STATS_STRIDE]f32 = undefined;
var event_buffer: [EVENT_CAPACITY * EVENT_STRIDE]f32 = undefined;
var active_events: u32 = 0;

var grid_heads: [CELL_COUNT]i32 = undefined;
var grid_next: [MAX_AGENTS]i32 = undefined;
var grid_counts: [CELL_COUNT]u16 = undefined;

// Native trainer can split the prey loop across persistent threads. Workers
// read a stable snapshot and write only their own indices; respawns (RNG and
// events) are applied serially after the barrier.
pub const MAX_WORKERS: usize = 64;
pub var worker_threads: usize = 1;
var snap_pos: [MAX_AGENTS]Vec3 = undefined;
var snap_vel: [MAX_AGENTS]Vec3 = undefined;

const Death = struct { idx: usize, cause: u8 };
const DeathList = struct {
    items: [PREY_COUNT]Death = undefined,
    len: usize = 0,

    fn add(self: *DeathList, idx: usize, cause: u8) void {
        self.items[self.len] = .{ .idx = idx, .cause = cause };
        self.len += 1;
    }
};

const SharedWork = struct {
    generation: std.atomic.Value(u32) = .init(0),
    done: std.atomic.Value(u32) = .init(0),
    stop: std.atomic.Value(bool) = .init(false),
    h: f32 = 0,
    in_grace: bool = false,
};

var shared: SharedWork = .{};
const Worker = struct {
    shared: *SharedWork,
    start: usize = 0,
    end: usize = 0,
    seen: u32 = 0,
    deaths: DeathList = .{},

    fn run(self: *Worker) void {
        while (true) {
            const gen = self.shared.generation.load(.acquire);
            if (gen != self.seen) {
                self.deaths.len = 0;
                preyLoop(self.shared.h, self.shared.in_grace, self.start, self.end, &self.deaths);
                self.seen = gen;
                _ = self.shared.done.fetchAdd(1, .release);
            } else {
                if (self.shared.stop.load(.acquire)) return;
                std.Thread.yield() catch {};
            }
        }
    }
};
var workers: [MAX_WORKERS]Worker = undefined;
var threads: [MAX_WORKERS]std.Thread = undefined;
var threads_active: usize = 0;

/// Spawn a persistent pool once, before training starts. No-op on wasm.
pub fn setThreads(n: usize) void {
    if (builtin.target.cpu.arch.isWasm()) return;
    shutdownThreads();
    worker_threads = if (n == 0) 1 else @min(n, MAX_WORKERS);
    if (worker_threads <= 1) return;

    shared = .{};
    const span = (PREY_COUNT + worker_threads - 1) / worker_threads;
    var spawned: usize = 0;
    for (0..worker_threads) |t| {
        workers[t] = .{
            .shared = &shared,
            .start = t * span,
            .end = @min((t + 1) * span, PREY_COUNT),
        };
        threads[t] = std.Thread.spawn(.{}, Worker.run, .{&workers[t]}) catch break;
        spawned += 1;
    }
    if (spawned != worker_threads) {
        shared.stop.store(true, .release);
        for (threads[0..spawned]) |th| th.join();
        worker_threads = 1;
        shared = .{};
        return;
    }
    threads_active = spawned;
}

pub fn shutdownThreads() void {
    if (builtin.target.cpu.arch.isWasm() or threads_active == 0) return;
    shared.stop.store(true, .release);
    for (threads[0..threads_active]) |th| th.join();
    threads_active = 0;
    shared = .{};
}

fn snapshotAgents() void {
    for (0..MAX_AGENTS) |i| {
        snap_pos[i] = agents[i].pos;
        snap_vel[i] = agents[i].vel;
    }
}

/// Slice the prey loop over the pool. Every worker gets the same tick-start
/// state via `snap_pos`/`snap_vel`, so results do not depend on thread count.
fn parallelPrey(h: f32, in_grace: bool) void {
    snapshotAgents();
    if (builtin.target.cpu.arch.isWasm() or threads_active == 0) {
        var deaths: DeathList = .{};
        preyLoop(h, in_grace, 0, PREY_COUNT, &deaths);
        applyDeaths(&deaths);
        return;
    }

    shared.h = h;
    shared.in_grace = in_grace;
    for (workers[0..threads_active]) |*w| w.deaths.len = 0;
    shared.done.store(0, .release);
    _ = shared.generation.fetchAdd(1, .release);

    while (shared.done.load(.acquire) < threads_active) std.Thread.yield() catch {};

    // Serial phase: RNG, events and elite updates are not thread-safe.
    for (workers[0..threads_active]) |*w| applyDeaths(&w.deaths);
}

fn applyDeaths(deaths: *const DeathList) void {
    for (deaths.items[0..deaths.len]) |d| respawn(d.idx, d.cause, null);
}

// ---------------------------------------------------------------------------
// Small deterministic PRNG (splitmix64).
// ---------------------------------------------------------------------------

fn nextU64() u64 {
    rng_state +%= 0x9E3779B97F4A7C15;
    var z = rng_state;
    z = (z ^ (z >> 30)) *% 0xBF58476D1CE4E5B9;
    z = (z ^ (z >> 27)) *% 0x94D049BB133111EB;
    return z ^ (z >> 31);
}

fn randomFloat() f32 {
    return @as(f32, @floatFromInt(nextU64() >> 40)) / 16777216.0;
}

fn randomSym() f32 {
    return randomFloat() * 2 - 1;
}

/// Cheap approximation of N(0, 1): sum of three uniforms, std ~= 1.
fn gaussian() f32 {
    return (randomFloat() + randomFloat() + randomFloat() - 1.5) * 2;
}

fn randomVec(scale: f32) Vec3 {
    return .{ .x = randomSym() * scale, .y = randomSym() * scale, .z = randomSym() * scale };
}

/// Random point inside a sphere, used for the box-free tank.
fn randomBallPoint(radius: f32) Vec3 {
    const dir = randomVec(1);
    const len2 = dir.lengthSq();
    if (len2 < 1e-6) return Vec3{};
    return dir.scale(radius * @sqrt(randomFloat()) / @sqrt(len2));
}

/// Rational tanh approximation: max error ~0.006 on [-4, 4], no exp call.
/// The NN runs this 30k times per tick, so avoiding libm is the main win.
fn tanhFast(x: f32) f32 {
    if (x >= 4) return 1;
    if (x <= -4) return -1;
    const x2 = x * x;
    const v = x * (22 + x2) / (22 + 8 * x2);
    return @min(@max(v, @as(f32, -1)), @as(f32, 1));
}

fn clamp01(x: f32) f32 {
    return @min(@max(x, @as(f32, 0)), @as(f32, 1));
}

// ---------------------------------------------------------------------------
// Neural network.
// ---------------------------------------------------------------------------

fn infer(w: *const [WEIGHT_COUNT]f32, input: *const [INPUTS]f32, out: *[OUTPUTS]f32) void {
    var hidden: [HIDDEN]f32 = undefined;

    for (0..HIDDEN) |h| {
        var sum = w[B1_OFF + h];
        const row = W1_OFF + h * INPUTS;
        for (0..INPUTS) |i| sum += w[row + i] * input[i];
        hidden[h] = tanhFast(sum);
    }

    for (0..OUTPUTS) |o| {
        var sum = w[B2_OFF + o];
        const row = W2_OFF + o * HIDDEN;
        for (0..HIDDEN) |h| sum += w[row + h] * hidden[h];
        out[o] = tanhFast(sum);
    }
}

fn mutate(w: *[WEIGHT_COUNT]f32) void {
    for (w) |*weight| {
        const r = randomFloat();
        if (r < RESET_PROB) {
            weight.* = randomSym();
        } else if (r < RESET_PROB + MUT_PROB) {
            weight.* += gaussian() * SIGMA;
        }
        weight.* = std.math.clamp(weight.*, @as(f32, -3), @as(f32, 3));
    }
}

// ---------------------------------------------------------------------------
// Spatial grid.
// ---------------------------------------------------------------------------

fn cellAxis(value: f32, half: f32, cells: usize) usize {
    const raw = @floor((value + half) / CELL_SIZE);
    if (raw <= 0) return 0;
    if (raw >= @as(f32, @floatFromInt(cells - 1))) return cells - 1;
    return @intFromFloat(raw);
}

fn cellIndex(p: Vec3) usize {
    const x = cellAxis(p.x, GRID_HALF, GRID_X);
    const y = cellAxis(p.y, GRID_HALF, GRID_Y);
    const z = cellAxis(p.z, GRID_HALF, GRID_Z);
    return (z * GRID_Y + y) * GRID_X + x;
}

const CellRange = struct {
    x0: usize, x1: usize,
    y0: usize, y1: usize,
    z0: usize, z1: usize,
};

/// Inclusive cell block of `radius` cells around the cell containing `p`.
fn cellRange(p: Vec3, radius: usize) CellRange {
    const cx = cellAxis(p.x, GRID_HALF, GRID_X);
    const cy = cellAxis(p.y, GRID_HALF, GRID_Y);
    const cz = cellAxis(p.z, GRID_HALF, GRID_Z);
    return .{
        .x0 = cx -| radius,
        .x1 = @min(cx + radius, GRID_X - 1),
        .y0 = cy -| radius,
        .y1 = @min(cy + radius, GRID_Y - 1),
        .z0 = cz -| radius,
        .z1 = @min(cz + radius, GRID_Z - 1),
    };
}

fn rebuildGrid() void {
    for (&grid_heads, &grid_counts) |*head, *count| {
        head.* = -1;
        count.* = 0;
    }
    for (0..PREY_COUNT) |i| {
        const c = cellIndex(agents[i].pos);
        grid_next[i] = grid_heads[c];
        grid_heads[c] = @intCast(i);
        grid_counts[c] += 1;
    }
}

const Nearest = struct { d2: f32, pos: Vec3, vel: Vec3 };

/// Nearest prey via a 5x5x5 cell block, with an exact full-scan fallback for
/// predators that are far outside the swarm.
fn nearestPrey(p: Vec3) Nearest {
    var best = Nearest{ .d2 = 1e30, .pos = Vec3{}, .vel = Vec3{} };
    const r = cellRange(p, 2);
    for (r.z0..r.z1 + 1) |zz| {
        for (r.y0..r.y1 + 1) |yy| {
            for (r.x0..r.x1 + 1) |xx| {
                const cell = (zz * GRID_Y + yy) * GRID_X + xx;
                if (grid_counts[cell] == 0) continue;
                var j = grid_heads[cell];
                while (j != -1) {
                    const k: usize = @intCast(j);
                    const d2 = agents[k].pos.sub(p).lengthSq();
                    if (d2 < best.d2) best = .{ .d2 = d2, .pos = agents[k].pos, .vel = agents[k].vel };
                    j = grid_next[k];
                }
            }
        }
    }
    if (best.d2 < 1e30) return best;

    for (0..PREY_COUNT) |k| {
        const d2 = agents[k].pos.sub(p).lengthSq();
        if (d2 < best.d2) best = .{ .d2 = d2, .pos = agents[k].pos, .vel = agents[k].vel };
    }
    return best;
}

fn buildInput(idx: usize, input: *[INPUTS]f32) void {
    const self = agents[idx];
    // Positions/velocities come from the tick-start snapshot: workers may
    // update other prey concurrently, but neighbours must be stable.
    const self_pos = snap_pos[idx];
    const self_vel = snap_vel[idx];

    input[0] = self_vel.x / PREY_MAX_SPEED;
    input[1] = self_vel.y / PREY_MAX_SPEED;
    input[2] = self_vel.z / PREY_MAX_SPEED;
    input[3] = clamp01(self.energy / MAX_ENERGY);

    // Nearest predator, relative position and velocity.
    var best_dist2: f32 = 1e30;
    var pred_rel_pos = Vec3{};
    var pred_rel_vel = Vec3{};
    for (PREY_COUNT..PREY_COUNT + PREDATOR_COUNT) |j| {
        const rel = snap_pos[j].sub(self_pos);
        const d2 = rel.lengthSq();
        if (d2 < best_dist2) {
            best_dist2 = d2;
            pred_rel_pos = rel;
            pred_rel_vel = snap_vel[j].sub(self_vel);
        }
    }
    input[4] = pred_rel_pos.x / PERCEPTION;
    input[5] = pred_rel_pos.y / PERCEPTION;
    input[6] = pred_rel_pos.z / PERCEPTION;
    input[7] = pred_rel_vel.x / PRED_MAX_SPEED;
    input[8] = pred_rel_vel.y / PRED_MAX_SPEED;
    input[9] = pred_rel_vel.z / PRED_MAX_SPEED;

    // Average velocity of up to MAX_NEIGHBORS nearby prey.
    var sum_vel = Vec3{};
    var count: usize = 0;
    const cx = cellAxis(self_pos.x, GRID_HALF, GRID_X);
    const cy = cellAxis(self_pos.y, GRID_HALF, GRID_Y);
    const cz = cellAxis(self_pos.z, GRID_HALF, GRID_Z);

    outer: for (0..3) |dzi| {
        const dz: isize = @as(isize, @intCast(dzi)) - 1;
        const zz: isize = @as(isize, @intCast(cz)) + dz;
        if (zz < 0 or zz >= @as(isize, @intCast(GRID_Z))) continue;

        for (0..3) |dyi| {
            const dy: isize = @as(isize, @intCast(dyi)) - 1;
            const yy: isize = @as(isize, @intCast(cy)) + dy;
            if (yy < 0 or yy >= @as(isize, @intCast(GRID_Y))) continue;

            for (0..3) |dxi| {
                const dx: isize = @as(isize, @intCast(dxi)) - 1;
                const xx: isize = @as(isize, @intCast(cx)) + dx;
                if (xx < 0 or xx >= @as(isize, @intCast(GRID_X))) continue;

                const cell = (@as(usize, @intCast(zz)) * GRID_Y + @as(usize, @intCast(yy))) * GRID_X + @as(usize, @intCast(xx));
                if (grid_counts[cell] == 0) continue; // most cells are empty
                var j = grid_heads[cell];
                while (j != -1) {
                    const other: usize = @intCast(j);
                    if (other != idx) {
                        const rel = snap_pos[other].sub(self_pos);
                        if (rel.lengthSq() < PERCEPTION * PERCEPTION) {
                            sum_vel = sum_vel.add(snap_vel[other]);
                            count += 1;
                            if (count >= MAX_NEIGHBORS) break :outer;
                        }
                    }
                    j = grid_next[other];
                }
            }
        }
    }

    const inv_count: f32 = if (count > 0) 1 / @as(f32, @floatFromInt(count)) else 0;
    input[10] = sum_vel.x * inv_count / PREY_MAX_SPEED;
    input[11] = sum_vel.y * inv_count / PREY_MAX_SPEED;
    input[12] = sum_vel.z * inv_count / PREY_MAX_SPEED;
    input[13] = @as(f32, @floatFromInt(count)) / @as(f32, @floatFromInt(MAX_NEIGHBORS));

    // Distance from the tank centre; 0 at the centre, 1 at the drain limit.
    input[14] = clamp01(@sqrt(self_pos.lengthSq()) / FREE_RADIUS);

    input[15] = self.thrust.x / PREY_MAX_ACCEL;
    input[16] = self.thrust.y / PREY_MAX_ACCEL;
    input[17] = self.thrust.z / PREY_MAX_ACCEL;
}

// ---------------------------------------------------------------------------
// Movement, radial drain, reproduction.
// ---------------------------------------------------------------------------

fn integrate(a: *Agent, thrust: Vec3, max_speed: f32, h: f32) void {
    a.thrust = thrust;
    const accel = thrust.sub(a.vel.scale(DRAG));
    a.vel = a.vel.add(accel.scale(h));

    const speed2 = a.vel.lengthSq();
    const limit2 = max_speed * max_speed;
    if (speed2 > limit2) a.vel = a.vel.scale(max_speed / @sqrt(speed2));

    a.pos = a.pos.add(a.vel.scale(h));
}

/// Soft radial fence: free inside FREE_RADIUS, then a fixed hit plus a steep
/// linear rise with no upper clamp, so prey cannot survive past LETHAL_RADIUS.
fn radialDrain(pos: Vec3) f32 {
    const over = @sqrt(pos.lengthSq()) - FREE_RADIUS;
    if (over < 0) return 0;
    return DRAIN_BASE + DRAIN_PER_METER * over;
}

/// Hard floor at FLOOR_Y; there is no ceiling. Prey pay FLOOR_PENALTY energy,
/// predators only bounce. Reflection is damped so hits cannot be farmed.
fn floorCollide(a: *Agent, energy_penalty: bool) void {
    if (a.pos.y >= FLOOR_Y) return;
    a.pos.y = FLOOR_Y;
    a.vel.y = -a.vel.y * 0.5;
    if (energy_penalty) a.energy -= FLOOR_PENALTY;
}

fn selectParent(exclude: usize) usize {
    var total: f32 = 0;
    for (0..PREY_COUNT) |i| {
        if (i == exclude or !agents[i].alive) continue;
        total += agents[i].fitness + 0.01;
    }

    if (total <= 0) {
        for (0..PREY_COUNT) |i| {
            if (i != exclude and agents[i].alive) return i;
        }
        return 0;
    }

    var pick = randomFloat() * total;
    for (0..PREY_COUNT) |i| {
        if (i == exclude or !agents[i].alive) continue;
        pick -= agents[i].fitness + 0.01;
        if (pick <= 0) return i;
    }
    return 0;
}

fn addEvent(kind: u8, id: u32, p: Vec3, parent_id: u32) void {
    if (active_events >= EVENT_CAPACITY) return;
    const b = @as(usize, active_events) * @as(usize, EVENT_STRIDE);
    event_buffer[b] = @floatFromInt(kind);
    event_buffer[b + 1] = @floatFromInt(id);
    event_buffer[b + 2] = p.x;
    event_buffer[b + 3] = p.y;
    event_buffer[b + 4] = p.z;
    event_buffer[b + 5] = @floatFromInt(parent_id);
    active_events += 1;
}

fn respawn(idx: usize, cause: u8, parent_opt: ?usize) void {
    const parent = parent_opt orelse selectParent(idx);

    var copy: [WEIGHT_COUNT]f32 = undefined;
    var parent_generation: u32 = 0;
    var parent_id: u32 = 0;
    if (parent == idx) {
        copy = elite_weights[0];
        parent_generation = elite_generation[0];
    } else {
        copy = genomes[parent].weights;
        parent_generation = genomes[parent].generation;
        parent_id = agents[parent].id;
    }

    mutate(&copy);
    genomes[idx].weights = copy;
    genomes[idx].generation = parent_generation +% 1;

    var a = &agents[idx];
    a.id = next_id;
    next_id +%= 1;
    a.pos = agents[parent].pos.add(randomVec(0.5));
    a.pos.y = @max(a.pos.y, FLOOR_Y); // never spawn below the floor
    a.vel = agents[parent].vel.add(randomVec(0.5));
    a.thrust = .{};
    a.energy = INITIAL_ENERGY;
    a.age = 0;
    a.generation = genomes[idx].generation;
    a.fitness = 0;
    a.cooldown = 0;
    a.alive = true;

    deaths_total += 1;
    births_total += 1;
    addEvent(cause, a.id, a.pos, parent_id);
    addEvent(1, a.id, a.pos, parent_id);
}

fn trackBest() void {
    for (0..PREY_COUNT) |i| {
        const f = agents[i].fitness;
        if (f <= elite_fitness[ELITE_COUNT - 1]) continue;

        var slot = ELITE_COUNT - 1;
        while (slot > 0 and elite_fitness[slot - 1] < f) : (slot -= 1) {
            elite_weights[slot] = elite_weights[slot - 1];
            elite_generation[slot] = elite_generation[slot - 1];
            elite_fitness[slot] = elite_fitness[slot - 1];
        }
        elite_weights[slot] = genomes[i].weights;
        elite_generation[slot] = genomes[i].generation;
        elite_fitness[slot] = f;
    }
    best_fitness = elite_fitness[0];
}

/// Overwrite part of the prey population with mutated elites, for loading
/// pretrained weights while keeping diversity.
fn seedFromElites(fraction: f32) void {
    const count: usize = @intFromFloat(@as(f32, @floatFromInt(PREY_COUNT)) * clamp01(fraction));
    for (0..count) |i| {
        const pick: usize = @intFromFloat(randomFloat() * @as(f32, @floatFromInt(ELITE_COUNT)));
        const e = @min(pick, ELITE_COUNT - 1);

        var copy = elite_weights[e];
        mutate(&copy);
        genomes[i].weights = copy;
        genomes[i].generation = elite_generation[e] +% 1;
        agents[i].generation = genomes[i].generation;
    }
}

fn refreshOutputs() void {
    const total = PREY_COUNT + PREDATOR_COUNT;
    var energy_sum: f32 = 0;
    var max_generation: u32 = 0;

    for (0..total) |i| {
        const a = agents[i];
        // Rendering buffers are never read by the native trainer; skip the
        // writes there (comptime-known, so no work in headless runs).
        if (builtin.target.cpu.arch.isWasm()) {
            const b = i * @as(usize, RENDER_STRIDE);
            render_buffer[b] = a.pos.x;
            render_buffer[b + 1] = a.pos.y;
            render_buffer[b + 2] = a.pos.z;

            const speed2 = a.vel.lengthSq();
            if (speed2 > 1e-8) {
                const inv = 1 / @sqrt(speed2);
                render_buffer[b + 3] = a.vel.x * inv;
                render_buffer[b + 4] = a.vel.y * inv;
                render_buffer[b + 5] = a.vel.z * inv;
            } else {
                render_buffer[b + 3] = 0;
                render_buffer[b + 4] = 0;
                render_buffer[b + 5] = 1;
            }

            render_buffer[b + 6] = if (i < PREY_COUNT) clamp01(a.energy / MAX_ENERGY) else 1;
            render_buffer[b + 7] = if (i < PREY_COUNT) 0 else 1;
            ids_buffer[i] = a.id;
        }

        if (i < PREY_COUNT) {
            energy_sum += a.energy;
            max_generation = @max(max_generation, a.generation);
        }
    }

    stats_buffer[0] = sim_time;
    stats_buffer[1] = @floatFromInt(max_generation);
    stats_buffer[2] = @floatFromInt(deaths_total);
    stats_buffer[3] = @floatFromInt(births_total);
    stats_buffer[4] = best_fitness;
    stats_buffer[5] = if (PREY_COUNT > 0) energy_sum / @as(f32, @floatFromInt(PREY_COUNT)) else 0;
    stats_buffer[6] = @floatFromInt(PREY_COUNT);
    stats_buffer[7] = @floatFromInt(eats_total);
}

// ---------------------------------------------------------------------------
// One fixed simulation tick.
// ---------------------------------------------------------------------------

/// Prey phase. Writes only `agents[start..end]`; deaths are queued so the
/// serial phase can handle RNG, events and parent selection after the barrier.
fn preyLoop(h: f32, in_grace: bool, start: usize, end: usize, deaths: *DeathList) void {
    for (start..end) |i| {
        var a = &agents[i];
        var input: [INPUTS]f32 = undefined;
        buildInput(i, &input);

        var out: [OUTPUTS]f32 = undefined;
        infer(&genomes[i].weights, &input, &out);
        const thrust = Vec3{
            .x = out[0] * PREY_MAX_ACCEL,
            .y = out[1] * PREY_MAX_ACCEL,
            .z = out[2] * PREY_MAX_ACCEL,
        };

        // Cost is charged on commanded thrust: holding speed against drag
        // requires thrust, and braking costs just as much as speeding up.
        a.energy -= ACCEL_COST * thrust.lengthSq() * h;
        a.energy += REGEN * h;
        integrate(a, thrust, PREY_MAX_SPEED, h);
        floorCollide(a, true);
        a.energy -= radialDrain(a.pos) * h;

        a.age += h;
        a.fitness += h * (0.5 + 0.5 * clamp01(a.energy / MAX_ENERGY));

        if (in_grace) {
            a.energy = @max(a.energy, INITIAL_ENERGY * 0.5);
        } else if (a.energy <= 0) {
            deaths.add(i, 2);
        }
    }
}

fn tick(h: f32) void {
    if (!(h > 0)) {
        refreshOutputs();
        return;
    }

    active_events = 0;
    sim_time += h;
    const in_grace = sim_time < GRACE_TIME;
    rebuildGrid();

    // Prey: NN decides thrust, energy pays for it, then integrate.
    parallelPrey(h, in_grace);

    // Predators: predictive nearest-prey chase. Faster and stronger than prey,
    // but still less agile (lower accel and a slew-rate limit).
    for (PREY_COUNT..PREY_COUNT + PREDATOR_COUNT) |i| {
        var a = &agents[i];

        const nearest = nearestPrey(a.pos);
        const target = nearest.pos;
        const target_vel = nearest.vel;
        const best_dist2 = nearest.d2;

        // Lead the target slightly so fish cannot safely trail behind.
        const dist = @sqrt(best_dist2);
        const lead = @min(dist / PRED_MAX_SPEED, 1) * 0.6;
        const aim = target.add(target_vel.scale(lead));
        const delta = aim.sub(a.pos);
        const aim_dist = @sqrt(delta.lengthSq());
        const desired = if (aim_dist > 0.001) delta.scale(PRED_MAX_SPEED / aim_dist) else Vec3{};
        var steer = desired.sub(a.vel).scale(3);

        const steer2 = steer.lengthSq();
        const accel_limit2 = PRED_MAX_ACCEL * PRED_MAX_ACCEL;
        if (steer2 > accel_limit2) steer = steer.scale(PRED_MAX_ACCEL / @sqrt(steer2));

        const max_change = PRED_MAX_ACCEL * 2 * h;
        const change = steer.sub(a.thrust);
        const change2 = change.lengthSq();
        if (change2 > max_change * max_change) {
            steer = a.thrust.add(change.scale(max_change / @sqrt(change2)));
        }

        integrate(a, steer, PRED_MAX_SPEED, h);
        floorCollide(a, false);
        a.cooldown -= h;
    }

    // Predation: proximity + cooldown, no physical collision. The catch
    // radius is wider behind the predator, so trailing in its wake is risky.
    if (!in_grace) {
        for (PREY_COUNT..PREY_COUNT + PREDATOR_COUNT) |pi| {
            const pred = agents[pi];
            if (pred.cooldown > 0) continue;

            var fx: f32 = 0;
            var fy: f32 = 0;
            var fz: f32 = 1;
            const pred_speed2 = pred.vel.lengthSq();
            if (pred_speed2 > 1e-4) {
                const inv = 1 / @sqrt(pred_speed2);
                fx = pred.vel.x * inv;
                fy = pred.vel.y * inv;
                fz = pred.vel.z * inv;
            }

            // Radius <= 6.5 fits inside the predator's 3x3x3 cell block.
            const r = cellRange(pred.pos, 1);
            eat: for (r.z0..r.z1 + 1) |zz| {
                for (r.y0..r.y1 + 1) |yy| {
                    for (r.x0..r.x1 + 1) |xx| {
                        const cell = (zz * GRID_Y + yy) * GRID_X + xx;
                        if (grid_counts[cell] == 0) continue;
                        var j = grid_heads[cell];
                        while (j != -1) {
                            const i: usize = @intCast(j);
                            const rel = agents[i].pos.sub(pred.pos);
                            const d2 = rel.lengthSq();
                            var radius = EAT_RADIUS;
                            if (d2 > 1e-4) {
                                const behind = -(rel.x * fx + rel.y * fy + rel.z * fz) / @sqrt(d2);
                                if (behind > 0) radius = EAT_RADIUS * (1 + 0.8 * behind);
                            }
                            if (d2 < radius * radius) {
                                const parent = selectParent(i);
                                respawn(i, 3, parent);
                                agents[pi].cooldown = EAT_COOLDOWN;
                                eats_total += 1;
                                break :eat;
                            }
                            j = grid_next[i];
                        }
                    }
                }
            }
        }
    }

    trackBest();
    refreshOutputs();
}

fn initPrey(i: usize) void {
    var weights: [WEIGHT_COUNT]f32 = undefined;
    for (&weights) |*w| w.* = randomSym();
    genomes[i].weights = weights;
    genomes[i].generation = 0;

    var a = &agents[i];
    a.* = .{};
    a.id = next_id;
    next_id +%= 1;
    a.pos = randomBallPoint(FREE_RADIUS * 0.5);
    a.pos.y = @max(a.pos.y, FLOOR_Y);
    a.vel = randomVec(2);
    a.energy = INITIAL_ENERGY;
}

fn initPredator(i: usize) void {
    var a = &agents[i];
    a.* = .{};
    a.id = next_id;
    next_id +%= 1;
    a.pos = randomBallPoint(FREE_RADIUS * 0.25);
    a.vel = randomVec(3);
}

// ---------------------------------------------------------------------------
// Exported ABI.
// ---------------------------------------------------------------------------

/// freestanding wasm needs an entry symbol; the native trainer does not.
fn emptyStart() callconv(.c) void {}
comptime {
    if (builtin.target.cpu.arch.isWasm()) {
        @export(&emptyStart, .{ .name = "_start" });
    }
}

export fn version() u32 {
    return VERSION;
}

export fn prey_count() u32 {
    return @intCast(PREY_COUNT);
}

export fn predator_count() u32 {
    return @intCast(PREDATOR_COUNT);
}

export fn reset(seed: u32) void {
    rng_state = @as(u64, seed) | 1;

    sim_time = 0;
    accumulator = 0;
    next_id = 1;
    deaths_total = 0;
    births_total = 0;
    eats_total = 0;
    best_fitness = -1;
    active_events = 0;

    for (0..MAX_AGENTS) |i| {
        agents[i] = .{};
        genomes[i] = .{};
        grid_next[i] = -1;
    }
    for (0..ELITE_COUNT) |e| {
        elite_fitness[e] = -1;
        elite_generation[e] = 0;
        for (&elite_weights[e]) |*w| w.* = 0;
    }

    for (0..PREY_COUNT) |i| initPrey(i);
    for (0..PREDATOR_COUNT) |i| initPredator(PREY_COUNT + i);

    trackBest();
    refreshOutputs();
}

// Public API for the native trainer (same simulation, no wasm involved).
pub fn resetSim(seed: u32) void {
    reset(seed);
}

pub fn stepSim(n: u32, dt: f32) void {
    stepMany(n, dt);
}

pub fn eliteWeights() *const [ELITE_COUNT][WEIGHT_COUNT]f32 {
    return &elite_weights;
}

pub fn eliteFitness() *const [ELITE_COUNT]f32 {
    return &elite_fitness;
}

pub fn stats() *const [8]f32 {
    return &stats_buffer;
}

// Elite persistence for the wasm/JS bridge.
export fn elite_ptr() usize {
    return @intFromPtr(&elite_weights);
}

export fn elite_count() u32 {
    return ELITE_COUNT;
}

export fn genome_len() u32 {
    return WEIGHT_COUNT;
}

export fn genome_input_ptr() usize {
    return @intFromPtr(&genome_input);
}

fn loadInputElites() void {
    for (0..ELITE_COUNT) |e| {
        const base = e * WEIGHT_COUNT;
        for (0..WEIGHT_COUNT) |j| elite_weights[e][j] = genome_input[base + j];
        elite_generation[e] = 0;
        elite_fitness[e] = 0;
    }
    best_fitness = 0;
}

export fn reset_with_elites(seed: u32, fraction: f32) void {
    // `reset` clears the elite pool, so reload the imported genomes afterwards.
    reset(seed);
    loadInputElites();
    seedFromElites(fraction);
    refreshOutputs();
}

export fn step(dt: f32) void {
    if (!(dt > 0)) return;
    accumulator += @min(dt, 0.1);
    var steps: u32 = 0;
    while (accumulator >= DT and steps < 4) : (steps += 1) {
        tick(DT);
        accumulator -= DT;
    }
}

export fn stepMany(n: u32, dt: f32) void {
    const h = if (dt > 0) @min(dt, 0.05) else DT;
    var i: u32 = 0;
    while (i < n) : (i += 1) tick(h);
    accumulator = 0;
}

export fn render_ptr() usize {
    return @intFromPtr(&render_buffer);
}

export fn render_count() u32 {
    return @intCast(PREY_COUNT + PREDATOR_COUNT);
}

export fn render_stride() u32 {
    return RENDER_STRIDE;
}

export fn ids_ptr() usize {
    return @intFromPtr(&ids_buffer);
}

export fn stats_ptr() usize {
    return @intFromPtr(&stats_buffer);
}

export fn stats_stride() u32 {
    return STATS_STRIDE;
}

export fn event_ptr() usize {
    return @intFromPtr(&event_buffer);
}

export fn event_stride() u32 {
    return EVENT_STRIDE;
}

export fn event_count() u32 {
    return active_events;
}
