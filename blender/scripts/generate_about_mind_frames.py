import bpy
import os
import math
import random
from mathutils import Vector

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TEX_DIR = os.path.join(ROOT, "textures")
SRC_DIR = os.path.join(ROOT, "source")
OUT_DIR = os.path.join(ROOT, "previews", "about_mind")
for d in (SRC_DIR, OUT_DIR):
    os.makedirs(d, exist_ok=True)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def setup_cycles(samples=48, res_x=1280, res_y=720):
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "GPU"
    sc.cycles.samples = samples
    sc.cycles.use_denoising = True
    sc.render.resolution_x = res_x
    sc.render.resolution_y = res_y
    sc.view_settings.view_transform = "AgX"
    sc.view_settings.look = "AgX - Medium High Contrast"

    world = bpy.data.worlds.new("DarkStudio")
    sc.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs[0].default_value = (0.008, 0.009, 0.013, 1.0)
        bg.inputs[1].default_value = 0.7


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
    bsdf.inputs["Roughness"].default_value = 0.58
    bsdf.inputs["Metallic"].default_value = 0.04
    # Subtle self-illumination so portrait stays crisply legible in moody architecture
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Emission Color"])
    bsdf.inputs["Emission Strength"].default_value = 0.35
    return m


def add_area(loc, target, energy, size, color=(1, 1, 1)):
    bpy.ops.object.light_add(type="AREA", location=loc)
    l = bpy.context.active_object
    l.data.energy = energy
    l.data.size = size
    l.data.color = color
    l.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    return l


def set_cam(loc, target, lens=42):
    cam = bpy.context.scene.camera
    if not cam:
        bpy.ops.object.camera_add(location=loc)
        cam = bpy.context.active_object
        bpy.context.scene.camera = cam
    cam.location = loc
    cam.data.lens = lens
    cam.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    return cam


def render_shot(filename):
    bpy.context.scene.render.filepath = os.path.join(OUT_DIR, filename)
    bpy.ops.render.render(write_still=True)
    print("Rendered:", filename)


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


# ==============================================================================
# 1. IDENTITY — Monumental Architectural Portrait Installation
# ==============================================================================
def build_identity():
    clear_scene()
    setup_cycles(samples=48)
    basalt = make_mat("MAT_Basalt", (0.04, 0.045, 0.055), roughness=0.44, metallic=0.18)
    titanium = make_mat("MAT_Titanium", (0.68, 0.72, 0.78), roughness=0.22, metallic=0.90)
    dark_steel = make_mat("MAT_DarkSteel", (0.10, 0.115, 0.14), roughness=0.30, metallic=0.82)
    vermilion = make_mat("MAT_Vermilion", (1.0, 0.22, 0.10), roughness=0.20, emission=(1.0, 0.22, 0.10), em_strength=4.5)
    port_mat = make_portrait_mat("MAT_Portrait", os.path.join(TEX_DIR, "ashiq_portrait.png"))

    # Gallery floor + stepped monolith walls
    add_box("Floor", (20, 18, 0.2), (0, 0, -0.1), basalt, 0.01)
    for i in range(-4, 5):
        if i == 0:
            continue
        x = i * 1.65
        h = 5.4 - abs(i) * 0.42
        add_box(f"Fin_{i}", (0.36, 1.8, h), (x, 1.8 + abs(i) * 0.45, h * 0.5), dark_steel, 0.02)

    # Central vermilion floor light slot
    add_box("LightSlot", (0.08, 6.5, 0.03), (0, -0.8, 0.015), vermilion, 0.0)
    # Recessed architectural backplate framing the authentic portrait
    add_box("PortraitBack", (3.1, 0.22, 3.85), (0, 1.45, 2.25), dark_steel, 0.03)
    add_box("FrameTop", (3.24, 0.26, 0.08), (0, 1.38, 4.18), titanium, 0.01)
    add_box("FrameBot", (3.24, 0.26, 0.08), (0, 1.38, 0.34), titanium, 0.01)

    # Portrait UV plane facing camera (-Y)
    bpy.ops.mesh.primitive_plane_add(size=1.0, location=(0, 1.32, 2.26), rotation=(math.pi / 2, 0, 0))
    plane = bpy.context.active_object
    plane.scale = (2.82, 3.45, 1.0)
    bpy.ops.object.transform_apply(scale=True)
    plane.data.materials.append(port_mat)

    add_area((-3.8, -3.5, 4.2), (0, 1.2, 2.2), 260, 3.4, (0.95, 0.97, 1.0))
    add_area((4.2, -1.8, 3.0), (0, 1.2, 2.2), 180, 2.8, (1.0, 0.42, 0.26))
    add_area((0.0, 2.8, 5.2), (0, 1.4, 2.6), 140, 3.6, (0.65, 0.80, 1.0))

    set_cam((2.2, -7.2, 2.15), (0, 1.2, 2.15), lens=38)
    render_shot("01_identity_wide.png")
    set_cam((-1.15, -4.4, 2.55), (0, 1.32, 2.38), lens=50)
    render_shot("02_identity_closeup.png")
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(SRC_DIR, "about_01_identity.blend"))


# ==============================================================================
# 2. THINKING — Intricate Fragmented Sculpture Reconstructing into Precision Core
# ==============================================================================
def build_thinking():
    clear_scene()
    setup_cycles(samples=48)
    graphite = make_mat("MAT_Graphite", (0.14, 0.16, 0.20), roughness=0.28, metallic=0.84)
    titanium = make_mat("MAT_Titanium", (0.76, 0.80, 0.86), roughness=0.18, metallic=0.92)
    vermilion = make_mat("MAT_Vermilion", (1.0, 0.23, 0.10), roughness=0.20, emission=(1.0, 0.23, 0.10), em_strength=5.0)
    basalt = make_mat("MAT_Basalt", (0.03, 0.035, 0.045), roughness=0.50, metallic=0.16)

    add_box("Floor", (22, 22, 0.2), (0, 0, -2.5), basalt, 0.01)

    # Central precision geodesic core
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=1.05, location=(0, 0, 0.2))
    core = bpy.context.active_object
    core.data.materials.append(vermilion)
    wm = core.modifiers.new("Wire", "WIREFRAME")
    wm.thickness = 0.045

    random.seed(42)
    shards = []
    for i in range(64):
        phi = math.acos(1 - 2 * ((i + 0.5) / 64))
        theta = math.pi * (1 + math.sqrt(5)) * i
        r = 1.48
        ox, oy, oz = r * math.sin(phi) * math.cos(theta), r * math.sin(phi) * math.sin(theta), 0.2 + r * math.cos(phi)
        cx, cy, cz = ox * (1.8 + random.random() * 1.1), oy * (1.8 + random.random() * 1.1), 0.2 + (oz - 0.2) * (1.6 + random.random() * 1.0)
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=0.16 + random.random() * 0.16, location=(cx, cy, cz))
        s = bpy.context.active_object
        s.scale = (1.3, 0.72, 0.45)
        bpy.ops.object.transform_apply(scale=True)
        s.data.materials.append(titanium if i % 4 == 0 else graphite)
        s.rotation_euler = (random.random() * 3, random.random() * 3, random.random() * 3)
        shards.append((s, (ox, oy, oz)))

    add_area((-4.5, -5.0, 4.5), (0, 0, 0.2), 300, 4.0, (0.92, 0.96, 1.0))
    add_area((4.8, -2.5, 3.2), (0, 0, 0.2), 200, 3.2, (1.0, 0.45, 0.30))
    add_area((0.0, 5.0, 4.0), (0, 0, 0.2), 180, 4.0, (0.62, 0.80, 1.0))

    set_cam((4.6, -6.2, 2.2), (0, 0, 0.2), lens=35)
    render_shot("03_thinking_chaos.png")

    # Reconstruct shards tightly into ordered shell
    for s, (ox, oy, oz) in shards:
        s.location = (ox, oy, oz)
        s.rotation_euler = (Vector((ox, oy, oz - 0.2))).to_track_quat("Z", "Y").to_euler()
    set_cam((3.6, -4.9, 1.85), (0, 0, 0.2), lens=42)
    render_shot("04_thinking_ordered.png")
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(SRC_DIR, "about_02_thinking.blend"))


# ==============================================================================
# 3. INTELLIGENCE — Densely Layered Computational Tensor Architecture
# ==============================================================================
def build_intelligence():
    clear_scene()
    setup_cycles(samples=48)
    wafer = make_mat("MAT_Wafer", (0.12, 0.14, 0.19), roughness=0.20, metallic=0.88)
    chrome = make_mat("MAT_Chrome", (0.80, 0.84, 0.90), roughness=0.14, metallic=0.95)
    vermilion = make_mat("MAT_VermilionPulse", (1.0, 0.22, 0.10), roughness=0.18, emission=(1.0, 0.22, 0.10), em_strength=4.8)
    cyan = make_mat("MAT_CyanPulse", (0.28, 0.72, 1.0), roughness=0.18, emission=(0.28, 0.72, 1.0), em_strength=2.4)

    # 7 stacked computational wafer planes with precision grid ribs
    for layer in range(7):
        z = -1.8 + layer * 0.62
        w = 4.2 - abs(layer - 3) * 0.35
        add_box(f"Wafer_{layer}", (w, w, 0.06), (0, 0, z), wafer, 0.015)
        for r in range(-2, 3):
            add_box(f"Rib_{layer}_{r}", (w - 0.2, 0.05, 0.09), (0, r * 0.72, z + 0.03), chrome, 0.008)
        # Directional signal bus columns connecting adjacent layers
        if layer < 6:
            for cx, cy in [(-1.1, -1.1), (1.1, -1.1), (-1.1, 1.1), (1.1, 1.1), (0, 0)]:
                mat = vermilion if (cx == 0 and cy == 0) or (layer + int(cx > 0)) % 3 == 0 else cyan
                bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=0.045, depth=0.62, location=(cx, cy, z + 0.31))
                col = bpy.context.active_object
                col.data.materials.append(mat)

    add_area((-4.5, -5.0, 4.8), (0, 0, 0), 280, 4.2, (0.94, 0.97, 1.0))
    add_area((5.0, -2.8, 2.2), (0, 0, 0), 220, 3.6, (1.0, 0.48, 0.32))
    add_area((0.0, 5.2, 4.2), (0, 0, 0), 200, 4.2, (0.60, 0.80, 1.0))

    set_cam((5.8, -6.4, 3.6), (0, 0, 0.1), lens=38)
    render_shot("05_intelligence_wide.png")
    set_cam((2.2, -3.1, 1.0), (0, 0, 0.2), lens=50)
    render_shot("06_intelligence_macro.png")
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(SRC_DIR, "about_03_intelligence.blend"))


# ==============================================================================
# 4. ENGINEERING — Interconnected Modular Mechanical System
# ==============================================================================
def build_engineering():
    clear_scene()
    setup_cycles(samples=48)
    alu = make_mat("MAT_Alu", (0.70, 0.74, 0.80), roughness=0.22, metallic=0.92)
    graphite = make_mat("MAT_Graphite", (0.11, 0.13, 0.17), roughness=0.32, metallic=0.82)
    copper = make_mat("MAT_Copper", (0.86, 0.44, 0.24), roughness=0.24, metallic=0.92)
    vermilion = make_mat("MAT_Vermilion", (1.0, 0.22, 0.10), roughness=0.20, emission=(1.0, 0.22, 0.10), em_strength=3.8)

    # Central machined chassis spine
    add_box("Spine", (5.4, 1.6, 0.65), (0, 0, 0.0), graphite, 0.03)
    # 5 interlocking heatsink / compute blade modules
    for i in range(-2, 3):
        x = i * 1.05
        h = 2.0 + (2 - abs(i)) * 0.28
        add_box(f"Module_{i}", (0.76, 1.35, h), (x, 0, 0.55 + (h - 2.0) * 0.2), alu if i % 2 == 0 else graphite, 0.025)
        for f in range(4):
            fz = -0.35 + f * 0.34
            add_box(f"Fin_{i}_{f}", (0.82, 1.44, 0.06), (x, 0, 0.55 + fz), copper if f == 2 else alu, 0.008)
    # Interconnecting busbars
    add_box("Bus_Top", (5.6, 0.12, 0.12), (0, -0.78, 1.05), vermilion, 0.01)
    add_box("Bus_Bot", (5.6, 0.14, 0.14), (0, -0.78, -0.15), copper, 0.01)

    add_area((-4.8, -5.0, 4.6), (0, 0, 0.4), 300, 4.2, (0.95, 0.97, 1.0))
    add_area((4.8, -3.2, 2.8), (0, 0, 0.4), 220, 3.4, (1.0, 0.62, 0.42))
    add_area((0.0, 4.8, 4.4), (0, 0, 0.4), 190, 4.0, (0.62, 0.80, 1.0))

    set_cam((5.6, -6.0, 2.9), (0, 0, 0.4), lens=40)
    render_shot("07_engineering_wide.png")
    set_cam((-2.1, -3.4, 1.2), (0.3, -0.3, 0.5), lens=50)
    render_shot("08_engineering_detail.png")
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(SRC_DIR, "about_04_engineering.blend"))


# ==============================================================================
# 5. RESEARCH — Sculptural Topographic Analytical Landscape
# ==============================================================================
def build_research():
    clear_scene()
    setup_cycles(samples=48)
    slate = make_mat("MAT_Slate", (0.10, 0.12, 0.16), roughness=0.34, metallic=0.68)
    titanium = make_mat("MAT_Titanium", (0.76, 0.80, 0.88), roughness=0.20, metallic=0.90)
    vermilion = make_mat("MAT_Vermilion", (1.0, 0.22, 0.10), roughness=0.20, emission=(1.0, 0.22, 0.10), em_strength=4.2)

    # 13x13 analytical histogram/wave field representing experimental landscape
    for ix in range(-6, 7):
        for iy in range(-6, 7):
            dist = math.sqrt(ix * ix + iy * iy)
            h = 0.22 + 1.45 * math.exp(-dist * dist * 0.085) * (0.65 + 0.35 * math.cos(dist * 1.45))
            mat = vermilion if dist < 1.1 else (titanium if abs(dist - 3.2) < 0.45 else slate)
            add_box(f"Bar_{ix}_{iy}", (0.32, 0.32, h), (ix * 0.44, iy * 0.44, h * 0.5), mat, 0.015)

    add_area((-4.8, -5.2, 5.2), (0, 0, 0.6), 280, 4.4, (0.94, 0.97, 1.0))
    add_area((4.8, -2.5, 3.6), (0, 0, 0.6), 210, 3.6, (1.0, 0.44, 0.28))
    add_area((0.0, 5.0, 4.8), (0, 0, 0.5), 180, 4.4, (0.60, 0.82, 1.0))

    set_cam((5.4, -6.2, 4.2), (0, 0, 0.5), lens=38)
    render_shot("09_research_wide.png")
    set_cam((2.1, -3.2, 1.85), (0, 0, 0.8), lens=50)
    render_shot("10_research_macro.png")
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(SRC_DIR, "about_05_research.blend"))


# ==============================================================================
# 6. VISION — Monumental Brutalist Sanctuary & Vermilion Horizon
# ==============================================================================
def build_vision():
    clear_scene()
    setup_cycles(samples=48)
    basalt = make_mat("MAT_BasaltFloor", (0.04, 0.045, 0.055), roughness=0.16, metallic=0.35)
    obsidian = make_mat("MAT_Obsidian", (0.06, 0.065, 0.08), roughness=0.36, metallic=0.55)
    vermilion = make_mat("MAT_Horizon", (1.0, 0.22, 0.10), roughness=0.15, emission=(1.0, 0.22, 0.10), em_strength=7.0)

    # Reflective dark basalt floor
    add_box("Floor", (24, 24, 0.2), (0, 0, -0.1), basalt, 0.01)
    # Monumental colonnade flanking the horizon slit
    for side in (-1, 1):
        for i in range(4):
            add_box(f"Pillar_{side}_{i}", (1.1, 1.4, 7.2), (side * (2.6 + i * 1.45), 1.5 + i * 2.2, 3.6), obsidian, 0.03)
    # Overhead lintel & towering split portal
    add_box("Portal_L", (5.0, 1.2, 8.5), (-3.05, 8.0, 4.25), obsidian, 0.03)
    add_box("Portal_R", (5.0, 1.2, 8.5), (3.05, 8.0, 4.25), obsidian, 0.03)
    add_box("Horizon_Slit", (1.1, 0.2, 8.2), (0, 8.8, 4.1), vermilion, 0.0)
    add_box("Horizon_Bar", (16.0, 0.25, 0.18), (0, 9.2, 0.12), vermilion, 0.0)

    add_area((0, -3.5, 4.5), (0, 6.0, 2.0), 120, 4.0, (0.70, 0.82, 1.0))

    set_cam((0.0, -7.8, 1.65), (0, 8.0, 2.6), lens=28)
    render_shot("11_vision_wide.png")
    set_cam((1.2, -3.6, 1.1), (0, 8.5, 2.4), lens=35)
    render_shot("12_vision_horizon.png")
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(SRC_DIR, "about_06_vision.blend"))


if __name__ == "__main__":
    build_identity()
    build_thinking()
    build_intelligence()
    build_engineering()
    build_research()
    build_vision()
    print("ALL 12 PHASE 10 STYLE FRAMES RENDERED SUCCESSFULLY")
