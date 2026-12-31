import math
import os
import bpy
from mathutils import Vector

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
SOURCE_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, "..", "source"))
OUT_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, "..", "renders", "bridge_parityx_loantrack"))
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
    scene.render.image_settings.file_format = "PNG"
    scene.view_settings.view_transform = "AgX"
    try:
        scene.view_settings.look = "AgX - Medium High Contrast"
    except Exception:
        pass
    scene.view_settings.exposure = -0.15

    world = bpy.data.worlds.new("BridgeWorld")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    bg.inputs["Color"].default_value = (0.008, 0.010, 0.014, 1.0)
    bg.inputs["Strength"].default_value = 0.55


def append_blend(filename, root_name):
    path = os.path.join(SOURCE_DIR, filename)
    root = bpy.data.objects.new(root_name, None)
    bpy.context.collection.objects.link(root)
    if not os.path.exists(path):
        print(f"WARN: Missing {path}")
        return root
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


def main():
    clear_scene()
    configure_cycles(samples=16, width=960, height=540)

    parity = append_blend("parityx_docs.blend", "ParityXRoot")
    loantrack = append_blend("loantrack_scanner.blend", "LoanTrackRoot")

    # Place both real assets along the same studio axis; switch cleanly behind physical foreground occlusion wipe
    parity.location = (0, 0, 0)
    loantrack.location = (0, 0, 0)

    # Physical foreground graphite occlusion wiper (document/scanner edge slicing past the lens)
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, -1.6, 1.2))
    wiper = bpy.context.active_object
    wiper.name = "OcclusionWiper"
    wiper.scale = (2.6, 0.08, 3.8)
    mat_w = bpy.data.materials.new("WiperGraphite")
    mat_w.use_nodes = True
    bsdf = mat_w.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (0.04, 0.045, 0.055, 1.0)
    bsdf.inputs["Metallic"].default_value = 0.85
    bsdf.inputs["Roughness"].default_value = 0.25
    wiper.data.materials.append(mat_w)

    # Subtle vermilion edge strip along leading edge of wiper
    bpy.ops.mesh.primitive_cube_add(size=1, location=(-1.32, 0.0, 0.0))
    edge = bpy.context.active_object
    edge.scale = (0.035, 1.2, 1.02)
    mat_e = bpy.data.materials.new("WiperVermilion")
    mat_e.use_nodes = True
    eb = mat_e.node_tree.nodes.get("Principled BSDF")
    eb.inputs["Base Color"].default_value = (0.95, 0.02, 0.005, 1.0)
    eb.inputs["Emission Color"].default_value = (0.95, 0.02, 0.005, 1.0)
    eb.inputs["Emission Strength"].default_value = 1.6
    edge.data.materials.append(mat_e)
    edge.parent = wiper

    add_area("Key", (-3.8, -4.5, 5.8), (0, 0, 0.5), 950, 3.8, (0.96, 0.97, 1.0))
    add_area("Rim", (4.5, 3.2, 4.2), (0, 0, 0.5), 750, 3.2, (0.72, 0.86, 1.0))
    add_area("Verm", (0.2, -2.5, 1.2), (0, 0, 0.4), 160, 1.8, (1.0, 0.14, 0.05))

    cam_data = bpy.data.cameras.new("BridgeCam")
    cam_data.lens = 38
    cam = bpy.data.objects.new("BridgeCam", cam_data)
    bpy.context.collection.objects.link(cam)
    bpy.context.scene.camera = cam

    total = 48  # 2.0s @ 24 FPS
    for f in range(total):
        u = f / float(total - 1)
        # Swap scenes invisibly at exact peak occlusion (u = 0.5)
        show_loan = u >= 0.5
        parity.hide_render = show_loan
        for ch in parity.children_recursive:
            ch.hide_render = show_loan
        loantrack.hide_render = not show_loan
        for ch in loantrack.children_recursive:
            ch.hide_render = not show_loan

        # Camera continuous tracking motion (no abrupt reversal!)
        cx = -0.8 + u * 1.6
        cy = -5.4 + math.sin(u * math.pi) * 1.35
        cz = 3.25 - smoothstep(u) * 0.55
        cam.location = Vector((cx, cy, cz))
        target = Vector((0, 0, 0.35))
        cam.rotation_euler = (target - cam.location).to_track_quat("-Z", "Y").to_euler()

        # Foreground occlusion wiper passes cleanly right across the lens during u in [0.28..0.72]
        w_t = smoothstep((u - 0.26) / 0.48)
        forward = (target - cam.location).normalized()
        right = forward.cross(Vector((0, 0, 1))).normalized()
        wiper_x = (1.0 - w_t * 2.0) * 3.8  # +3.8 -> 0 (full occlusion at u=0.5) -> -3.8
        wiper.location = cam.location + forward * 1.15 + right * wiper_x
        wiper.rotation_euler = cam.rotation_euler

        bpy.context.scene.render.filepath = os.path.join(OUT_DIR, f"bridge_{f:04d}.png")
        bpy.ops.render.render(write_still=True)

    print(f"DONE {total} frames -> {OUT_DIR}")


if __name__ == "__main__":
    main()
