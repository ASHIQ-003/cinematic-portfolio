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
    WIDTH, HEIGHT, SAMPLES = 1920, 1080, 28
    OUT_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, "..", "renders", "bridge_turbofan_readlips_v1_1080p"))
else:
    WIDTH, HEIGHT, SAMPLES = 960, 540, 16
    OUT_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, "..", "renders", "bridge_turbofan_readlips_v1_proof"))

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

    world = bpy.data.worlds.new("TurboLipsWorld")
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

    # Load authentic Blender assets
    turbo = append_blend("turbofan_guard.blend", "TurboRoot")
    # Rotate intake (+Z in .blend) directly toward camera (-Y)
    turbo.rotation_euler = (math.pi * 0.5, 0.0, 0.0)
    turbo.location = (0.0, 0.0, 0.0)

    head = append_blend("readlips_head.blend", "HeadRoot")
    head.location = (0.0, 0.0, 0.0)
    # Flush depsgraph so child matrix_world values are accurate before reading exact lip landmark centers
    bpy.context.view_layer.update()

    # Gather exact 16 lip landmark coordinates from readlips_head.blend
    lip_targets = []
    lip_center = Vector((0.0, -0.95, -0.34))
    for i in range(16):
        nm = f"LM_Lip_{i:02d}"
        o = bpy.data.objects.get(nm)
        if o:
            bb = [o.matrix_world @ Vector(b) for b in o.bound_box]
            c = sum(bb, Vector((0, 0, 0))) / 8.0
            lip_targets.append(c)
        else:
            ang = 2.0 * math.pi * i / 16.0
            lip_targets.append(Vector((math.cos(ang) * 0.25, -0.95, -0.34 + math.sin(ang) * 0.095)))

    # Collect lower lip mesh, landmark face dots, built-in lip dots & ROI frame so ONLY the 16 morphing beacons exist until lock
    lip_lower = bpy.data.objects.get("LIP_Lower")
    lip_lower_base_z = lip_lower.location.z if lip_lower else -0.38
    face_lms = [o for o in head.children_recursive if o.name.startswith("LM_Face_")]
    builtin_lip_lms = [o for o in head.children_recursive if o.name.startswith("LM_Lip_")]
    roi_bars = [o for o in head.children_recursive if o.name.startswith("ROI_Bar_")]

    # Build 16 persistent geometric tracking beacons (shared physical objects across the ENTIRE transition!)
    beacon_mat_v, beacon_em_v = make_emissive_mat("BeaconVerm", (1.0, 0.20, 0.08), 8.0)
    beacon_mat_c, beacon_em_c = make_emissive_mat("BeaconCyan", (0.28, 0.85, 1.0), 7.5)
    link_mat, link_em = make_emissive_mat("ContourLink", (1.0, 0.30, 0.14), 4.5)

    beacons = []
    for i in range(16):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=10, radius=0.028, location=(0, 0, 0))
        sp = bpy.context.active_object
        sp.name = f"TrackBeacon_{i:02d}"
        sp.data.materials.append(beacon_mat_v if i % 4 == 0 else beacon_mat_c)
        beacons.append(sp)

    # Create thin closed contour curve linking the exact 16 tracking points in sequence
    curve_data = bpy.data.curves.new("ContourCurve", type="CURVE")
    curve_data.dimensions = "3D"
    curve_data.bevel_depth = 0.0065
    curve_data.bevel_resolution = 3
    spline = curve_data.splines.new("POLY")
    spline.points.add(15)
    spline.use_cyclic_u = True
    curve_obj = bpy.data.objects.new("ContourObj", curve_data)
    bpy.context.collection.objects.link(curve_obj)
    curve_obj.data.materials.append(link_mat)

    # Studio lighting matching Three.js dark mechanical aesthetic
    key_t = add_area("KeyTurbo", (-3.2, -5.2, 3.6), (0, -0.5, 0), 540, 4.0, (0.94, 0.97, 1.0))
    rim_v = add_area("RimVerm", (3.6, -1.8, 2.2), (0, 0, 0), 280, 2.8, (1.0, 0.22, 0.09))
    rim_c = add_area("RimCyan", (-3.8, 1.5, 1.8), (0, 0, 0), 260, 3.2, (0.34, 0.78, 1.0))

    cam_data = bpy.data.cameras.new("Cam")
    cam_data.sensor_fit = "HORIZONTAL"
    cam_data.sensor_width = 36.0
    cam_data.lens = 33.1  # vFov=34° @ 16:9 matching WebGL
    cam = bpy.data.objects.new("Cam", cam_data)
    bpy.context.collection.objects.link(cam)
    bpy.context.scene.camera = cam

    total = 90  # 3.0s @ 30 FPS
    fan_radius = 1.05
    fan_y = -1.19

    for f in range(total):
        sec = f / 30.0  # 0.0 .. 2.967s

        # Phase weights
        # 0.0-0.6s: approach rotating turbofan
        # 0.6-1.2s: blade tips ignite into tracking landmarks; rotor locks
        # 1.2-1.8s: circular ring geometrically morphs into lip ellipse
        # 1.8-2.5s: pull back revealing graphite head sculpture behind same beacons
        # 2.5-3.0s: subtle lip articulation + speech ROI glow
        ignite = smoothstep(0.45, 1.05, sec)
        morph = smoothstep(1.12, 1.88, sec)
        head_reveal = smoothstep(1.62, 2.15, sec)
        speak = smoothstep(2.40, 2.95, sec)

        # Hide/recede turbine cleanly once beacons detach and head takes over (zero mid-frame pop!)
        show_turbo = sec < 1.55
        turbo.hide_render = not show_turbo
        for ch in turbo.children_recursive:
            ch.hide_render = not show_turbo
        if show_turbo:
            # Smooth axial spin that gently decelerates into landmark lock
            spin = sec * 1.15 * (1.0 - smoothstep(0.55, 1.25, sec) * 0.85)
            turbo.rotation_euler = (math.pi * 0.5, spin, 0.0)
            # Gently recede slightly into depth as landmarks detach
            recede = smoothstep(1.05, 1.55, sec) * 2.4
            turbo.location = (0.0, recede, 0.0)
            key_t.data.energy = 540 * (1.0 - smoothstep(1.15, 1.55, sec) * 0.82)
        else:
            key_t.data.energy = 380 * smoothstep(1.58, 2.25, sec) + 40

        show_head = sec >= 1.72
        head.hide_render = not show_head
        for ch in head.children_recursive:
            if not show_head:
                ch.hide_render = True
            elif ch in face_lms:
                ch.hide_render = sec < 2.22
            elif ch in builtin_lip_lms:
                # Never show duplicate static lip dots while the 16 morphing beacons are in flight
                ch.hide_render = True
            elif ch in roi_bars:
                ch.hide_render = sec < 1.98
            else:
                ch.hide_render = False
        if show_head:
            # Head subtly slides forward into exact (0,0,0) as camera pulls back
            head.location = (0.0, (1.0 - head_reveal) * 0.65, 0.0)
            if lip_lower:
                mouth_open = math.sin(speak * math.pi * 1.6) * 0.042 if speak > 0 else 0.0
                lip_lower.location.z = lip_lower_base_z - max(0.0, mouth_open)

        # Update lighting hue across Mechanical -> Human transition
        rim_v.data.energy = 280 * (1.0 - morph * 0.25) + speak * 60
        rim_c.data.energy = 260 + morph * 90

        # Update ALL 16 persistent tracking beacons (circle on blade tips -> exact lip ellipse!)
        beacon_em_v.inputs["Strength"].default_value = 0.5 + ignite * 9.0
        beacon_em_c.inputs["Strength"].default_value = 0.4 + ignite * 7.8
        link_em.inputs["Strength"].default_value = smoothstep(0.68, 1.18, sec) * 5.2

        mouth_dy = math.sin(speak * math.pi * 1.6) * 0.042 if speak > 0 else 0.0
        for i, sp in enumerate(beacons):
            ang = 2.0 * math.pi * i / 16.0
            rot_ang = ang + (sec * 1.15 * (1.0 - smoothstep(0.55, 1.25, sec) * 0.85)) * (1.0 - morph)
            src = Vector((math.cos(rot_ang) * fan_radius, fan_y, math.sin(rot_ang) * fan_radius))
            dst = lip_targets[i].copy()
            # Apply subtle lower-lip speech opening during final beat
            if i >= 9:
                dst.z -= max(0.0, mouth_dy)
            pos = src.lerp(dst, morph)
            sp.location = pos
            # Scale down smoothly from blade-tip beacon to exact lip landmark dot
            s = (0.35 + ignite * 0.95) * (1.0 - morph * 0.48)
            sp.scale = (s, s, s)
            sp.hide_render = sec < 0.28
            spline.points[i].co = (pos.x, pos.y, pos.z, 1.0)

        curve_obj.hide_render = sec < 0.65

        # Camera choreography (continuous axial approach -> morph lock -> pullback revealing head)
        if sec < 1.2:
            k = smoothstep(0.0, 1.2, sec)
            cam_loc = Vector((0.0, -5.8 * (1 - k) - 3.95 * k, 0.35 * (1 - k) + 0.04 * k))
            target = Vector((0.0, -0.5, 0.0))
            cam_data.lens = 33.1 + k * 6.0
        elif sec < 1.8:
            k = smoothstep(1.2, 1.8, sec)
            cam_loc = Vector((0.0, -3.95 * (1 - k) - 2.35 * k, 0.04 * (1 - k) - 0.30 * k))
            target = Vector((0.0, -0.5 * (1 - k) - 0.95 * k, -0.34 * k))
            cam_data.lens = 39.1 + k * 4.0
        else:
            k = smoothstep(1.8, 3.0, sec)
            cam_loc = Vector((0.0, -2.35 * (1 - k) - 4.45 * k, -0.30 * (1 - k) + 0.08 * k))
            target = Vector((0.0, -0.95 * (1 - k) - 0.15 * k, -0.34 * (1 - k) - 0.08 * k))
            cam_data.lens = 43.1 - k * 10.0  # settles exactly at 33.1mm (vFov=34°)

        cam.location = cam_loc
        cam.rotation_euler = (target - cam.location).to_track_quat("-Z", "Y").to_euler()

        bpy.context.scene.render.filepath = os.path.join(OUT_DIR, f"frame_{f:04d}.png")
        bpy.ops.render.render(write_still=True)

    print(f"DONE {total} turbofan->readlips v1 ({MODE}: {WIDTH}x{HEIGHT} @ {SAMPLES}spp) -> {OUT_DIR}")


if __name__ == "__main__":
    main()
