import bpy
import os
import math
from mathutils import Vector

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TEX_DIR = os.path.join(ROOT, "textures")
SRC_DIR = os.path.join(ROOT, "source")
SEQ_DIR = os.path.join(ROOT, "previews", "phase10_1_seq")
STILL_DIR = os.path.join(ROOT, "previews", "phase10_1_stills")
for d in (SRC_DIR, SEQ_DIR, STILL_DIR):
    os.makedirs(d, exist_ok=True)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def setup_cycles(samples=24, res_x=1280, res_y=720):
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "GPU"
    sc.cycles.samples = samples
    sc.cycles.use_denoising = True
    sc.render.resolution_x = res_x
    sc.render.resolution_y = res_y
    sc.render.image_settings.file_format = "PNG"
    sc.view_settings.view_transform = "AgX"
    sc.view_settings.look = "AgX - Medium High Contrast"

    world = bpy.data.worlds.new("StudioWorld")
    sc.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs[0].default_value = (0.007, 0.008, 0.012, 1.0)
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
    bsdf.inputs["Emission Strength"].default_value = 0.42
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


def smoothstep(t):
    t = max(0.0, min(1.0, t))
    return t * t * (3.0 - 2.0 * t)


# ==============================================================================
# SEQUENCE 01 — THE HUMAN (36 frames: 000..035)
# Authentic portrait protected from ALL occlusion inside stepped obsidian architecture
# ==============================================================================
def render_identity():
    clear_scene()
    setup_cycles(samples=24, res_x=1280, res_y=720)

    basalt = make_mat("MAT_Basalt", (0.032, 0.036, 0.045), roughness=0.22, metallic=0.28)
    obsidian = make_mat("MAT_Obsidian", (0.075, 0.085, 0.105), roughness=0.30, metallic=0.80)
    titanium = make_mat("MAT_Titanium", (0.72, 0.76, 0.84), roughness=0.20, metallic=0.92)
    # Deep saturated vermilion — avoids peach blowout under AgX
    vermilion = make_mat("MAT_Vermilion", (0.95, 0.05, 0.015), roughness=0.22, emission=(0.98, 0.04, 0.01), em_strength=1.85)
    port_mat = make_portrait_mat("MAT_Portrait", os.path.join(TEX_DIR, "ashiq_portrait.png"))

    add_box("Floor", (24, 20, 0.2), (0, 0, -0.1), basalt, 0.01)

    # Stepped architectural gallery fins framing the portrait cleanly with depth
    for i in range(-5, 6):
        if abs(i) < 1.5:
            continue
        x = i * 1.38
        y = 1.65 + abs(i) * 0.42
        h = 6.2 - abs(i) * 0.36
        add_box(f"Fin_{i}", (0.34, 1.5, h), (x, y, h * 0.5), obsidian, 0.025)
        if abs(i) == 2:
            add_box(f"Trim_{i}", (0.05, 1.52, h - 0.1), (x + (-0.17 if i > 0 else 0.17), y - 0.01, h * 0.5), titanium, 0.0)

    # Floor vermilion light slit leading viewer directly to the portrait
    add_box("FloorSlit", (0.075, 7.2, 0.025), (0, -1.6, 0.012), vermilion, 0.0)

    # Recessed architectural backplate (no picture-frame overhang obstructing portrait)
    add_box("BackWall", (4.0, 0.28, 5.2), (0, 1.65, 2.55), obsidian, 0.03)

    bpy.ops.mesh.primitive_plane_add(size=1.0, location=(0, 1.48, 2.42), rotation=(math.pi / 2, 0, 0))
    plane = bpy.context.active_object
    plane.name = "PORTRAIT_Ashiq"
    plane.scale = (3.45, 3.32, 1.0)
    bpy.ops.object.transform_apply(scale=True)
    plane.data.materials.append(port_mat)

    key = add_area((-3.6, -3.4, 4.4), (0, 1.4, 2.4), 240, 3.4, (0.95, 0.97, 1.0))
    add_area((4.2, -1.6, 2.8), (0, 1.4, 2.3), 160, 2.6, (1.0, 0.18, 0.08))
    add_area((0.0, 3.4, 5.4), (0, 1.4, 2.6), 130, 3.8, (0.60, 0.78, 1.0))

    # Save editable Blender source
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(SRC_DIR, "phase10_1_identity.blend"))

    for f in range(36):
        u = f / 35.0
        e = smoothstep(u)
        # Moving directional key light carves depth across the portrait without obstructing it
        key.location = (-4.2 + e * 6.8, -3.6, 4.4)
        key.rotation_euler = (Vector((0, 1.48, 2.42)) - key.location).to_track_quat("-Z", "Y").to_euler()
        # Smooth lateral dolly push-in
        cx = 2.15 * (1.0 - e) - 1.15 * e
        cy = -7.4 + e * 2.55
        cz = 2.05 + e * 0.42
        set_cam((cx, cy, cz), (0.0, 1.48, 2.44), lens=36 + e * 12)
        bpy.context.scene.render.filepath = os.path.join(SEQ_DIR, f"frame_{f:03d}.png")
        bpy.ops.render.render(write_still=True)

    # Copy two representative stills
    for idx, name in [(8, "01_human_establishing.png"), (28, "02_human_closeup.png")]:
        src = os.path.join(SEQ_DIR, f"frame_{idx:03d}.png")
        dst = os.path.join(STILL_DIR, name)
        with open(src, "rb") as rf, open(dst, "wb") as wf:
            wf.write(rf.read())


# ==============================================================================
# SEQUENCE 02 — THE INTELLIGENCE (36 frames: 036..071)
# Intricate 7-layer anodized tensor stack with directional signal propagation
# ==============================================================================
def render_intelligence():
    clear_scene()
    setup_cycles(samples=24, res_x=1280, res_y=720)

    basalt = make_mat("MAT_Basalt", (0.025, 0.030, 0.040), roughness=0.20, metallic=0.30)
    wafer = make_mat("MAT_Wafer", (0.095, 0.115, 0.16), roughness=0.20, metallic=0.88)
    chrome = make_mat("MAT_Chrome", (0.80, 0.84, 0.92), roughness=0.14, metallic=0.95)
    verm = make_mat("MAT_VermilionPulse", (0.95, 0.05, 0.015), roughness=0.18, emission=(0.98, 0.04, 0.01), em_strength=2.2)
    cyan = make_mat("MAT_CyanPulse", (0.14, 0.56, 0.98), roughness=0.18, emission=(0.14, 0.56, 0.98), em_strength=1.8)

    add_box("Floor", (24, 24, 0.2), (0, 0, -2.5), basalt, 0.01)

    wafers = []
    pulse_nodes = []
    for layer in range(7):
        z = -1.7 + layer * 0.62
        w = 4.4 - abs(layer - 3) * 0.34
        wf = add_box(f"Wafer_{layer}", (w, w, 0.06), (0, 0, z), wafer, 0.018)
        wafers.append((wf, z))
        for r in range(-2, 3):
            rb = add_box(f"Rib_{layer}_{r}", (w - 0.18, 0.055, 0.095), (0, r * 0.74, z + 0.03), chrome, 0.008)
            rb.parent = wf
            rb.location = (0, r * 0.74, 0.03)
        if layer < 6:
            for ci, (cx, cy) in enumerate([(-1.25, -1.25), (1.25, -1.25), (-1.25, 1.25), (1.25, 1.25), (0, 0), (-1.25, 0), (1.25, 0)]):
                is_verm = ci == 4 or (layer + ci) % 3 == 0
                bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=0.042, depth=0.62, location=(cx, cy, z + 0.31))
                col = bpy.context.active_object
                col.data.materials.append(verm if is_verm else cyan)
                # Traveling signal ring
                bpy.ops.mesh.primitive_torus_add(major_radius=0.095, minor_radius=0.022, location=(cx, cy, z + 0.15))
                ring = bpy.context.active_object
                ring.data.materials.append(verm if is_verm else cyan)
                pulse_nodes.append((ring, z + 0.08, z + 0.54, (layer * 0.18 + ci * 0.13) % 1.0))

    add_area((-4.8, -5.0, 4.8), (0, 0, 0.2), 260, 4.2, (0.94, 0.97, 1.0))
    add_area((5.2, -2.6, 2.2), (0, 0, 0.2), 220, 3.6, (1.0, 0.22, 0.10))
    add_area((0.0, 5.2, 4.4), (0, 0, 0.2), 180, 4.4, (0.52, 0.78, 1.0))

    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(SRC_DIR, "phase10_1_intelligence.blend"))

    for f in range(36):
        u = f / 35.0
        e = smoothstep(u)
        # Breathing expansion of layers + rising signal pulses
        for li, (wf, base_z) in enumerate(wafers):
            wf.location.z = base_z + math.sin(u * math.pi) * (li - 3) * 0.09
        for ring, z0, z1, offset in pulse_nodes:
            pu = (u * 2.0 + offset) % 1.0
            ring.location.z = z0 + (z1 - z0) * pu
        # Sweeping macro-to-wide orbital camera dive
        ang = -0.82 + e * 1.48
        dist = 7.4 - math.sin(e * math.pi) * 2.35
        set_cam((math.sin(ang) * dist, -math.cos(ang) * dist, 1.0 + e * 2.35), (0, 0, 0.18), lens=36 + math.sin(e * math.pi) * 14)
        bpy.context.scene.render.filepath = os.path.join(SEQ_DIR, f"frame_{36 + f:03d}.png")
        bpy.ops.render.render(write_still=True)

    for idx, name in [(44, "03_intelligence_wide.png"), (56, "04_intelligence_macro.png")]:
        src = os.path.join(SEQ_DIR, f"frame_{idx:03d}.png")
        dst = os.path.join(STILL_DIR, name)
        with open(src, "rb") as rf, open(dst, "wb") as wf:
            wf.write(rf.read())


if __name__ == "__main__":
    render_identity()
    render_intelligence()
    print("PHASE 10.1 PROOF SEQUENCE COMPLETE (72 CYCLES OPTIX FRAMES)")
