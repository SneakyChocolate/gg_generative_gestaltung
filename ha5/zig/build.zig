const std = @import("std");

pub fn build(b: *std.Build) void {
    // Always build a freestanding wasm32 module, regardless of host platform.
    const target = b.resolveTargetQuery(.{ .cpu_arch = .wasm32, .os_tag = .freestanding });
    const optimize = b.standardOptimizeOption(.{});

    const sim = b.addExecutable(.{
        .name = "sim",
        .root_module = b.createModule(.{
            .root_source_file = b.path("src/sim.zig"),
            .target = target,
            .optimize = optimize,
            .strip = true,
        }),
    });

    // Wasm exports must be listed explicitly for wasm-ld.
    sim.root_module.export_symbol_names = &.{
        "version",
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
    };

    // JavaScript needs access to linear memory for the shared agent buffer.
    sim.export_memory = true;

    // Output: zig/zig-out/bin/sim.wasm
    b.installArtifact(sim);
}
