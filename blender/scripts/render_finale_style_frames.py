import math
import os
import bpy

OUT_DIR = os.path.abspath(
    os.path.join(os.path.dirname(__file__), "..", "renders", "finale_style_frames")
)
os.makedirs(OUT_DIR, exist_ok=True)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_mat(name, base_color, metallic=0.0, roughness=0.35, emission=None, emission_strength=0.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*base_color, 1.0)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    if emission is not None and emission_strength > 0:
        bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    return mat


def bevel_obj(obj, width=0.02, segments=2):
    mod = obj.modifiers.new(name="Bevel", type="BEVEL")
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
        scene.view_settings.look = "AgX - Medium High Contrast"
    except Exception:
        pass

    world = bpy.data.worlds.new("ObsidianWorld")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    bg.inputs["Color"].default_value = (0.008, 0.009, 0.012, 1.0)
    bg.inputs["Strength"].default_value = 0.6


def add_area_light(name, loc, rot_deg, energy, size, color=(1, 1, 1)):
    ld = bpy.data.lights.new(name=name, type="AREA")
    ld.energy = energy
    ld.size = size
    ld.color = color
    lo = bpy.data.objects.new(name, ld)
    bpy.context.collection.objects.link(lo)
    lo.location = loc
    lo.rotation_euler = tuple(math.radians(a) for a in rot_deg)
    return lo


def build_base_scene():
    clear_scene()
    configure_cycles(samples=24, width=1920, height=1080)

    mat_obsidian = make_mat("Obsidian", (0.025, 0.028, 0.036), metallic=0.35, roughness=0.22)
    mat_graphite = make_mat("Graphite", (0.08, 0.09, 0.11), metallic=0.72, roughness=0.32)
    mat_titanium = make_mat("Titanium", (0.68, 0.72, 0.78), metallic=0.92, roughness=0.24)
    mat_vermilion = make_mat(
        "VermilionCore",
        (0.92, 0.025, 0.004),
        metallic=0.28,
        roughness=0.20,
        emission=(0.95, 0.022, 0.003),
        emission_strength=1.42,
    )
    mat_cyan = make_mat(
        "CyanAccent",
        (0.22, 0.74, 0.97),
        metallic=0.1,
        roughness=0.2,
        emission=(0.18, 0.68, 0.98),
        emission_strength=1.8,
    )

    # Reflective obsidian stage floor
    bpy.ops.mesh.primitive_plane_add(size=40, location=(0, 0, 0))
    floor = bpy.context.active_object
    floor.data.materials.append(mat_obsidian)

    # Subtle architectural plinth + graphite colonnade flanks
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, 0.12))
    plinth = bpy.context.active_object
    plinth.scale = (14.0, 5.2, 0.24)
    bevel_obj(plinth, 0.03)
    plinth.data.materials.append(mat_graphite)

    for side in (-1, 1):
        for i in range(3):
            bpy.ops.mesh.primitive_cube_add(size=1, location=(side * (3.8 + i * 1.45), -1.6, 3.2))
            col = bpy.context.active_object
            col.scale = (0.38, 0.85, 6.4)
            bevel_obj(col, 0.025)
            col.data.materials.append(mat_graphite)

    # Monumental glowing vermilion I monolith (central stem + serif bars)
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, 2.55))
    stem = bpy.context.active_object
    stem.scale = (0.34, 0.34, 4.4)
    bevel_obj(stem, 0.025)
    stem.data.materials.append(mat_vermilion)

    for z_pos in (0.42, 4.68):
        bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, z_pos))
        bar = bpy.context.active_object
        bar.scale = (1.65, 0.38, 0.18)
        bevel_obj(bar, 0.025)
        bar.data.materials.append(mat_vermilion)

    # Recognizable Engineering Group 1: Turbofan Rotor Ring (blades radiating around hub)
    turbo = bpy.data.objects.new("TurboCluster", None)
    bpy.context.collection.objects.link(turbo)
    bpy.ops.mesh.primitive_torus_add(major_radius=0.88, minor_radius=0.07, location=(0, 0, 0))
    ring = bpy.context.active_object
    ring.rotation_euler = (math.pi / 2, 0, 0)
    ring.data.materials.append(mat_titanium)
    ring.parent = turbo
    for b in range(12):
        ang = (b / 12.0) * math.pi * 2
        bpy.ops.mesh.primitive_cube_add(size=1, location=(math.cos(ang) * 0.48, 0, math.sin(ang) * 0.48))
        bl = bpy.context.active_object
        bl.scale = (0.72, 0.04, 0.14)
        bl.rotation_euler = (0.45, -ang, 0)
        bevel_obj(bl, 0.01)
        bl.data.materials.append(mat_titanium)
        bl.parent = turbo

    # Recognizable Engineering Group 2: Document Intelligence Slabs (ParityX / LoanTrack)
    docs = bpy.data.objects.new("DocCluster", None)
    bpy.context.collection.objects.link(docs)
    for d in range(3):
        bpy.ops.mesh.primitive_cube_add(size=1, location=(0, d * 0.18, d * 0.12))
        pg = bpy.context.active_object
        pg.scale = (1.05, 0.035, 1.38)
        bevel_obj(pg, 0.012)
        pg.data.materials.append(mat_titanium if d == 1 else mat_graphite)
        pg.parent = docs
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0.22, 0.05))
    scan = bpy.context.active_object
    scan.scale = (1.16, 0.02, 0.05)
    scan.data.materials.append(mat_vermilion)
    scan.parent = docs

    # Recognizable Engineering Group 3: Neural Node Cluster (Engineering Mind / ReadLips)
    nodes = bpy.data.objects.new("NeuralCluster", None)
    bpy.context.collection.objects.link(nodes)
    pts = [(-0.45, 0, 0.25), (0.35, 0.2, 0.55), (0.15, -0.22, -0.35), (-0.28, 0.18, -0.25), (0.55, -0.1, 0.12)]
    for idx, pt in enumerate(pts):
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=0.14 if idx % 2 == 0 else 0.10, location=pt)
        sp = bpy.context.active_object
        sp.data.materials.append(mat_vermilion if idx == 0 else mat_titanium)
        sp.parent = nodes

    # Recognizable Engineering Group 4: Hospital / OrganBridge Routing Arc
    route = bpy.data.objects.new("RouteCluster", None)
    bpy.context.collection.objects.link(route)
    for k in range(5):
        u = k / 4.0
        bpy.ops.mesh.primitive_cube_add(size=1, location=((u - 0.5) * 2.0, math.sin(u * math.pi) * 0.45, 0))
        seg = bpy.context.active_object
        seg.scale = (0.36, 0.07, 0.07)
        seg.data.materials.append(mat_cyan if k % 2 == 0 else mat_titanium)
        seg.parent = route

    # Studio Lighting
    add_area_light("KeyTop", (-3.8, -5.5, 6.5), (48, 0, -28), energy=1400, size=4.2, color=(0.94, 0.96, 1.0))
    add_area_light("RimBack", (4.5, 4.2, 4.5), (-55, 0, 145), energy=950, size=3.8, color=(0.75, 0.88, 1.0))
    add_area_light("VermilionBounce", (0, -2.5, 1.8), (78, 0, 0), energy=260, size=2.4, color=(1.0, 0.23, 0.11))

    # Camera
    cam_data = bpy.data.cameras.new("Cam")
    cam_data.lens = 38
    cam = bpy.data.objects.new("Cam", cam_data)
    bpy.context.collection.objects.link(cam)
    bpy.context.scene.camera = cam

    return cam, turbo, docs, nodes, route, stem, (mat_vermilion,)


def point_cam(cam, loc, target=(0, 0, 2.35)):
    from mathutils import Vector
    cam.location = Vector(loc)
    direction = Vector(target) - cam.location
    cam.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()


def render_frame(filename, cam, loc, target, lens=38):
    cam.data.lens = lens
    point_cam(cam, loc, target)
    path = os.path.join(OUT_DIR, filename)
    bpy.context.scene.render.filepath = path
    bpy.ops.render.render(write_still=True)
    print(f"RENDERED {path}")


def main():
    cam, turbo, docs, nodes, route, stem, _ = build_base_scene()

    # Frame 1: Engineering fragments approaching central vermilion axis
    turbo.location = (-3.1, -0.35, 3.05)
    turbo.rotation_euler = (0.15, 0.35, 0.4)
    docs.location = (3.0, -0.45, 2.85)
    docs.rotation_euler = (0.12, -0.25, -0.35)
    nodes.location = (-2.35, 0.4, 1.35)
    route.location = (2.4, 0.25, 1.25)
    route.rotation_euler = (0.2, 0.15, -0.3)
    render_frame("finale_01_approach.png", cam, (0.0, -9.8, 2.7), (0, 0, 2.45), lens=34)

    # Frame 2: Fragments physically locking symmetrically around the monumental I
    turbo.location = (-1.18, -0.2, 2.55)
    turbo.rotation_euler = (0.0, 0.0, 0.22)
    docs.location = (1.18, -0.15, 2.45)
    docs.rotation_euler = (0.0, 0.0, -0.15)
    nodes.location = (-0.95, 0.25, 1.42)
    route.location = (0.95, 0.12, 1.32)
    route.rotation_euler = (0.0, 0.0, 0.0)
    render_frame("finale_02_converge.png", cam, (1.6, -7.2, 2.15), (0, 0, 2.45), lens=42)

    # Frame 3: Dramatic final hero composition (offset right to leave clean left negative space for ASHIQ RAHMAN S.)
    turbo.location = (-0.65, 0.45, 2.55)
    turbo.scale = (0.72, 0.72, 0.72)
    docs.location = (0.85, 0.35, 2.45)
    docs.scale = (0.75, 0.75, 0.75)
    nodes.location = (-0.52, 0.55, 1.65)
    nodes.scale = (0.75, 0.75, 0.75)
    route.location = (0.68, 0.45, 1.48)
    route.scale = (0.75, 0.75, 0.75)
    render_frame("finale_03_hero.png", cam, (-1.9, -8.6, 2.05), (-1.1, 0, 2.55), lens=38)


if __name__ == "__main__":
    main()
