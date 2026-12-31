import bpy
import os
import sys
import math
import argparse
import time
from mathutils import Vector

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TEX_DIR = os.path.join(ROOT, "textures")
SRC_DIR = os.path.join(ROOT, "source")
OUT_DIR = os.path.join(ROOT, "renders", "phase10_2_master")
for d in (SRC_DIR, OUT_DIR):
    os.makedirs(d, exist_ok=True)


def parse_args():
    argv = sys.argv
    if "--" in argv:
        argv = argv[argv.index("--") + 1:]
    else:
        argv = []
    p = argparse.ArgumentParser()
    p.add_argument("--res", default="1920x1080")
    p.add_argument("--samples", type=int, default=24)
    p.add_argument("--start", type=int, default=0)
    p.add_argument("--end", type=int, default=719)
    p.add_argument("--frames", default="", help="Comma-separated explicit frame indices for benchmarking")
    p.add_argument("--out-dir", default="", help="Optional output directory for lossless PNG frames")
    p.add_argument("--skip-existing", action="store_true")
    return p.parse_args(argv)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def setup_cycles(res_x, res_y, samples):
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "GPU"
    sc.cycles.samples = samples
    sc.cycles.use_adaptive_sampling = True
    sc.cycles.adaptive_threshold = 0.025
    sc.cycles.use_denoising = True
    sc.render.resolution_x = res_x
    sc.render.resolution_y = res_y
    sc.render.image_settings.file_format = "PNG"
    sc.view_settings.view_transform = "AgX"
    sc.view_settings.look = "AgX - Medium High Contrast"

    world = bpy.data.worlds.new("DarkStudio")
    sc.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs[0].default_value = (0.006, 0.007, 0.011, 1.0)
        bg.inputs[1].default_value = 0.65


def make_mat(name, color, roughness=0.35, metallic=0.0, emission=None, em_strength=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if emission is not None and em_strength > 0:
        bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
        bsdf.inputs["Emission Strength"].default_value = em_strength
    return m


def make_portrait_mat(name, path):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    tex = nt.nodes.new("ShaderNodeTexImage")
    img = bpy.data.images.load(path)
    img.pack()
    tex.image = img
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    bsdf.inputs["Roughness"].default_value = 0.60
    bsdf.inputs["Metallic"].default_value = 0.04
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Emission Color"])
    bsdf.inputs["Emission Strength"].default_value = 0.44
    return m


def add_box(name, scale, loc, mat, bevel=0.02, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc, rotation=rot)
    o = bpy.context.active_object
    o.name = name
    o.scale = scale
    bpy.ops.object.transform_apply(scale=True)
    o.data.materials.append(mat)
    if bevel > 0:
        b = o.modifiers.new("Bevel", "BEVEL")
        b.width = bevel
        b.segments = 2
    return o


def add_area(loc, target, energy, size, color=(1, 1, 1)):
    bpy.ops.object.light_add(type="AREA", location=loc)
    l = bpy.context.active_object
    l.data.energy = energy
    l.data.size = size
    l.data.color = color
    l.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    return l


def set_cam(loc, target, lens=40):
    cam = bpy.context.scene.camera
    if not cam:
        bpy.ops.object.camera_add(location=loc)
        cam = bpy.context.active_object
        bpy.context.scene.camera = cam
    cam.location = loc
    cam.data.lens = lens
    cam.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    return cam


def smoothstep(t):
    t = max(0.0, min(1.0, t))
    return t * t * (3.0 - 2.0 * t)


def should_render(f, target_set, args):
    if f not in target_set:
        return False
    out_path = os.path.join(OUT_DIR, f"frame_{f:04d}.png")
    if args.skip_existing and os.path.exists(out_path):
        return False
    return True


def do_render(f):
    out_path = os.path.join(OUT_DIR, f"frame_{f:04d}.png")
    t0 = time.time()
    bpy.context.scene.render.filepath = out_path
    bpy.ops.render.render(write_still=True)
    print(f"[FRAME {f:04d}] {time.time() - t0:.2f}s -> {out_path}", flush=True)


# 01: THE HUMAN (000..119) — Safe headroom so top of hair NEVER clips!
def seq_01_human(target_set, args, res_x, res_y):
    frames = [f for f in range(0, 120) if should_render(f, target_set, args)]
    if not frames:
        return
    clear_scene()
    setup_cycles(res_x, res_y, args.samples)
    basalt = make_mat("MAT_Basalt", (0.032, 0.036, 0.045), roughness=0.22, metallic=0.28)
    obsidian = make_mat("MAT_Obsidian", (0.075, 0.085, 0.105), roughness=0.30, metallic=0.80)
    titanium = make_mat("MAT_Titanium", (0.74, 0.78, 0.86), roughness=0.18, metallic=0.92)
    vermilion = make_mat("MAT_Vermilion", (0.95, 0.05, 0.015), roughness=0.22, emission=(0.98, 0.04, 0.01), em_strength=1.9)
    port_mat = make_portrait_mat("MAT_Portrait", os.path.join(TEX_DIR, "ashiq_portrait.png"))

    add_box("Floor", (24, 20, 0.2), (0, 0, -0.1), basalt, 0.01)
    fins = []
    for i in range(-5, 6):
        if abs(i) < 1.5:
            continue
        x = i * 1.42
        y = 1.65 + abs(i) * 0.42
        h = 6.2 - abs(i) * 0.36
        fin = add_box(f"Fin_{i}", (0.34, 1.5, h), (x, y, h * 0.5), obsidian, 0.025)
        fins.append((fin, x, 1 if i > 0 else -1))
        if abs(i) == 2:
            tr = add_box(f"Trim_{i}", (0.05, 1.52, h - 0.1), (-0.17 if i > 0 else 0.17, -0.01, 0), titanium, 0.0)
            tr.parent = fin

    slit = add_box("FloorSlit", (0.075, 7.6, 0.025), (0, -1.8, 0.012), vermilion, 0.0)
    add_box("BackWall", (4.1, 0.28, 5.4), (0, 1.65, 2.65), obsidian, 0.03)
    bpy.ops.mesh.primitive_plane_add(size=1.0, location=(0, 1.48, 2.48), rotation=(math.pi / 2, 0, 0))
    plane = bpy.context.active_object
    plane.scale = (3.40, 3.28, 1.0)
    bpy.ops.object.transform_apply(scale=True)
    plane.data.materials.append(port_mat)

    key = add_area((-3.8, -3.4, 4.5), (0, 1.48, 2.48), 250, 3.4, (0.95, 0.97, 1.0))
    add_area((4.4, -1.6, 2.8), (0, 1.48, 2.3), 170, 2.8, (1.0, 0.16, 0.06))
    add_area((0.0, 3.4, 5.4), (0, 1.48, 2.6), 140, 3.8, (0.60, 0.78, 1.0))
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(SRC_DIR, "p10_2_01_human.blend"))

    for f in frames:
        e = smoothstep(f / 119.0)
        # Architectural fins part outward cleanly to reveal portrait
        for fin, base_x, side in fins:
            fin.location.x = base_x + side * (1.0 - e) * -0.45 + side * e * 0.35
        slit.scale.y = 0.25 + e * 0.85
        key.location = (-4.4 + e * 7.2, -3.6, 4.5)
        key.rotation_euler = (Vector((0, 1.48, 2.48)) - key.location).to_track_quat("-Z", "Y").to_euler()
        # Safe distance & vertical target protect top of hair across ALL 120 frames
        set_cam((2.1 * (1 - e) - 1.1 * e, -8.2 + e * 2.1, 2.15 + e * 0.32), (0, 1.48, 2.55), lens=34 + e * 8)
        do_render(f)


# 02: THE INTELLIGENCE (120..251) — Axial layer assembly + branching pulses
def seq_02_intelligence(target_set, args, res_x, res_y):
    frames = [f for f in range(120, 252) if should_render(f, target_set, args)]
    if not frames:
        return
    clear_scene()
    setup_cycles(res_x, res_y, args.samples)
    basalt = make_mat("MAT_Basalt", (0.025, 0.030, 0.040), roughness=0.20, metallic=0.30)
    wafer = make_mat("MAT_Wafer", (0.095, 0.115, 0.16), roughness=0.20, metallic=0.88)
    chrome = make_mat("MAT_Chrome", (0.80, 0.84, 0.92), roughness=0.14, metallic=0.95)
    verm = make_mat("MAT_VermilionPulse", (0.95, 0.05, 0.015), roughness=0.18, emission=(0.98, 0.04, 0.01), em_strength=2.2)
    cyan = make_mat("MAT_CyanPulse", (0.14, 0.56, 0.98), roughness=0.18, emission=(0.14, 0.56, 0.98), em_strength=1.8)
    add_box("Floor", (24, 24, 0.2), (0, 0, -2.5), basalt, 0.01)

    wafers, pulses = [], []
    for layer in range(7):
        z = -1.7 + layer * 0.62
        w = 4.4 - abs(layer - 3) * 0.34
        wf = add_box(f"Wafer_{layer}", (w, w, 0.06), (0, 0, z), wafer, 0.018)
        wafers.append((wf, z, layer))
        for r in range(-2, 3):
            rb = add_box(f"Rib_{layer}_{r}", (w - 0.18, 0.055, 0.095), (0, r * 0.74, 0.03), chrome, 0.008)
            rb.parent = wf
        if layer < 6:
            for ci, (cx, cy) in enumerate([(-1.25, -1.25), (1.25, -1.25), (-1.25, 1.25), (1.25, 1.25), (0, 0), (-1.25, 0), (1.25, 0)]):
                is_verm = ci == 4 or (layer + ci) % 3 == 0
                bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=0.042, depth=0.62, location=(cx, cy, z + 0.31))
                bpy.context.active_object.data.materials.append(verm if is_verm else cyan)
                bpy.ops.mesh.primitive_torus_add(major_radius=0.095, minor_radius=0.022, location=(cx, cy, z + 0.15))
                ring = bpy.context.active_object
                ring.data.materials.append(verm if is_verm else cyan)
                pulses.append((ring, z + 0.08, z + 0.54, (layer * 0.18 + ci * 0.13) % 1.0))

    add_area((-4.8, -5.0, 4.8), (0, 0, 0.2), 260, 4.2, (0.94, 0.97, 1.0))
    add_area((5.2, -2.6, 2.2), (0, 0, 0.2), 220, 3.6, (1.0, 0.20, 0.08))
    add_area((0.0, 5.2, 4.4), (0, 0, 0.2), 180, 4.4, (0.52, 0.78, 1.0))
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(SRC_DIR, "p10_2_02_intelligence.blend"))

    for f in frames:
        u = (f - 120) / 131.0
        e = smoothstep(u)
        # True internal layer expansion + staggered angular phase shift
        spread = smoothstep(min(1.0, u / 0.45)) * (1.0 - smoothstep(max(0.0, (u - 0.72) / 0.28)) * 0.35)
        for wf, base_z, li in wafers:
            wf.location.z = base_z * (0.55 + 0.65 * spread)
            wf.rotation_euler.z = math.sin(u * math.pi) * (li - 3) * 0.14
        for ring, z0, z1, off in pulses:
            pu = (u * 2.5 + off) % 1.0
            ring.location.z = (z0 + (z1 - z0) * pu) * (0.55 + 0.65 * spread)
        ang = -0.85 + e * 1.65
        dist = 7.4 - math.sin(e * math.pi) * 2.2
        set_cam((math.sin(ang) * dist, -math.cos(ang) * dist, 0.95 + e * 2.5), (0, 0, 0.18), lens=35 + math.sin(e * math.pi) * 14)
        do_render(f)


# 03: THE BUILDER (252..383) — Interlocking mechanical compute blades
def seq_03_builder(target_set, args, res_x, res_y):
    frames = [f for f in range(252, 384) if should_render(f, target_set, args)]
    if not frames:
        return
    clear_scene()
    setup_cycles(res_x, res_y, args.samples)
    alu = make_mat("MAT_Alu", (0.72, 0.76, 0.82), roughness=0.22, metallic=0.92)
    graphite = make_mat("MAT_Graphite", (0.10, 0.12, 0.16), roughness=0.30, metallic=0.84)
    copper = make_mat("MAT_Copper", (0.86, 0.44, 0.22), roughness=0.22, metallic=0.92)
    verm = make_mat("MAT_Vermilion", (0.95, 0.05, 0.015), roughness=0.20, emission=(0.98, 0.04, 0.01), em_strength=2.1)

    add_box("Spine", (6.2, 1.8, 0.65), (0, 0, -0.2), graphite, 0.03)
    modules = []
    for i in range(-2, 3):
        x = i * 1.12
        h = 2.1 + (2 - abs(i)) * 0.30
        m = add_box(f"Blade_{i}", (0.78, 1.38, h), (x, 0, 0.65), alu if i % 2 == 0 else graphite, 0.025)
        for fi in range(5):
            fin = add_box(f"Fin_{i}_{fi}", (0.84, 1.48, 0.055), (0, 0, -0.65 + fi * 0.32), copper if fi == 2 else alu, 0.008)
            fin.parent = m
        modules.append((m, x, i))
    bus = add_box("Bus_Top", (6.2, 0.12, 0.12), (0, -0.85, 1.18), verm, 0.01)

    add_area((-4.8, -5.0, 4.6), (0, 0, 0.4), 280, 4.2, (0.95, 0.97, 1.0))
    add_area((4.8, -3.2, 2.8), (0, 0, 0.4), 210, 3.4, (1.0, 0.35, 0.20))
    add_area((0.0, 4.8, 4.4), (0, 0, 0.4), 190, 4.0, (0.62, 0.80, 1.0))
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(SRC_DIR, "p10_2_03_builder.blend"))

    for f in frames:
        u = (f - 252) / 131.0
        lock = smoothstep(min(1.0, u / 0.65))
        for m, bx, i in modules:
            m.location.z = 0.65 + (1.0 - lock) * (0.95 + abs(i) * 0.28)
            m.location.x = bx * (1.0 + (1.0 - lock) * 0.18)
        bus.location.y = -0.85 - (1.0 - lock) * 0.9
        ang = -0.75 + smoothstep(u) * 1.45
        set_cam((math.sin(ang) * 6.8, -math.cos(ang) * 6.8, 2.6 - u * 0.8), (0, 0, 0.45), lens=38)
        do_render(f)


# 04: THE RESEARCHER (384..503) — Dynamic converging analytical landscape
def seq_04_researcher(target_set, args, res_x, res_y):
    frames = [f for f in range(384, 504) if should_render(f, target_set, args)]
    if not frames:
        return
    clear_scene()
    setup_cycles(res_x, res_y, args.samples)
    slate = make_mat("MAT_Slate", (0.09, 0.11, 0.15), roughness=0.34, metallic=0.72)
    titanium = make_mat("MAT_Titanium", (0.76, 0.80, 0.88), roughness=0.20, metallic=0.90)
    verm = make_mat("MAT_Vermilion", (0.95, 0.05, 0.015), roughness=0.20, emission=(0.98, 0.04, 0.01), em_strength=2.2)

    bars = []
    for ix in range(-6, 7):
        for iy in range(-6, 7):
            d = math.sqrt(ix * ix + iy * iy)
            mat = verm if d < 1.15 else (titanium if abs(d - 3.2) < 0.45 else slate)
            b = add_box(f"Bar_{ix}_{iy}", (0.34, 0.34, 1.0), (ix * 0.44, iy * 0.44, 0.5), mat, 0.015)
            bars.append((b, d))

    add_area((-4.8, -5.2, 5.2), (0, 0, 0.6), 280, 4.4, (0.94, 0.97, 1.0))
    add_area((4.8, -2.5, 3.6), (0, 0, 0.6), 200, 3.6, (1.0, 0.22, 0.08))
    add_area((0.0, 5.0, 4.8), (0, 0, 0.5), 180, 4.4, (0.60, 0.82, 1.0))
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(SRC_DIR, "p10_2_04_researcher.blend"))

    for f in frames:
        u = (f - 384) / 119.0
        for b, d in bars:
            h = 0.22 + 1.55 * math.exp(-d * d * 0.085) * (0.62 + 0.38 * math.cos(d * 1.4 - u * math.pi * 2.5))
            b.scale.z = max(0.15, h)
            b.location.z = b.scale.z * 0.5
        ang = 0.65 - smoothstep(u) * 1.3
        set_cam((math.sin(ang) * 7.2, -math.cos(ang) * 7.2, 3.9 - u * 0.9), (0, 0, 0.55), lens=38)
        do_render(f)


# 05: THE FOUNDER (504..611) — Ascending architectural tiers (idea -> system)
def seq_05_founder(target_set, args, res_x, res_y):
    frames = [f for f in range(504, 612) if should_render(f, target_set, args)]
    if not frames:
        return
    clear_scene()
    setup_cycles(res_x, res_y, args.samples)
    graphite = make_mat("MAT_Graphite", (0.09, 0.10, 0.14), roughness=0.30, metallic=0.82)
    titanium = make_mat("MAT_Titanium", (0.76, 0.80, 0.86), roughness=0.20, metallic=0.92)
    verm = make_mat("MAT_Vermilion", (0.95, 0.05, 0.015), roughness=0.20, emission=(0.98, 0.04, 0.01), em_strength=2.2)

    tiers = []
    for i in range(6):
        s = 4.6 - i * 0.58
        t = add_box(f"Tier_{i}", (s, s * 0.72, 0.28), (0, 0, 0.14 + i * 0.56), titanium if i % 2 == 1 else graphite, 0.025)
        tiers.append((t, 0.14 + i * 0.56, i))
    core = add_box("Core_I", (0.24, 0.24, 4.4), (0, 0, 2.2), verm, 0.01)

    add_area((-4.6, -5.0, 5.2), (0, 0, 1.5), 260, 4.2, (0.94, 0.97, 1.0))
    add_area((4.8, -2.5, 3.2), (0, 0, 1.6), 210, 3.6, (1.0, 0.22, 0.08))
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(SRC_DIR, "p10_2_05_founder.blend"))

    for f in frames:
        u = (f - 504) / 107.0
        for t, tz, i in tiers:
            tu = smoothstep(max(0.0, min(1.0, (u - i * 0.08) / 0.45)))
            t.location.z = tz * tu
            t.rotation_euler.z = (1.0 - tu) * 0.45 * (1 if i % 2 == 0 else -1)
        core.scale.z = 0.15 + smoothstep(u) * 0.95
        ang = -0.6 + smoothstep(u) * 1.15
        set_cam((math.sin(ang) * 7.6, -math.cos(ang) * 7.6, 2.1 + u * 1.4), (0, 0, 1.45), lens=38)
        do_render(f)


# 06: THE VISION (612..719) — Monumental colonnade parting to vermilion horizon
def seq_06_vision(target_set, args, res_x, res_y):
    frames = [f for f in range(612, 720) if should_render(f, target_set, args)]
    if not frames:
        return
    clear_scene()
    setup_cycles(res_x, res_y, args.samples)
    basalt = make_mat("MAT_BasaltFloor", (0.032, 0.036, 0.045), roughness=0.14, metallic=0.35)
    obsidian = make_mat("MAT_Obsidian", (0.06, 0.065, 0.08), roughness=0.34, metallic=0.58)
    verm = make_mat("MAT_Horizon", (0.95, 0.05, 0.015), roughness=0.16, emission=(0.98, 0.04, 0.01), em_strength=2.6)

    add_box("Floor", (26, 26, 0.2), (0, 0, -0.1), basalt, 0.01)
    pillars = []
    for side in (-1, 1):
        for i in range(4):
            bx = side * (2.6 + i * 1.5)
            p = add_box(f"Pillar_{side}_{i}", (1.15, 1.4, 7.8), (bx, 1.4 + i * 2.2, 3.9), obsidian, 0.03)
            pillars.append((p, bx, side))
    add_box("Portal_L", (5.2, 1.2, 8.8), (-3.1, 8.2, 4.4), obsidian, 0.03)
    add_box("Portal_R", (5.2, 1.2, 8.8), (3.1, 8.2, 4.4), obsidian, 0.03)
    slit = add_box("Horizon_Slit", (0.95, 0.2, 8.6), (0, 8.9, 4.3), verm, 0.0)
    add_box("Horizon_Bar", (18.0, 0.25, 0.16), (0, 9.2, 0.12), verm, 0.0)

    add_area((0, -3.5, 4.5), (0, 6.0, 2.0), 130, 4.2, (0.68, 0.80, 1.0))
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(SRC_DIR, "p10_2_06_vision.blend"))

    for f in frames:
        u = (f - 612) / 107.0
        e = smoothstep(u)
        for p, bx, side in pillars:
            p.location.x = bx + side * e * 0.65
        slit.scale.x = 0.6 + e * 0.9
        set_cam((0.0, -8.2 + e * 5.2, 1.55 + e * 0.35), (0, 8.2, 2.8), lens=28 + e * 6)
        do_render(f)


if __name__ == "__main__":
    args = parse_args()
    if args.out_dir.strip():
        OUT_DIR = args.out_dir.strip()
        os.makedirs(OUT_DIR, exist_ok=True)
    res_x, res_y = map(int, args.res.lower().split("x"))
    if args.frames.strip():
        target_set = {int(x.strip()) for x in args.frames.split(",") if x.strip()}
    else:
        target_set = set(range(args.start, args.end + 1))

    print(f"PHASE 10.2 MASTER RENDER | res={res_x}x{res_y} samples={args.samples} count={len(target_set)}", flush=True)
    t_all = time.time()
    seq_01_human(target_set, args, res_x, res_y)
    seq_02_intelligence(target_set, args, res_x, res_y)
    seq_03_builder(target_set, args, res_x, res_y)
    seq_04_researcher(target_set, args, res_x, res_y)
    seq_05_founder(target_set, args, res_x, res_y)
    seq_06_vision(target_set, args, res_x, res_y)
    print(f"DONE in {time.time() - t_all:.2f}s", flush=True)
