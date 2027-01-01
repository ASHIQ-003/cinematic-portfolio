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
    OUT_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, "..", "renders", "bridge_loantrack_turbofan_v1_1080p"))
else:
    WIDTH, HEIGHT, SAMPLES = 960, 540, 16
    OUT_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, "..", "renders", "bridge_loantrack_turbofan_v1_proof"))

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

    world = bpy.data.worlds.new("LoanTurboWorld")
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
    loantrack = append_blend("loantrack_scanner.blend", "LoanTrackRoot")
    loantrack.location = (0.0, 0.0, 0.0)

    turbo = append_blend("turbofan_guard.blend", "TurboRoot")
    turbo.rotation_euler = (math.pi * 0.5, 0.0, 0.0)
    turbo.location = (0.0, 0.0, 0.0)
    bpy.context.view_layer.update()

    # Persistent optical scan laser plane (document OCR scanner beam -> turbine blade-inspection plane!)
    laser_mat, laser_em = make_emissive_mat("ScanLaserMat", (0.24, 0.80, 0.96), 4.6)
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0.0, 0.0, 0.62))
    laser_bar = bpy.context.active_object
    laser_bar.name = "PersistentScanBeam"
    laser_bar.scale = (2.8, 0.025, 0.025)
    laser_bar.data.materials.append(laser_mat)

    # Subtle razor-thin translucent inspection sheet trailing the laser bar
    sheet_mat, sheet_em = make_emissive_mat("ScanSheetMat", (0.94, 0.24, 0.08), 0.75)
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0.0, 0.0, 0.62))
    laser_sheet = bpy.context.active_object
    laser_sheet.name = "ScanPlaneSheet"
    laser_sheet.scale = (2.8, 0.14, 0.004)
    laser_sheet.data.materials.append(sheet_mat)

    # Studio lighting balanced across document scanner -> titanium turbine
    key = add_area("Key", (-3.2, -4.6, 5.2), (0, 0, 0.2), 500, 4.4, (0.95, 0.97, 1.0))
    rim_v = add_area("RimVerm", (3.8, -1.6, 2.4), (0, 0, 0), 220, 3.0, (1.0, 0.22, 0.08))
    rim_c = add_area("RimCyan", (-3.8, 2.0, 2.2), (0, 0, 0), 260, 3.4, (0.30, 0.78, 1.0))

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
        # 0.0-0.9s: Camera dives low onto LoanTrack optical flatbed scanner bar sweeping invoice
        # 0.9-1.8s: Scanner bar lifts & locks horizontally across frame center while turbine intake emerges behind it
        # 1.8-3.0s: Horizontal inspection laser slices vertically across rotating titanium fan blades, pulling back to Turbofan hero!
        lift = smoothstep(0.78, 1.68, sec)
        turbo_in = smoothstep(1.12, 1.88, sec)
        scan_sweep = smoothstep(1.72, 2.75, sec)

        show_loan = sec < 1.52
        loantrack.hide_render = not show_loan
        for ch in loantrack.children_recursive:
            ch.hide_render = not show_loan
        if show_loan:
            loantrack.location = (0.0, smoothstep(0.95, 1.52, sec) * 2.2, -smoothstep(0.95, 1.52, sec) * 1.1)

        show_turbo = sec >= 1.12
        turbo.hide_render = not show_turbo
        for ch in turbo.children_recursive:
            ch.hide_render = not show_turbo
        if show_turbo:
            turbo.location = (0.0, (1.0 - turbo_in) * 2.0, 0.0)
            turbo.rotation_euler = (math.pi * 0.5, sec * 0.95, 0.0)

        # Persistent horizontal scan laser (optical bar -> vertical blade-inspection sweep across fan face!)
        beam_y = -0.35 * (1.0 - lift) - 1.32 * lift
        beam_z = (0.62 * (1.0 - lift)) + (1.05 - scan_sweep * 2.10) * lift
        laser_bar.location = (0.0, beam_y, beam_z)
        laser_sheet.location = (0.0, beam_y, beam_z)
        laser_bar.scale = (2.8 - scan_sweep * 0.4, 0.022, 0.022)
        laser_sheet.scale = (2.8 - scan_sweep * 0.4, 0.14 * (1.0 - smoothstep(2.6, 3.0, sec)), 0.004)
        # Shift beam hue smoothly from cool OCR cyan -> aerospace inspection vermilion
        laser_em.inputs["Strength"].default_value = (4.6 * (1.0 - smoothstep(2.65, 3.0, sec)))
        sheet_em.inputs["Strength"].default_value = (0.75 * (1.0 - smoothstep(2.55, 3.0, sec)))
        laser_bar.hide_render = sec > 2.95
        laser_sheet.hide_render = sec > 2.92

        key.data.energy = 500
        rim_v.data.energy = 220 + turbo_in * 140
        rim_c.data.energy = 260

        # Camera arc: LoanTrack flatbed -> horizontal laser plane lock -> dramatic Turbofan intake reveal
        if sec < 1.0:
            k = smoothstep(0.0, 1.0, sec)
            cam_loc = Vector((0.0, -5.10 * (1 - k) - 3.35 * k, 3.20 * (1 - k) + 0.95 * k))
            target = Vector((0.0, 0.0, 0.28 * (1 - k) + 0.58 * k))
        elif sec < 1.85:
            k = smoothstep(1.0, 1.85, sec)
            cam_loc = Vector((0.0, -3.35 * (1 - k) - 4.05 * k, 0.95 * (1 - k) + 0.20 * k))
            target = Vector((0.0, -0.5 * k, 0.58 * (1 - k) + 0.05 * k))
        else:
            k = smoothstep(1.85, 3.0, sec)
            cam_loc = Vector((0.0, -4.05 * (1 - k) - 5.80 * k, 0.20 * (1 - k) + 0.35 * k))
            target = Vector((0.0, -0.5, 0.05 * (1 - k)))

        cam.location = cam_loc
        cam.rotation_euler = (target - cam.location).to_track_quat("-Z", "Y").to_euler()

        bpy.context.scene.render.filepath = os.path.join(OUT_DIR, f"frame_{f:04d}.png")
        bpy.ops.render.render(write_still=True)

    print(f"DONE {total} loantrack->turbofan v1 ({MODE}: {WIDTH}x{HEIGHT} @ {SAMPLES}spp) -> {OUT_DIR}")


if __name__ == "__main__":
    main()
