import math
import os
import bpy
from mathutils import Vector

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
SOURCE_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, "..", "source"))
OUT_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, "..", "renders", "bridge_parityx_loantrack_v2"))
os.makedirs(OUT_DIR, exist_ok=True)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def configure_cycles(samples=16, width=960, height=540):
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
    scene.cycles.adaptive_threshold = 0.03
    scene.cycles.use_denoising = True
    try:
        scene.cycles.denoiser = "OPTIX"
    except Exception:
        pass
    scene.render.resolution_x = width
    scene.render.resolution_y = height
    scene.render.fps = 24
    scene.render.image_settings.file_format = "PNG"
    scene.view_settings.view_transform = "AgX"
    try:
        scene.view_settings.look = "AgX - Medium High Contrast"
    except Exception:
        pass
    scene.view_settings.exposure = -0.25

    world = bpy.data.worlds.new("DocWorld")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    bg.inputs["Color"].default_value = (0.012, 0.014, 0.018, 1.0)
    bg.inputs["Strength"].default_value = 0.65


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


def smoothstep(t):
    t = max(0.0, min(1.0, t))
    return t * t * (3.0 - 2.0 * t)


def ease_in_out_cubic(t):
    t = max(0.0, min(1.0, t))
    return 4 * t * t * t if t < 0.5 else 1 - pow(-2 * t + 2, 3) / 2


def main():
    clear_scene()
    configure_cycles(samples=16, width=960, height=540)

    parity = append_blend("parityx_docs.blend", "ParityXRoot")
    loantrack = append_blend("loantrack_scanner.blend", "LoanTrackRoot")

    # Align the outgoing ParityX right document directly onto the LoanTrack invoice axis
    parity.location = (-1.15, 0.0, 0.0)
    loantrack.location = (0.0, 0.0, 0.0)

    add_area("Key", (-3.2, -4.2, 6.2), (0, 0, 0.2), 920, 4.4, (0.97, 0.98, 1.0))
    add_area("Rim", (4.5, 3.0, 4.4), (0, 0, 0.2), 680, 3.6, (0.76, 0.88, 1.0))
    add_area("SoftVerm", (0.2, -2.4, 1.6), (0, 0, 0.2), 90, 2.0, (1.0, 0.16, 0.06))

    cam_data = bpy.data.cameras.new("Cam")
    cam_data.lens = 40
    cam = bpy.data.objects.new("Cam", cam_data)
    bpy.context.collection.objects.link(cam)
    bpy.context.scene.camera = cam

    total = 48  # 2.0s @ 24 FPS
    for f in range(total):
        u = f / float(total - 1)
        # Switch cleanly at exact macro document-fill midpoint (u = 0.5)
        show_loan = u >= 0.5
        parity.hide_render = show_loan
        for ch in parity.children_recursive:
            ch.hide_render = show_loan
        loantrack.hide_render = not show_loan
        for ch in loantrack.children_recursive:
            ch.hide_render = not show_loan

        if u < 0.5:
            # 0.0 -> 1.0s: Smooth motivated push straight down into the ParityX document surface until paper fills viewport
            k = ease_in_out_cubic(u / 0.5)
            cam_loc = Vector((
                -0.35 * (1 - k),
                -4.8 * (1 - k) - 0.55 * k,
                3.45 * (1 - k) + 1.82 * k,
            ))
            target = Vector((0.0, 0.0, 0.22 * (1 - k) + 0.08 * k))
            cam_data.lens = 38 + k * 14
        else:
            # 1.0 -> 2.0s: Exact matched macro release pulling back to reveal the LoanTrack optical scanner emerging around invoice
            k = ease_in_out_cubic((u - 0.5) / 0.5)
            cam_loc = Vector((
                0.28 * k,
                -0.55 * (1 - k) - 5.1 * k,
                1.82 * (1 - k) + 3.2 * k,
            ))
            target = Vector((0.0, 0.0, 0.08 * (1 - k) + 0.30 * k))
            cam_data.lens = 52 - k * 14

        cam.location = cam_loc
        cam.rotation_euler = (target - cam.location).to_track_quat("-Z", "Y").to_euler()

        bpy.context.scene.render.filepath = os.path.join(OUT_DIR, f"docbridge_{f:04d}.png")
        bpy.ops.render.render(write_still=True)

    # Encode playable 2.0s H.264 MP4 directly via Blender VSE FFmpeg
    scene = bpy.context.scene
    scene.sequence_editor_create()
    seq = scene.sequence_editor
    files = sorted(f for f in os.listdir(OUT_DIR) if f.startswith("docbridge_") and f.endswith(".png"))
    strip = seq.strips.new_image(
        name="DocBridge",
        filepath=os.path.join(OUT_DIR, files[0]),
        channel=1,
        frame_start=1,
    )
    for fn in files[1:]:
        strip.elements.append(fn)
    scene.frame_start = 1
    scene.frame_end = len(files)
    scene.render.image_settings.file_format = "FFMPEG"
    scene.render.ffmpeg.format = "MPEG4"
    scene.render.ffmpeg.codec = "H264"
    scene.render.ffmpeg.constant_rate_factor = "MEDIUM"
    scene.render.filepath = os.path.join(OUT_DIR, "parityx_to_loantrack_v2.mp4")
    bpy.ops.render.render(animation=True)
    print(f"DONE MP4 -> {scene.render.filepath}")


if __name__ == "__main__":
    main()
