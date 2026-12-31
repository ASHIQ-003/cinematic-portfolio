import math
import os
import bpy
from mathutils import Vector

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
OUT_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, "..", "renders", "finale_v3_minimal"))
os.makedirs(OUT_DIR, exist_ok=True)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_mat(name, color, metallic=0.0, roughness=0.25, coat=0.0, emission=None, emission_strength=0.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = coat
    if emission is not None and emission_strength > 0:
        bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    return mat


def bevel(obj, width=0.012, segments=3):
    m = obj.modifiers.new("Bevel", "BEVEL")
    m.width = width
    m.segments = segments


def configure_cycles():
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
    scene.cycles.samples = 24
    scene.cycles.use_adaptive_sampling = True
    scene.cycles.adaptive_threshold = 0.02
    scene.cycles.use_denoising = True
    try:
        scene.cycles.denoiser = "OPTIX"
    except Exception:
        pass
    scene.render.resolution_x = 1920
    scene.render.resolution_y = 1080
    scene.render.image_settings.file_format = "PNG"
    scene.view_settings.view_transform = "AgX"
    try:
        scene.view_settings.look = "AgX - Punchy"
    except Exception:
        pass
    scene.view_settings.exposure = -0.35

    world = bpy.data.worlds.new("PureObsidian")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    bg.inputs["Color"].default_value = (0.002, 0.002, 0.003, 1.0)
    bg.inputs["Strength"].default_value = 0.25


def add_area(name, loc, target, energy, size, color=(1, 1, 1)):
    ld = bpy.data.lights.new(name=name, type="AREA")
    ld.energy = energy
    ld.size = size
    ld.color = color
    lo = bpy.data.objects.new(name, ld)
    bpy.context.collection.objects.link(lo)
    lo.location = Vector(loc)
    lo.rotation_euler = (Vector(target) - lo.location).to_track_quat("-Z", "Y").to_euler()
    return lo


def shoot(name, cam, loc, target, lens=50):
    cam.data.lens = lens
    cam.location = Vector(loc)
    cam.rotation_euler = (Vector(target) - cam.location).to_track_quat("-Z", "Y").to_euler()
    out = os.path.join(OUT_DIR, name)
    bpy.context.scene.render.filepath = out
    bpy.ops.render.render(write_still=True)
    print(f"SAVED {out}")


def main():
    clear_scene()
    configure_cycles()

    mat_floor = make_mat("ObsidianGlass", (0.008, 0.009, 0.012), metallic=0.35, roughness=0.14, coat=0.75)
    mat_graphite = make_mat("SatinGraphite", (0.06, 0.065, 0.075), metallic=0.82, roughness=0.26)
    mat_titanium = make_mat("BrushedTitanium", (0.62, 0.66, 0.72), metallic=0.95, roughness=0.20)
    mat_vermilion = make_mat(
        "SignatureVermilion",
        (0.88, 0.008, 0.001),
        metallic=0.15,
        roughness=0.16,
        coat=0.4,
        emission=(0.95, 0.010, 0.001),
        emission_strength=1.45,
    )

    # Minimal seamless obsidian reflective plane
    bpy.ops.mesh.primitive_plane_add(size=60, location=(0, 0, 0))
    fl = bpy.context.active_object
    fl.data.materials.append(mat_floor)

    # Clean, iconic, minimal sculptural I glyph (exact proportion of opening sans-serif I!)
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, 2.05))
    glyph_i = bpy.context.active_object
    glyph_i.name = "SignatureI"
    glyph_i.scale = (0.34, 0.16, 2.25)
    bevel(glyph_i, 0.016, 3)
    glyph_i.data.materials.append(mat_vermilion)

    # Sleek precision geometric fragments (graphite & titanium blades converging smoothly into the I)
    shards = []
    configs = [
        (-2.6, 0.5, 3.15, 1.35, 0.035, 0.12, 0.18, mat_titanium),
        (2.4, 0.3, 2.95, 1.45, 0.035, 0.14, -0.22, mat_graphite),
        (-2.1, -0.35, 2.10, 1.15, 0.032, 0.09, -0.10, mat_graphite),
        (2.2, -0.25, 1.95, 1.25, 0.032, 0.08, 0.14, mat_titanium),
        (-1.6, 0.25, 1.15, 0.95, 0.030, 0.10, 0.25, mat_titanium),
        (1.75, 0.45, 1.25, 1.05, 0.030, 0.11, -0.18, mat_graphite),
        (-3.2, 0.9, 2.45, 1.65, 0.025, 0.04, 0.06, mat_titanium),
        (3.1, 0.8, 2.35, 1.55, 0.025, 0.04, -0.05, mat_titanium),
    ]
    for idx, (x, y, z, sx, sy, sz, rot_y, m) in enumerate(configs):
        bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, z))
        sh = bpy.context.active_object
        sh.name = f"Shard_{idx}"
        sh.scale = (sx, sy, sz)
        sh.rotation_euler = (0.0, rot_y, 0.0)
        bevel(sh, 0.008, 2)
        sh.data.materials.append(m)
        shards.append((sh, (x, y, z), rot_y))

    # Minimal studio lighting
    add_area("Key", (-4.5, -5.0, 5.2), (0, 0, 2.0), 750, 3.8, (0.94, 0.96, 1.0))
    add_area("Rim", (4.8, 3.5, 4.0), (0, 0, 2.0), 650, 3.2, (0.76, 0.86, 1.0))

    cam_data = bpy.data.cameras.new("Cam")
    cam = bpy.data.objects.new("Cam", cam_data)
    bpy.context.collection.objects.link(cam)
    bpy.context.scene.camera = cam

    # Frame 1: Sleek fragments approaching symmetrically in obsidian depth (I still dim/thin inside)
    glyph_i.scale = (0.09, 0.09, 1.25)
    shoot("f3_01_approach.png", cam, (0.0, -7.8, 1.95), (0, 0, 2.05), lens=40)

    # Frame 2: Precision convergence — blades pull razor-close & align vertically into the emerging vermilion I
    for sh, (x, y, z), rot_y in shards:
        sh.location = (x * 0.24, y * 0.2, 2.05 + (z - 2.05) * 0.55)
        sh.rotation_euler = (0.0, rot_y * 0.15, 0.0)
        sh.scale.x *= 0.45
    glyph_i.scale = (0.28, 0.14, 2.05)
    shoot("f3_02_converge.png", cam, (0.65, -6.2, 1.85), (0, 0, 2.05), lens=46)

    # Frame 3: Timeless minimal identity frame — pure clean vermilion I standing alone over subtle reflection
    for sh, _, _ in shards:
        sh.hide_render = True
    glyph_i.scale = (0.34, 0.16, 2.25)
    glyph_i.location = (0, 0, 2.15)
    shoot("f3_03_identity.png", cam, (0.0, -7.4, 1.65), (0, 0, 1.95), lens=44)


if __name__ == "__main__":
    main()
