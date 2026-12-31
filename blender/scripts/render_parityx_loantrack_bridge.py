import math
import os
import bpy
from mathutils import Vector

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
SOURCE_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, "..", "source"))
OUT_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, "..", "renders", "bridge_parityx_loantrack_prod"))
os.makedirs(OUT_DIR, exist_ok=True)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def configure_cycles(samples=32, width=1920, height=1080):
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
    scene.view_settings.exposure = -0.36

    world = bpy.data.worlds.new("DocWorldProd")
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


def reduce_ocr_layer_opacity(loantrack_root):
    # Prevent milky washed-out macro frame when camera sits close to LoanTrack invoice
    for obj in loantrack_root.children_recursive:
        if obj.type != "MESH":
            continue
        if "layer" in obj.name.lower() or "ocr" in obj.name.lower() or "glass" in obj.name.lower():
            for slot in obj.material_slots:
                mat = slot.material
                if not mat or not mat.use_nodes:
                    continue
                bsdf = mat.node_tree.nodes.get("Principled BSDF")
                if not bsdf:
                    continue
                if "Alpha" in bsdf.inputs:
                    bsdf.inputs["Alpha"].default_value = min(bsdf.inputs["Alpha"].default_value, 0.22)
                if "Roughness" in bsdf.inputs:
                    bsdf.inputs["Roughness"].default_value = max(bsdf.inputs["Roughness"].default_value, 0.12)


def main():
    clear_scene()
    configure_cycles(samples=32, width=1920, height=1080)

    parity = append_blend("parityx_docs.blend", "ParityXRoot")
    loantrack = append_blend("loantrack_scanner.blend", "LoanTrackRoot")
    reduce_ocr_layer_opacity(loantrack)

    # Align ParityX highlighted Equation 3.2 red region precisely with LoanTrack red total/highlight region
    parity.location = (-1.15, 0.0, 0.0)
    loantrack.location = (0.0, -0.26, 0.0)

    key = add_area("Key", (-3.2, -4.2, 6.2), (0, 0, 0.2), 780, 4.4, (0.97, 0.98, 1.0))
    add_area("Rim", (4.5, 3.0, 4.4), (0, 0, 0.2), 620, 3.6, (0.76, 0.88, 1.0))
    add_area("SoftVerm", (0.2, -2.4, 1.6), (0, 0, 0.2), 85, 2.0, (1.0, 0.16, 0.06))

    cam_data = bpy.data.cameras.new("Cam")
    cam_data.lens = 40
    cam = bpy.data.objects.new("Cam", cam_data)
    bpy.context.collection.objects.link(cam)
    bpy.context.scene.camera = cam

    total = 60  # 2.0s @ native 30 FPS
    for f in range(total):
        out_path = os.path.join(OUT_DIR, f"frame_{f:04d}.png")
        if os.path.exists(out_path):
            continue
        u = f / float(total - 1)
        show_loan = u >= 0.5
        parity.hide_render = show_loan
        for ch in parity.children_recursive:
            ch.hide_render = show_loan
        loantrack.hide_render = not show_loan
        for ch in loantrack.children_recursive:
            ch.hide_render = not show_loan

        # Slight exposure rebalance on LoanTrack macro half so dark ink & red box stay crisp
        key.data.energy = 680 if show_loan else 780

        if u < 0.5:
            k = ease_in_out_cubic(u / 0.5)
            cam_loc = Vector((
                -0.35 * (1 - k),
                -4.8 * (1 - k) - 0.52 * k,
                3.45 * (1 - k) + 1.88 * k,
            ))
            target = Vector((0.0, 0.0, 0.22 * (1 - k) + 0.08 * k))
            cam_data.lens = 38 + k * 14
        else:
            k = ease_in_out_cubic((u - 0.5) / 0.5)
            cam_loc = Vector((
                0.28 * k,
                -0.52 * (1 - k) - 5.1 * k,
                1.88 * (1 - k) + 3.2 * k,
            ))
            target = Vector((0.0, 0.0, 0.08 * (1 - k) + 0.30 * k))
            cam_data.lens = 52 - k * 14

        cam.location = cam_loc
        cam.rotation_euler = (target - cam.location).to_track_quat("-Z", "Y").to_euler()

        bpy.context.scene.render.filepath = out_path
        bpy.ops.render.render(write_still=True)

    print(f"DONE {total} 1080p frames -> {OUT_DIR}")


if __name__ == "__main__":
    main()
