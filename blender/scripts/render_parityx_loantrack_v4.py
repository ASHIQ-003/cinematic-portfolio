import math
import os
import sys
import bpy
from mathutils import Vector

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
SOURCE_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, "..", "source"))

# Parse --res proof|prod
MODE = "proof"
for i, arg in enumerate(sys.argv):
    if arg == "--res" and i + 1 < len(sys.argv):
        MODE = sys.argv[i + 1].lower()

if MODE == "prod":
    WIDTH, HEIGHT, SAMPLES = 1920, 1080, 32
    OUT_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, "..", "renders", "bridge_parityx_loantrack_v4_1080p"))
else:
    WIDTH, HEIGHT, SAMPLES = 960, 540, 18
    OUT_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, "..", "renders", "bridge_parityx_loantrack_v4_proof"))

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
    scene.cycles.adaptive_threshold = 0.02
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
    # Matched to WebGL dark studio exposure (prevents bright flash at frame_0000)
    scene.view_settings.exposure = -0.78

    world = bpy.data.worlds.new("CalV4World")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    # Matches CSS/WebGL #050507 linear ground
    bg.inputs["Color"].default_value = (0.0015, 0.0015, 0.0022, 1.0)
    bg.inputs["Strength"].default_value = 0.35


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


def is_ocr_glass(obj):
    n = obj.name.lower()
    return any(k in n for k in ("layer_", "ocr", "glass", "overlay", "pane"))


def ease_in_push(t):
    t = max(0.0, min(1.0, t))
    return t ** 1.65


def ease_out_pull(t):
    t = max(0.0, min(1.0, t))
    return 1.0 - (1.0 - t) ** 1.65


def main():
    clear_scene()
    configure_cycles(samples=SAMPLES, width=WIDTH, height=HEIGHT)

    parity = append_blend("parityx_docs.blend", "ParityXRoot")
    loantrack = append_blend("loantrack_scanner.blend", "LoanTrackRoot")

    # EXACT 1:1 origin matching Three.js UnifiedProjectStage.tsx (0, 0, 0)
    parity.location = (0.0, 0.0, 0.0)
    loantrack.location = (0.0, 0.0, 0.0)

    gantry_obj = bpy.data.objects.get("SCAN_Gantry")
    gantry_base_y = gantry_obj.location.y if gantry_obj else 0.0
    gantry_parts = [
        o for o in loantrack.children_recursive
        if o.name in ("SCAN_Gantry", "SCAN_Arm_L", "SCAN_Arm_R", "SCAN_Beam", "SCAN_Bridge")
    ]
    gantry_part_base_y = {o.name: o.location.y for o in gantry_parts}

    # Soft studio lighting balanced to match Three.js PBR brightness
    key = add_area("Key", (-3.2, -4.2, 6.2), (0, 0, 0.2), 500, 4.6, (0.97, 0.98, 1.0))
    add_area("Rim", (4.5, 3.0, 4.4), (0, 0, 0.2), 420, 3.8, (0.76, 0.88, 1.0))
    add_area("SoftVerm", (0.2, -2.4, 1.6), (0, 0, 0.2), 55, 2.2, (1.0, 0.16, 0.06))

    # Exact vFov=34° @ 16:9 (36mm sensor width -> 20.25mm height -> lens = 33.1mm)
    cam_data = bpy.data.cameras.new("Cam")
    cam_data.sensor_fit = "HORIZONTAL"
    cam_data.sensor_width = 36.0
    cam_data.lens = 33.1
    cam = bpy.data.objects.new("Cam", cam_data)
    bpy.context.collection.objects.link(cam)
    bpy.context.scene.camera = cam

    # Exact world coordinates of the two red highlight boxes (measured from .blend bound boxes):
    # ParityX FRAME_Bar_0..3: x=[0.48,2.22] y=[-0.10,0.42] z=[0.34,0.58] -> center (1.35, 0.16, 0.46), width=1.74
    # LoanTrack TOTAL DISBURSED AMOUNT: x=[0.00,1.12] y=[-0.77,-0.39] z=0.05 -> center (0.56, -0.58, 0.05), width=1.12
    p_start_loc = Vector((0.0, -4.80, 3.45))
    p_start_tgt = Vector((0.0, 0.0, 0.22))
    p_cut_tgt = Vector((1.35, 0.16, 0.46))
    p_cut_loc = Vector((1.35, -0.62, 2.28))

    l_cut_tgt = Vector((0.48, -0.58, 0.05))
    l_cut_loc = Vector((0.48, -1.24, 1.48))
    l_end_loc = Vector((0.0, -5.10, 3.20))
    l_end_tgt = Vector((0.0, 0.0, 0.28))

    total = 60  # 2.0s @ 30 FPS
    for f in range(total):
        u = f / float(total - 1)
        show_loan = u >= 0.5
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

        key.data.energy = 460 if show_loan else 500

        if u < 0.5:
            k = ease_in_push(u / 0.5)
            cam_loc = p_start_loc.lerp(p_cut_loc, k)
            target = p_start_tgt.lerp(p_cut_tgt, k)
            cam_data.lens = 33.1 + k * 14.0
        else:
            k = ease_out_pull((u - 0.5) / 0.5)
            g_offset = 1.95 * (1.0 - k)
            if gantry_obj and gantry_obj.parent == loantrack:
                gantry_obj.location.y = gantry_base_y + g_offset
            else:
                for o in gantry_parts:
                    if o.parent == loantrack:
                        o.location.y = gantry_part_base_y[o.name] + g_offset
            cam_loc = l_cut_loc.lerp(l_end_loc, k)
            target = l_cut_tgt.lerp(l_end_tgt, k)
            cam_data.lens = 47.1 - k * 14.0

        cam.location = cam_loc
        cam.rotation_euler = (target - cam.location).to_track_quat("-Z", "Y").to_euler()

        bpy.context.scene.render.filepath = os.path.join(OUT_DIR, f"frame_{f:04d}.png")
        bpy.ops.render.render(write_still=True)

    print(f"DONE {total} v4 ({MODE}: {WIDTH}x{HEIGHT} @ {SAMPLES}spp) frames -> {OUT_DIR}")


if __name__ == "__main__":
    main()
