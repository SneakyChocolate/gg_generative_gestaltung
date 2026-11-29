const std = @import("std");

pub fn build(b: *std.Build) void {
    // Fast by default: the headless trainer should not need an extra flag.
    const optimize = b.option(
        std.builtin.Optimize,
        "optimize",
        "Prioritize performance, safety, or binary size",
    ) orelse .fast;

    // Always build the simulation as a freestanding wasm32 module.
    const wasm_target = b.resolveTargetQuery(.{ .cpu_arch = .wasm32, .os_tag = .freestanding });
    const sim = b.addExecutable(.{
        .name = "sim",
        .root_module = b.createModule(.{
            .root_source_file = b.path("src/sim.zig"),
            .target = wasm_target,
            .optimize = optimize,
            .strip = true,
        }),
    });

    // Wasm exports must be listed explicitly for wasm-ld.
    sim.root_module.export_symbol_names = &.{
        "version",
        "prey_count",
        "predator_count",
        "reset",
        "step",
        "stepMany",
        "render_ptr",
        "render_count",
        "render_stride",
        "ids_ptr",
        "stats_ptr",
        "stats_stride",
        "event_ptr",
        "event_stride",
        "event_count",
        "elite_ptr",
        "elite_count",
        "genome_len",
        "genome_input_ptr",
        "reset_with_elites",
    };

    // JavaScript needs access to linear memory for the shared buffers.
    sim.export_memory = true;

    // Default install: zig/zig-out/bin/sim.wasm
    b.installArtifact(sim);

    // Native headless trainer, compiled from the same sim.zig source.
    const trainer = b.addExecutable(.{
        .name = "trainer",
        .root_module = b.createModule(.{
            .root_source_file = b.path("src/trainer.zig"),
            .target = b.standardTargetOptions(.{}),
            .optimize = optimize,
        }),
    });

    // `zig build trainer` installs the native binary without running it.
    b.step("trainer", "Build the native headless trainer")
        .dependOn(&b.addInstallArtifact(trainer, .{}).step);

    // `zig build train` runs 2 simulated hours and writes trained-genome.js.
    // Override with e.g. `zig build train -Dseed=42 -Dticks=600000 -Dchunk=10000`.
    const seed = b.option(u32, "seed", "Trainer RNG seed") orelse 1234;
    const ticks = b.option(u32, "ticks", "Ticks to train (60 ticks = 1 sim second)") orelse 432_000;
    const chunk = b.option(u32, "chunk", "Ticks between progress lines") orelse 6_000;
    // Benchmarks can write elsewhere without touching the committed asset.
    const out = b.option([]const u8, "out", "Output path for the trained genome") orelse "trained-genome.js";
    // Parallel prey workers. Thread count does not change results (verified
    // by identical elites at -Dthreads=1 and -Dthreads=16).
    const threads = b.option(usize, "threads", "Parallel trainer workers (default: CPU count)") orelse
        (std.Thread.getCpuCount() catch 1);

    const run_trainer = b.addRunArtifact(trainer);
    run_trainer.setCwd(b.path("."));
    run_trainer.addArgs(&.{
        "--seed",    b.fmt("{d}", .{seed}),
        "--ticks",   b.fmt("{d}", .{ticks}),
        "--chunk",   b.fmt("{d}", .{chunk}),
        "--threads", b.fmt("{d}", .{threads}),
        "--out",     out,
    });
    b.step("train", "Run headless training and write trained-genome.js")
        .dependOn(&run_trainer.step);
}
