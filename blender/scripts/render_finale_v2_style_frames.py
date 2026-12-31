import math
import os
import bpy
from mathutils import Vector

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
SOURCE_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, "..", "source"))
OUT_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, "..", "renders", "finale_v2_style_frames"))
os.makedirs(OUT_DIR, exist_ok=True)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_mat(name, base_color, metallic=0.0, roughness=0.32, coat=0.0, emission=None, emission_strength=0.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*base_color, 1.0)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = coat
    if emission is not None and emission_strength > 0:
        bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    return mat


def add_bevel(obj, width=0.015, segments=3):
    mod = obj.modifiers.new("Bevel", "BEVEL")
    mod.width = width
    mod.segments = segments


def configure_cycles(samples=24, width=1920, height=1080):
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "GPU"
    prefs = bpy.context.preferences.addons["cycles"].preferences
    try:
        prefs.compute_device_type = "OPTIX"
        prefs.get_devices()
        for d in prefs.devices:
            d.use = d.type in ("OPTIX", "CUDA")
    except Exception:
        scene.cycles.device = "CPU"

    scene.cycles.samples = samples
    scene.cycles.use_adaptive_sampling = True
    scene.cycles.adaptive_threshold = 0.025
    scene.cycles.use_denoising = True
    try:
        scene.cycles.denoiser = "OPTIX"
    except Exception:
        pass

    scene.render.resolution_x = width
    scene.render.resolution_y = height
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"

    scene.view_settings.view_transform = "AgX"
    try:
        scene.view_settings.look = "AgX - Punchy"
    except Exception:
        try:
            scene.view_settings.look = "AgX - High Contrast"
        except Exception:
            pass
    scene.view_settings.exposure = -0.35

    world = bpy.data.worlds.new("SanctuaryWorld")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    bg.inputs["Color"].default_value = (0.005, 0.006, 0.009, 1.0)
    bg.inputs["Strength"].default_value = 0.45


def add_area(name, loc, target, energy, size, color=(1, 1, 1)):
    ld = bpy.data.lights.new(name=name, type="AREA")
    ld.energy = energy
    ld.size = size
    ld.color = color
    lo = bpy.data.objects.new(name, ld)
    bpy.context.collection.objects.link(lo)
    lo.location = Vector(loc)
    direction = Vector(target) - lo.location
    lo.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    return lo


def append_turbofan_collar(parent_mat_override=None):
    blend_path = os.path.join(SOURCE_DIR, "turbofan_guard.blend")
    if not os.path.exists(blend_path):
        print("WARN: turbofan_guard.blend not found")
        return None
    root = bpy.data.objects.new("ImportedTurbofanCollar", None)
    bpy.context.collection.objects.link(root)
    with bpy.data.libraries.load(blend_path, link=False) as (data_from, data_to):
        keep = [n for n in data_from.objects if any(k in n.lower() for k in ("fan", "blade", "ring", "rotor", "comp", "hub"))]
        data_to.objects = keep[:24]
    count = 0
    for obj in data_to.objects:
        if obj is None or obj.type != "MESH":
            continue
        bpy.context.collection.objects.link(obj)
        obj.parent = root
        count += 1
    if count == 0:
        return None
    root.scale = (0.28, 0.28, 0.28)
    root.rotation_euler = (math.radians(90), 0, 0)
    root.location = (0, 0.0, 0.62)
    print(f"IMPORTED {count} real mesh objects from turbofan_guard.blend")
    return root


def box(name, loc, scale, mat, bevel=0.014, parent=None):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    o = bpy.context.active_object
    o.name = name
    o.scale = scale
    if bevel > 0:
        add_bevel(o, bevel, 2)
    o.data.materials.append(mat)
    if parent:
        o.parent = parent
    return o


def build_monolith():
    mat_floor = make_mat("WetSlate", (0.018, 0.020, 0.026), metallic=0.45, roughness=0.16, coat=0.55)
    mat_graphite = make_mat("MachinedGraphite", (0.055, 0.060, 0.072), metallic=0.78, roughness=0.28)
    mat_titanium = make_mat("BrushedTitanium", (0.58, 0.62, 0.68), metallic=0.94, roughness=0.22)
    mat_dark_steel = make_mat("DarkSteel", (0.14, 0.15, 0.18), metallic=0.88, roughness=0.30)
    # Deep linear red emission -> stays razor-saturated crimson-vermilion under AgX - Punchy (NO salmon washout!)
    mat_seam = make_mat(
        "VermilionSeam",
        (0.88, 0.008, 0.001),
        metallic=0.0,
        roughness=0.15,
        emission=(0.95, 0.010, 0.001),
        emission_strength=1.25,
    )

    # Reflective slate floor
    bpy.ops.mesh.primitive_plane_add(size=55, location=(0, 0, 0))
    fl = bpy.context.active_object
    fl.data.materials.append(mat_floor)

    # Stepped architectural foundation plinth
    box("PlinthBase", (0, 0, 0.08), (16.0, 7.5, 0.16), mat_graphite, 0.025)
    box("PlinthMid", (0, 0, 0.22), (4.6, 2.8, 0.14), mat_dark_steel, 0.02)
    box("PlinthTop", (0, 0, 0.34), (2.7, 1.5, 0.12), mat_titanium, 0.018)

    # Recessed seam glow strips on the floor plinth
    box("FloorSeamL", (-1.55, 0, 0.17), (0.04, 5.2, 0.025), mat_seam, 0.0)
    box("FloorSeamR", (1.55, 0, 0.17), (0.04, 5.2, 0.025), mat_seam, 0.0)

    # Architectural sanctuary buttresses framing monumental depth
    for side in (-1, 1):
        for i in range(4):
            y_pos = -0.8 + i * 2.4
            x_pos = side * (4.6 + i * 0.95)
            h = 7.4 + i * 0.6
            box(f"Buttress_{side}_{i}", (x_pos, y_pos, h * 0.5), (0.52, 1.1, h), mat_graphite, 0.03)
            box(f"ButtressEdge_{side}_{i}", (x_pos - side * 0.28, y_pos, h * 0.5), (0.06, 0.85, h * 0.94), mat_titanium, 0.01)

    # Precision-engineered Monumental I Monolith
    core = box("InternalVermilionCore", (0, 0, 2.82), (0.28, 0.26, 4.45), mat_seam, 0.0)

    # Layered graphite/titanium armor shells with narrow open vertical seam channels exposing the deep red core
    armor_groups = []
    tiers = 8
    for t in range(tiers):
        z = 0.72 + t * 0.54
        grp = bpy.data.objects.new(f"ArmorTier_{t}", None)
        bpy.context.collection.objects.link(grp)
        # Left & right armor plates flanking the recessed vermilion vertical seam
        box(f"ArmorL_{t}", (-0.28, -0.02, z), (0.34, 0.44, 0.44), mat_graphite, 0.02, grp)
        box(f"ArmorR_{t}", (0.28, -0.02, z), (0.34, 0.44, 0.44), mat_graphite, 0.02, grp)
        # Brushed titanium cooling fin collars between armor tiers
        box(f"FinL_{t}", (-0.36, -0.05, z - 0.24), (0.48, 0.52, 0.055), mat_titanium, 0.01, grp)
        box(f"FinR_{t}", (0.36, -0.05, z - 0.24), (0.48, 0.52, 0.055), mat_titanium, 0.01, grp)
        # Subtle machined fastener studs
        for sx in (-0.38, 0.38):
            bpy.ops.mesh.primitive_cylinder_add(vertices=6, radius=0.028, depth=0.06, location=(sx, -0.24, z))
            bolt = bpy.context.active_object
            bolt.rotation_euler = (math.pi / 2, 0, 0)
            bolt.data.materials.append(mat_titanium)
            bolt.parent = grp
        armor_groups.append(grp)

    # Heavy machined top & bottom I serif caps with internal vermilion edge slit
    top_cap = bpy.data.objects.new("TopCap", None)
    bpy.context.collection.objects.link(top_cap)
    box("TopCapMain", (0, -0.02, 5.14), (2.25, 0.62, 0.24), mat_graphite, 0.025, top_cap)
    box("TopCapTrim", (0, -0.04, 5.28), (2.42, 0.54, 0.08), mat_titanium, 0.015, top_cap)
    box("TopCapSeam", (0, -0.29, 5.01), (1.92, 0.05, 0.04), mat_seam, 0.0, top_cap)

    bot_cap = bpy.data.objects.new("BotCap", None)
    bpy.context.collection.objects.link(bot_cap)
    box("BotCapMain", (0, -0.02, 0.52), (2.25, 0.62, 0.22), mat_graphite, 0.025, bot_cap)
    box("BotCapSeam", (0, -0.29, 0.64), (1.92, 0.05, 0.04), mat_seam, 0.0, bot_cap)

    turbo_collar = append_turbofan_collar()

    # Controlled architectural studio lighting
    key = add_area("KeyLeft", (-4.8, -5.2, 6.2), (0, 0, 2.7), 1250, 3.6, (0.90, 0.94, 1.0))
    rim = add_area("RimRight", (5.2, 3.8, 4.6), (0, 0, 2.6), 1150, 3.2, (0.72, 0.86, 1.0))
    low_fill = add_area("LowFill", (0.8, -4.5, 0.9), (0, 0, 1.8), 180, 2.5, (1.0, 0.14, 0.05))

    cam_data = bpy.data.cameras.new("Cam")
    cam = bpy.data.objects.new("Cam", cam_data)
    bpy.context.collection.objects.link(cam)
    bpy.context.scene.camera = cam

    return cam, armor_groups, core, turbo_collar, mat_seam, (key, rim, low_fill)


def shoot(name, cam, loc, target, lens=40):
    cam.data.lens = lens
    cam.location = Vector(loc)
    direction = Vector(target) - cam.location
    cam.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    out = os.path.join(OUT_DIR, name)
    bpy.context.scene.render.filepath = out
    bpy.ops.render.render(write_still=True)
    print(f"SAVED {out}")


def main():
    clear_scene()
    configure_cycles(samples=24, width=1920, height=1080)
    cam, armor_groups, core, turbo_collar, mat_seam, _ = build_monolith()

    bsdf_seam = mat_seam.node_tree.nodes.get("Principled BSDF")

    # 1. Extreme macro mechanical foundation (before core ignition)
    bsdf_seam.inputs["Emission Strength"].default_value = 0.25
    shoot("f2_01_macro_foundation.png", cam, (1.25, -2.55, 0.92), (0.0, 0.0, 0.72), lens=58)

    # 2. Imported real turbofan_guard.blend collar integration at monolith base
    bsdf_seam.inputs["Emission Strength"].default_value = 0.55
    shoot("f2_02_turbofan_collar.png", cam, (-1.85, -3.1, 1.25), (0.0, 0.0, 0.92), lens=50)

    # 3. Armor plates interlocking symmetrically around shaft (exploded mid-assembly!)
    for idx, grp in enumerate(armor_groups):
        spread = (0.38 if idx % 2 == 0 else 0.62)
        grp.location.x = (-1 if idx % 2 == 0 else 1) * spread * 0.45
        grp.location.y = -0.18 * (idx / len(armor_groups))
    bsdf_seam.inputs["Emission Strength"].default_value = 0.85
    shoot("f2_03_armor_interlock.png", cam, (2.2, -5.8, 2.35), (0.0, 0.0, 2.85), lens=42)

    # 4. Locked tight + deep internal vermilion ignition casting crimson reflections on titanium bevels
    for grp in armor_groups:
        grp.location = (0, 0, 0)
    bsdf_seam.inputs["Emission Strength"].default_value = 1.55
    shoot("f2_04_core_ignition.png", cam, (-1.65, -4.4, 2.75), (0.0, 0.0, 2.85), lens=48)

    # 5. Wide monumental architectural reveal inside obsidian colonnades
    shoot("f2_05_monolith_reveal.png", cam, (0.0, -10.8, 2.35), (0.0, 0.0, 2.75), lens=34)

    # 6. Final editorial hero frame (monolith offset right, clean negative space left for ASHIQ RAHMAN S.)
    shoot("f2_06_title_frame.png", cam, (-2.8, -9.6, 2.15), (-1.45, 0.0, 2.75), lens=38)


if __name__ == "__main__":
    main()
