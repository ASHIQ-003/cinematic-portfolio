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
    OUT_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, "..", "renders", "bridge_queuefree_parityx_v1_1080p"))
else:
    WIDTH, HEIGHT, SAMPLES = 960, 540, 16
    OUT_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, "..", "renders", "bridge_queuefree_parityx_v1_proof"))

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
    scene.view_settings.exposure = -0.68

    world = bpy.data.worlds.new("QueueParityWorld")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    bg.inputs["Color"].default_value = (0.0014, 0.0015, 0.0022, 1.0)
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

    # Load authentic assets at exact (0, 0, 0)
    qf = append_blend("queuefree_opd.blend", "QueueFreeRoot")
    qf.location = (0.0, 0.0, 0.0)

    px = append_blend("parityx_docs.blend", "ParityXRoot")
    px.location = (0.0, 0.0, 0.0)
    bpy.context.view_layer.update()

    # Exact TokenBoard_Screen center: (-0.80, 3.24, 1.72), width ~2.66, height ~0.98
    # 3 persistent structured information rows morphing:
    #   Hospital token display rows -> ParityX bilingual clause verification rules!
    row_src = [
        (Vector((-0.80, 3.20, 1.98)), 2.20),
        (Vector((-0.80, 3.20, 1.72)), 2.20),
        (Vector((-0.80, 3.20, 1.46)), 2.20),
    ]
    row_dst = [
        (Vector((1.35, 0.56, 0.42)), 1.72),
        (Vector((1.35, 0.16, 0.46)), 1.72),
        (Vector((1.35, -0.24, 0.36)), 1.72),
    ]

    mat_cyan, em_cyan = make_emissive_mat("RowCyan", (0.24, 0.78, 0.94), 3.4)
    mat_verm, em_verm = make_emissive_mat("RowVerm", (0.94, 0.18, 0.06), 3.8)
    rows = []
    for i in range(3):
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=row_src[i][0])
        r = bpy.context.active_object
        r.name = f"InfoRow_{i}"
        r.scale = (row_src[i][1], 0.014, 0.024)
        r.data.materials.append(mat_verm if i == 1 else mat_cyan)
        rows.append(r)

    key = add_area("Key", (-3.2, -4.4, 6.0), (0, 0, 0.4), 520, 4.6, (0.96, 0.98, 1.0))
    rim = add_area("Rim", (4.4, 3.2, 4.4), (0, 0, 0.2), 380, 3.8, (0.76, 0.88, 1.0))

    cam_data = bpy.data.cameras.new("Cam")
    cam_data.sensor_fit = "HORIZONTAL"
    cam_data.sensor_width = 36.0
    cam_data.lens = 33.1
    cam = bpy.data.objects.new("Cam", cam_data)
    bpy.context.collection.objects.link(cam)
    bpy.context.scene.camera = cam

    total = 90  # 3.0s @ 30 FPS
    for f in range(total):
        sec = f / 30.0

        # Beats:
        # 0.0-0.95s: Approach hospital OPD digital token display
        # 0.95-1.65s: Information rows detach & morph into bilingual document verification rules
        # 1.65-3.0s: Continuous pullback revealing ParityX bilingual sheets + red discrepancy highlight
        morph = smoothstep(0.92, 1.72, sec)
        px_in = smoothstep(1.38, 1.98, sec)

        show_qf = sec < 1.38
        qf.hide_render = not show_qf
        for ch in qf.children_recursive:
            ch.hide_render = not show_qf
        if show_qf:
            qf.location = (0.0, smoothstep(0.98, 1.38, sec) * 1.4, -smoothstep(0.98, 1.38, sec) * 0.8)

        show_px = sec >= 1.36
        px.hide_render = not show_px
        for ch in px.children_recursive:
            ch.hide_render = not show_px
        if show_px:
            px.location = (0.0, 0.0, -(1.0 - px_in) * 0.55)

        # Update persistent structured information rows
        fade_out = 1.0 - smoothstep(2.15, 2.75, sec)
        em_cyan.inputs["Strength"].default_value = 3.4 * smoothstep(0.45, 0.92, sec) * fade_out
        em_verm.inputs["Strength"].default_value = 3.8 * smoothstep(0.45, 0.92, sec) * fade_out
        for i, r in enumerate(rows):
            pos = row_src[i][0].lerp(row_dst[i][0], morph)
            w = row_src[i][1] * (1.0 - morph) + row_dst[i][1] * morph
            r.location = pos
            r.scale = (w, 0.014, 0.022 * (1.0 - morph * 0.4))
            r.hide_render = sec < 0.45 or sec > 2.78

        key.data.energy = 520 * (1.0 - smoothstep(1.0, 1.38, sec) * 0.45 + smoothstep(1.38, 1.9, sec) * 0.45)

        # Camera arc: QueueFree OPD -> close token display -> ParityX Frame 0 EXACT match (0, -4.80, 3.45)
        if sec < 1.0:
            k = smoothstep(0.0, 1.0, sec)
            cam_loc = Vector((2.8 * (1 - k) - 0.8 * k, -4.6 * (1 - k) + 0.1 * k, 3.8 * (1 - k) + 1.72 * k))
            target = Vector((0.4 * (1 - k) - 0.8 * k, 0.8 * (1 - k) + 3.24 * k, 0.9 * (1 - k) + 1.72 * k))
        elif sec < 1.65:
            k = smoothstep(1.0, 1.65, sec)
            cam_loc = Vector((-0.8 * (1 - k) + 1.35 * k, 0.1 * (1 - k) - 1.45 * k, 1.72 * (1 - k) + 2.35 * k))
            target = Vector((-0.8 * (1 - k) + 1.35 * k, 3.24 * (1 - k) + 0.16 * k, 1.72 * (1 - k) + 0.46 * k))
        else:
            k = smoothstep(1.65, 3.0, sec)
            cam_loc = Vector((1.35 * (1 - k), -1.45 * (1 - k) - 4.80 * k, 2.35 * (1 - k) + 3.45 * k))
            target = Vector((1.35 * (1 - k), 0.16 * (1 - k), 0.46 * (1 - k) + 0.22 * k))

        cam.location = cam_loc
        cam.rotation_euler = (target - cam.location).to_track_quat("-Z", "Y").to_euler()

        bpy.context.scene.render.filepath = os.path.join(OUT_DIR, f"frame_{f:04d}.png")
        bpy.ops.render.render(write_still=True)

    print(f"DONE {total} queuefree->parityx v1 ({MODE}: {WIDTH}x{HEIGHT} @ {SAMPLES}spp) -> {OUT_DIR}")


if __name__ == "__main__":
    main()
