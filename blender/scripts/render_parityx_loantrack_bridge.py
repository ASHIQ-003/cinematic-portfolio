import math
import os
import bpy
from mathutils import Vector

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
SOURCE_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, "..", "source"))
OUT_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, "..", "renders", "bridge_parityx_loantrack_cal"))
os.makedirs(OUT_DIR, exist_ok=True)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def configure_cycles(samples=18, width=960, height=540):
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
    scene.view_settings.exposure = -0.32

    world = bpy.data.worlds.new("CalWorld")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    bg.inputs["Color"].default_value = (0.010, 0.012, 0.016, 1.0)
    bg.inputs["Strength"].default_value = 0.55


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


def ease_in_out_cubic(t):
    t = max(0.0, min(1.0, t))
    return 4 * t * t * t if t < 0.5 else 1 - pow(-2 * t + 2, 3) / 2


def is_ocr_glass(obj):
    n = obj.name.lower()
    return any(k in n for k in ("layer_", "ocr", "glass", "overlay", "pane"))


def main():
    clear_scene()
    configure_cycles(samples=18, width=960, height=540)

    parity = append_blend("parityx_docs.blend", "ParityXRoot")
    loantrack = append_blend("loantrack_scanner.blend", "LoanTrackRoot")

    # Exact calibrated anchors matching Three.js UnifiedProjectStage.tsx
    parity.location = (-1.15, 0.0, 0.0)
    loantrack.location = (0.0, -0.22, 0.0)

    gantry_obj = bpy.data.objects.get("SCAN_Gantry")
    gantry_base_y = gantry_obj.location.y if gantry_obj else 0.0
    gantry_parts = [
        o for o in loantrack.children_recursive
        if o.name in ("SCAN_Gantry", "SCAN_Arm_L", "SCAN_Arm_R", "SCAN_Beam", "SCAN_Bridge")
    ]
    gantry_part_base_y = {o.name: o.location.y for o in gantry_parts}

    key = add_area("Key", (-3.2, -4.2, 6.2), (0, 0, 0.2), 780, 4.4, (0.97, 0.98, 1.0))
    add_area("Rim", (4.5, 3.0, 4.4), (0, 0, 0.2), 620, 3.6, (0.76, 0.88, 1.0))
    add_area("SoftVerm", (0.2, -2.4, 1.6), (0, 0, 0.2), 80, 2.0, (1.0, 0.16, 0.06))

    # Exact vFov=34° @ 16:9 (36mm sensor width -> 20.25mm height -> lens = 33.1mm)
    cam_data = bpy.data.cameras.new("Cam")
    cam_data.sensor_fit = "HORIZONTAL"
    cam_data.sensor_width = 36.0
    cam_data.lens = 33.1
    cam = bpy.data.objects.new("Cam", cam_data)
    bpy.context.collection.objects.link(cam)
    bpy.context.scene.camera = cam

    total = 60  # 2.0s @ 30 FPS
    for f in range(total):
        u = f / float(total - 1)
        show_loan = u >= 0.5
        # Hide blue OCR glass overlays completely during the macro match cut so paper & red highlights stay razor-clear
        hide_glass_now = show_loan and u < 0.72

        parity.hide_render = show_loan
        for ch in parity.children_recursive:
            ch.hide_render = show_loan
        loantrack.hide_render = not show_loan
        for ch in loantrack.children_recursive:
            if not show_loan:
                ch.hide_render = True
            elif hide_glass_now and is_ocr_glass(ch):
                ch.hide_render = True
            else:
                ch.hide_render = False

        key.data.energy = 700 if show_loan else 780

        if u < 0.5:
            # Frame 0 EXACT match to Three.js (0, 3.45, 4.80) -> Blender (0, -4.80, 3.45)
            k = ease_in_out_cubic(u / 0.5)
            cam_loc = Vector((0.0, -4.80 * (1 - k) - 0.52 * k, 3.45 * (1 - k) + 1.85 * k))
            target = Vector((0.0, 0.0, 0.22 * (1 - k) + 0.06 * k))
            cam_data.lens = 33.1 + k * 16.0
        else:
            # Frame 59 EXACT match to Three.js (0, 3.20, 5.10) -> Blender (0, -5.10, 3.20)
            k = ease_in_out_cubic((u - 0.5) / 0.5)
            # Push gantry cleanly behind the macro region at cut (u=0.5), then sweep forward down the invoice
            g_offset = 1.95 * (1.0 - k)
            if gantry_obj and gantry_obj.parent == loantrack:
                gantry_obj.location.y = gantry_base_y + g_offset
            else:
                for o in gantry_parts:
                    if o.parent == loantrack:
                        o.location.y = gantry_part_base_y[o.name] + g_offset
            # Aim macro cut directly at the red TOTAL DISBURSED AMOUNT box, then settle to target (0, 0, 0.28)
            macro_y = -0.82
            cam_loc = Vector((0.0, -1.25 * (1 - k) - 5.10 * k, 1.85 * (1 - k) + 3.20 * k))
            target = Vector((0.0, macro_y * (1 - k), 0.06 * (1 - k) + 0.28 * k))
            cam_data.lens = 49.1 - k * 16.0

        cam.location = cam_loc
        cam.rotation_euler = (target - cam.location).to_track_quat("-Z", "Y").to_euler()

        bpy.context.scene.render.filepath = os.path.join(OUT_DIR, f"frame_{f:04d}.png")
        bpy.ops.render.render(write_still=True)

    print(f"DONE {total} calibrated 540p frames -> {OUT_DIR}")


if __name__ == "__main__":
    main()
