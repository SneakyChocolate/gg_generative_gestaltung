//! Minimal WebAssembly simulation core.
//!
//! All exported functions use plain integers/floats/pointers so they can be
//! called directly through `WebAssembly.Instance.exports` from JavaScript.
//! The agent data lives in a Float32Array *inside* wasm linear memory, so the
//! JS side can read/write it without per-frame copying.

const std = @import("std");

/// Floats per agent: x, y, z, vx, vy, vz.
pub const stride = 6;

/// Half-size of the tank; agents bounce off these planes.
const half_extent = [3]f32{ 30, 15, 20 };
const max_speed: f32 = 12;
const steering: f32 = 18;

fn agentSlice(offset: usize, count: u32) []f32 {
    if (offset == 0) return &[_]f32{};
    const ptr: [*]align(4) f32 = @ptrFromInt(offset);
    return ptr[0 .. @as(usize, count) * stride];
}

/// freestanding wasm executables need an entry symbol; JS calls the exports
/// below instead, so this one stays empty.
export fn _start() void {}

export fn version() u32 {
    return 1;
}

export fn agent_stride() u32 {
    return stride;
}

/// Byte offset of a fresh, zeroed agent buffer in wasm memory (0 = failure).
/// Always release it with `free_agents`.
export fn alloc_agents(count: u32) usize {
    if (count == 0) return 0;
    const buf = std.heap.wasm_allocator.alloc(f32, @as(usize, count) * stride) catch return 0;
    @memset(buf, 0);
    return @intFromPtr(buf.ptr);
}

export fn free_agents(offset: usize, count: u32) void {
    if (offset == 0) return;
    std.heap.wasm_allocator.free(agentSlice(offset, count));
}

/// One simulation tick: steer every agent towards `target`, integrate and
/// keep it inside the tank. This is the hook where boids/predator rules can
/// be added later without changing the JavaScript API.
export fn step(offset: usize, count: u32, dt: f32, target_x: f32, target_y: f32, target_z: f32) void {
    const agents = agentSlice(offset, count);
    const h = @min(dt, 0.05); // ignore long pauses (e.g. tab switch)
    const target = [3]f32{ target_x, target_y, target_z };

    for (0..count) |i| {
        const a = agents[i * stride ..][0..stride];

        const dx = target[0] - a[0];
        const dy = target[1] - a[1];
        const dz = target[2] - a[2];
        const dist = @sqrt(dx * dx + dy * dy + dz * dz);
        if (dist > 0.001) {
            const k = steering * h / dist;
            a[3] += dx * k;
            a[4] += dy * k;
            a[5] += dz * k;
        }

        const speed = @sqrt(a[3] * a[3] + a[4] * a[4] + a[5] * a[5]);
        if (speed > max_speed) {
            const k = max_speed / speed;
            a[3] *= k;
            a[4] *= k;
            a[5] *= k;
        }

        for (0..3) |axis| {
            a[axis] += a[3 + axis] * h;
            if (a[axis] > half_extent[axis]) {
                a[axis] = half_extent[axis];
                a[3 + axis] *= -0.5;
            } else if (a[axis] < -half_extent[axis]) {
                a[axis] = -half_extent[axis];
                a[3 + axis] *= -0.5;
            }
        }
    }
}
