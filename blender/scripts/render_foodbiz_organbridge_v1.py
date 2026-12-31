import math
import os
import sys
import bpy
from mathutils import Vector

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
SOURCE_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, "..", "source"))

MODE = "proof"
for i, arg in enumerate(sys.argv):
    if arg == "--res" and i + 1 < len(sys.argv):
        MODE = sys.argv[i + 1].lower()

if MODE == "prod":
    WIDTH, HEIGHT, SAMPLES = 1920, 1080, 32
    OUT_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, "..", "renders", "bridge_foodbiz_organbridge_v1_1080p"))
else:
    WIDTH, HEIGHT, SAMPLES = 960, 540, 16
    OUT_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, "..", "renders", "bridge_foodbiz_organbridge_v1_proof"))

os.makedirs(OUT_DIR, exist_ok=True)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def configure_cycles(samples, width, height):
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
    scene.render.fps = 30
    scene.render.image_settings.file_format = "PNG"
    scene.view_settings.view_transform = "AgX"
    try:
        scene.view_settings.look = "AgX - Medium High Contrast"
    except Exception:
        pass
    scene.view_settings.exposure = -0.65

    world = bpy.data.worlds.new("FoodOrganWorld")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    bg.inputs["Color"].default_value = (0.0014, 0.0016, 0.0024, 1.0)
    bg.inputs["Strength"].default_value = 0.30


def append_blend(filename, root_name):
    path = os.path.join(SOURCE_DIR, filename)
    root = bpy.data.objects.new(root_name, None)
    bpy.context.collection.objects.link(root)
    with bpy.data.libraries.load(path, link=False) as (data_from, data_to):
        data_to.objects = data_from.objects
    for obj in data_to.objects:
        if obj is None or obj.type in ("CAMERA", "LIGHT"):
            continue
        bpy.context.collection.objects.link(obj)
        if obj.parent is None:
            obj.parent = root
    return root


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


def make_emissive_mat(name, color, strength):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs["Color"].default_value = (*color, 1.0)
    em.inputs["Strength"].default_value = strength
    nt.links.new(em.outputs["Emission"], out.inputs["Surface"])
    return mat, em


def smoothstep(edge0, edge1, x):
    t = max(0.0, min(1.0, (x - edge0) / (edge1 - edge0)))
    return t * t * (3.0 - 2.0 * t)


def main():
    clear_scene()
    configure_cycles(samples=SAMPLES, width=WIDTH, height=HEIGHT)

    # Load authentic Blender assets at exact (0, 0, 0) matching Three.js
    foodbiz = append_blend("foodbiz_kitchen.blend", "FoodBizRoot")
    foodbiz.location = (0.0, 0.0, 0.0)

    city = append_blend("organbridge_city.blend", "CityRoot")
    city.location = (0.0, 0.0, 0.0)
    bpy.context.view_layer.update()

    # Exact 3 regulatory node centers -> 3 urban logistics anchors (measured from .blend bounds):
    # NODE_Basic (-1.85, -0.25, 2.95)   -> HOSP_Donor (-2.55, -1.14, 1.42)
    # NODE_State (0.00, -0.25, 3.25)    -> Central Junction (0.00, 0.00, 0.35)
    # NODE_Central (1.85, -0.25, 3.55)  -> HOSP_Recip (2.45, 1.05, 1.66)
    src_nodes = [
        Vector((-1.85, -0.25, 2.95)),
        Vector((0.00, -0.25, 3.25)),
        Vector((1.85, -0.25, 3.55)),
    ]
    dst_nodes = [
        Vector((-2.55, -1.14, 1.42)),
        Vector((0.00, 0.00, 0.35)),
        Vector((2.45, 1.05, 1.66)),
    ]

    # 3 persistent glowing node beacons + smooth vector pathway curve morphing across domains
    amber_mat, amber_em = make_emissive_mat("NodeAmber", (1.0, 0.50, 0.14), 4.0)
    cyan_mat, cyan_em = make_emissive_mat("NodeCyan", (0.20, 0.78, 0.96), 4.2)
    path_mat, path_em = make_emissive_mat("CorridorPath", (0.20, 0.80, 0.95), 3.6)

    beacons = []
    for i in range(3):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=18, ring_count=12, radius=0.11, location=src_nodes[i])
        sp = bpy.context.active_object
        sp.name = f"TransferNode_{i}"
        sp.data.materials.append(amber_mat if i == 0 else cyan_mat)
        beacons.append(sp)

    # Smooth curved spline connecting the 3 nodes (decision edge -> medical emergency corridor!)
    curve_data = bpy.data.curves.new("TransferPath", type="CURVE")
    curve_data.dimensions = "3D"
    curve_data.bevel_depth = 0.022
    curve_data.bevel_resolution = 4
    spline = curve_data.splines.new("NURBS")
    spline.points.add(2)
    spline.use_endpoint_u = True
    path_obj = bpy.data.objects.new("TransferPathObj", curve_data)
    bpy.context.collection.objects.link(path_obj)
    path_obj.data.materials.append(path_mat)

    # Balanced lighting shifting warm kitchen amber -> cool nocturnal city cyan
    key = add_area("Key", (-3.8, -5.2, 6.2), (0, 0, 0.5), 520, 4.6, (1.0, 0.88, 0.74))
    rim = add_area("Rim", (4.2, 3.8, 5.4), (0, 0, 0.4), 380, 4.2, (0.36, 0.78, 1.0))

    cam_data = bpy.data.cameras.new("Cam")
    cam_data.sensor_fit = "HORIZONTAL"
    cam_data.sensor_width = 36.0
    cam_data.lens = 33.1  # vFov=34° @ 16:9
    cam = bpy.data.objects.new("Cam", cam_data)
    bpy.context.collection.objects.link(cam)
    bpy.context.scene.camera = cam

    total = 90  # 3.0s @ 30 FPS
    for f in range(total):
        sec = f / 30.0

        # Beats:
        # 0.0-0.8s: Lift above FoodBiz kitchen revealing regulatory decision nodes & edges
        # 0.8-1.6s: Kitchen recedes while 3 nodes + decision pathway descend & spread into city anchors
        # 1.6-2.4s: Nocturnal OrganBridge city rises around the locked nodes & glowing corridor
        # 2.4-3.0s: Tilt from aerial map down into urban medical logistics chase angle
        morph = smoothstep(0.72, 1.72, sec)
        city_rise = smoothstep(1.38, 2.22, sec)
        tilt = smoothstep(2.05, 3.0, sec)

        show_food = sec < 1.52
        foodbiz.hide_render = not show_food
        for ch in foodbiz.children_recursive:
            ch.hide_render = not show_food
        if show_food:
            foodbiz.location = (0.0, 0.0, -smoothstep(0.95, 1.52, sec) * 1.9)

        show_city = sec >= 1.32
        city.hide_render = not show_city
        for ch in city.children_recursive:
            ch.hide_render = not show_city
        if show_city:
            # Rise gently out of shadow so city locks around the existing arterial nodes
            city.location = (0.0, 0.0, -(1.0 - city_rise) * 1.15)

        # Shift light warmth from regulatory amber -> nocturnal logistics cyan
        key.data.color = (
            1.0 * (1 - morph) + 0.72 * morph,
            0.88 * (1 - morph) + 0.88 * morph,
            0.74 * (1 - morph) + 1.0 * morph,
        )
        key.data.energy = 520 * (1 - smoothstep(0.9, 1.5, sec) * 0.45) + city_rise * 180
        rim.data.energy = 380 + morph * 160

        # Update persistent 3 nodes + connecting corridor spline
        amber_em.inputs["Strength"].default_value = 3.6 + math.sin(sec * 4.0) * 0.6
        cyan_em.inputs["Strength"].default_value = 3.8 + morph * 1.2
        path_em.inputs["Strength"].default_value = smoothstep(0.25, 0.78, sec) * (3.2 + morph * 1.4)
        for i in range(3):
            p = src_nodes[i].lerp(dst_nodes[i], morph)
            beacons[i].location = p
            s = 0.85 + (1.0 - morph) * 0.25
            beacons[i].scale = (s, s, s)
            beacons[i].hide_render = sec < 0.15
            spline.points[i].co = (p.x, p.y, p.z, 1.0)
        path_obj.hide_render = sec < 0.22

        # Continuous camera arc: kitchen -> overhead decision map -> urban corridor chase
        if sec < 1.2:
            k = smoothstep(0.0, 1.2, sec)
            cam_loc = Vector((2.2 * (1 - k), -6.8 * (1 - k) - 1.2 * k, 4.4 * (1 - k) + 8.6 * k))
            target = Vector((0.0, 0.0, 1.4 * (1 - k) + 2.8 * k))
        elif sec < 2.05:
            k = smoothstep(1.2, 2.05, sec)
            cam_loc = Vector((-0.6 * k, -1.2 * (1 - k) - 2.4 * k, 8.6 * (1 - k) + 7.2 * k))
            target = Vector((0.0, 0.0, 2.8 * (1 - k) + 0.4 * k))
        else:
            cam_loc = Vector((-0.6 * (1 - tilt) - 3.6 * tilt, -2.4 * (1 - tilt) - 5.8 * tilt, 7.2 * (1 - tilt) + 3.4 * tilt))
            target = Vector((0.0, 0.0, 0.4 * (1 - tilt) + 0.35 * tilt))

        cam.location = cam_loc
        cam.rotation_euler = (target - cam.location).to_track_quat("-Z", "Y").to_euler()

        bpy.context.scene.render.filepath = os.path.join(OUT_DIR, f"frame_{f:04d}.png")
        bpy.ops.render.render(write_still=True)

    print(f"DONE {total} foodbiz->organbridge v1 ({MODE}: {WIDTH}x{HEIGHT} @ {SAMPLES}spp) -> {OUT_DIR}")


if __name__ == "__main__":
    main()
