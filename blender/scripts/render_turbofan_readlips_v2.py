import math
import os
import sys
import bpy
import bmesh
from mathutils import Vector

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
SOURCE_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, "..", "source"))

MODE = "proof"
for i, arg in enumerate(sys.argv):
    if arg == "--res" and i + 1 < len(sys.argv):
        MODE = sys.argv[i + 1].lower()

if MODE == "prod":
    WIDTH, HEIGHT, SAMPLES = 1920, 1080, 28
    OUT_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, "..", "renders", "bridge_turbofan_readlips_v2_1080p"))
else:
    WIDTH, HEIGHT, SAMPLES = 960, 540, 16
    OUT_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, "..", "renders", "bridge_turbofan_readlips_v2_proof"))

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

    world = bpy.data.worlds.new("TurboLipsV2World")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    bg.inputs["Color"].default_value = (0.0014, 0.0015, 0.0022, 1.0)
    bg.inputs["Strength"].default_value = 0.28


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


def make_lip_graphite_mat(name):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (0.09, 0.095, 0.11, 1.0)
    bsdf.inputs["Metallic"].default_value = 0.35
    bsdf.inputs["Roughness"].default_value = 0.28
    try:
        bsdf.inputs["Coat Weight"].default_value = 0.45
        bsdf.inputs["Coat Roughness"].default_value = 0.18
    except Exception:
        pass
    return mat


def build_sculpted_lip(name, is_upper, parent, mat):
    """Build an anatomically curved upper (subtle Cupid's bow) or fuller lower lip loft."""
    mesh = bpy.data.meshes.new(name + "_Mesh")
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.parent = parent
    obj.data.materials.append(mat)

    bm = bmesh.new()
    segs_u = 32  # horizontal sweep across mouth
    segs_v = 12  # cross-section roundness
    half_w = 0.225
    base_y = -0.905
    base_z = -0.322 if is_upper else -0.362

    rings = []
    for iu in range(segs_u + 1):
        u = (iu / float(segs_u)) * 2.0 - 1.0  # -1 .. +1
        x = u * half_w
        # Taper thickness cleanly into mouth corners
        taper = math.sqrt(max(0.0, 1.0 - u * u))
        if is_upper:
            # Subtle Cupid's bow arch in center + natural downward taper at corners
            bow = -0.011 * math.exp(-((u / 0.18) ** 2)) + 0.016 * math.exp(-(((abs(u) - 0.24) / 0.22) ** 2))
            cz = base_z + (bow - 0.022 * (u * u)) * (0.45 + 0.55 * taper)
            r_z = 0.008 + 0.028 * taper
            r_y = 0.010 + 0.036 * taper
            cy = base_y - 0.028 * (taper ** 1.2)
        else:
            # Fuller smooth lower lip curve
            cz = base_z - 0.014 * (taper ** 1.1) + 0.018 * (u * u)
            r_z = 0.008 + 0.033 * taper
            r_y = 0.010 + 0.040 * taper
            cy = base_y - 0.032 * (taper ** 1.2)

        ring = []
        for iv in range(segs_v):
            phi = 2.0 * math.pi * iv / segs_v
            vy = cy + math.cos(phi) * r_y
            vz = cz + math.sin(phi) * r_z
            ring.append(bm.verts.new((x, vy, vz)))
        rings.append(ring)

    bm.verts.ensure_lookup_table()
    for iu in range(segs_u):
        r0 = rings[iu]
        r1 = rings[iu + 1]
        for iv in range(segs_v):
            jn = (iv + 1) % segs_v
            bm.faces.new((r0[iv], r1[iv], r1[jn], r0[jn]))

    bm.to_mesh(mesh)
    bm.free()
    for poly in mesh.polygons:
        poly.use_smooth = True
    return obj


def build_precision_roi_brackets(parent, mat):
    """Build 4 ultra-thin machine-vision corner brackets framing the mouth ROI."""
    x0, x1 = -0.34, 0.34
    z0, z1 = -0.49, -0.19
    y_pos = -0.975
    arm = 0.068
    corners = [
        [(x0, y_pos, z1 - arm), (x0, y_pos, z1), (x0 + arm, y_pos, z1)],
        [(x1 - arm, y_pos, z1), (x1, y_pos, z1), (x1, y_pos, z1 - arm)],
        [(x1, y_pos, z0 + arm), (x1, y_pos, z0), (x1 - arm, y_pos, z0)],
        [(x0 + arm, y_pos, z0), (x0, y_pos, z0), (x0, y_pos, z0 + arm)],
    ]
    objs = []
    for idx, pts in enumerate(corners):
        cd = bpy.data.curves.new(f"RoiBracket_{idx}", type="CURVE")
        cd.dimensions = "3D"
        cd.bevel_depth = 0.0028  # hairline machine-vision reticle
        cd.bevel_resolution = 2
        sp = cd.splines.new("POLY")
        sp.points.add(len(pts) - 1)
        for pi, p in enumerate(pts):
            sp.points[pi].co = (p[0], p[1], p[2], 1.0)
        ob = bpy.data.objects.new(f"RoiBracketObj_{idx}", cd)
        bpy.context.collection.objects.link(ob)
        ob.parent = parent
        ob.data.materials.append(mat)
        objs.append(ob)
    return objs


def smoothstep(edge0, edge1, x):
    t = max(0.0, min(1.0, (x - edge0) / (edge1 - edge0)))
    return t * t * (3.0 - 2.0 * t)


def main():
    clear_scene()
    configure_cycles(samples=SAMPLES, width=WIDTH, height=HEIGHT)

    # Load authentic Blender assets
    turbo = append_blend("turbofan_guard.blend", "TurboRoot")
    turbo.rotation_euler = (math.pi * 0.5, 0.0, 0.0)
    turbo.location = (0.0, 0.0, 0.0)

    head = append_blend("readlips_head.blend", "HeadRoot")
    head.location = (0.0, 0.0, 0.0)
    bpy.context.view_layer.update()

    # Hide blocky legacy lips, built-in static lip dots, and chunky ROI bars
    legacy_hide = [
        o for o in head.children_recursive
        if o.name in ("LIP_Upper", "LIP_Lower")
        or o.name.startswith("LM_Lip_")
        or o.name.startswith("ROI_Bar_")
    ]
    face_lms = [o for o in head.children_recursive if o.name.startswith("LM_Face_")]

    # Add anatomically sculpted upper & lower lips matching graphite sculpture
    lip_mat = make_lip_graphite_mat("SculptedLipGraphite")
    upper_lip = build_sculpted_lip("Sculpted_Lip_Upper", True, head, lip_mat)
    lower_lip = build_sculpted_lip("Sculpted_Lip_Lower", False, head, lip_mat)
    lower_lip_base_z = lower_lip.location.z

    # Exact 16 lip contour landmark coordinates hugging the sculpted anatomical lips
    lip_targets = []
    for i in range(16):
        ang = 2.0 * math.pi * i / 16.0
        u = math.cos(ang)  # -1..+1
        is_up = math.sin(ang) >= 0.0
        x = u * 0.232
        taper = math.sqrt(max(0.0, 1.0 - u * u))
        if is_up:
            bow = -0.008 * math.exp(-((u / 0.20) ** 2)) + 0.015 * math.exp(-(((abs(u) - 0.26) / 0.24) ** 2))
            z = -0.322 + (bow + 0.044 * taper - 0.014 * u * u)
        else:
            z = -0.360 - (0.052 * taper - 0.014 * u * u)
        y = -0.946 - 0.022 * taper
        lip_targets.append(Vector((x, y, z)))

    # Refined precision machine-vision materials (deep restrained vermilion + cool steel cyan)
    beacon_mat_v, beacon_em_v = make_emissive_mat("PrecisionVerm", (0.92, 0.14, 0.04), 3.4)
    beacon_mat_c, beacon_em_c = make_emissive_mat("PrecisionCyan", (0.22, 0.72, 0.90), 2.8)
    link_mat, link_em = make_emissive_mat("HairlineLink", (0.88, 0.18, 0.06), 2.4)
    roi_mat, roi_em = make_emissive_mat("RoiVerm", (0.90, 0.14, 0.04), 2.8)

    # Hairline precision ROI corner brackets
    roi_brackets = build_precision_roi_brackets(head, roi_mat)

    # 16 precision tracking markers (diameter reduced ~50% -> radius 0.014)
    beacons = []
    for i in range(16):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=10, radius=0.014, location=(0, 0, 0))
        sp = bpy.context.active_object
        sp.name = f"TrackBeacon_{i:02d}"
        sp.data.materials.append(beacon_mat_v if i % 4 == 0 else beacon_mat_c)
        beacons.append(sp)

    # Hairline closed contour curve (thickness reduced ~60% -> bevel_depth 0.0026)
    curve_data = bpy.data.curves.new("ContourCurveV2", type="CURVE")
    curve_data.dimensions = "3D"
    curve_data.bevel_depth = 0.0026
    curve_data.bevel_resolution = 3
    spline = curve_data.splines.new("POLY")
    spline.points.add(15)
    spline.use_cyclic_u = True
    curve_obj = bpy.data.objects.new("ContourObjV2", curve_data)
    bpy.context.collection.objects.link(curve_obj)
    curve_obj.data.materials.append(link_mat)

    # Studio lighting: motivated transition so head sculpture carves smoothly out of shadow AS turbine recedes
    key_t = add_area("KeyTurbo", (-3.2, -5.2, 3.6), (0, -0.5, 0), 540, 4.0, (0.94, 0.97, 1.0))
    rim_v = add_area("RimVerm", (3.6, -1.8, 2.2), (0, 0, 0), 260, 2.8, (1.0, 0.20, 0.08))
    rim_c = add_area("RimCyan", (-3.8, 1.5, 1.8), (0, 0, 0), 240, 3.2, (0.34, 0.78, 1.0))
    head_key = add_area("HeadSculptKey", (-2.6, -3.6, 2.4), (0, -0.5, -0.1), 0, 3.0, (0.86, 0.92, 1.0))

    cam_data = bpy.data.cameras.new("Cam")
    cam_data.sensor_fit = "HORIZONTAL"
    cam_data.sensor_width = 36.0
    cam_data.lens = 33.1
    cam = bpy.data.objects.new("Cam", cam_data)
    bpy.context.collection.objects.link(cam)
    bpy.context.scene.camera = cam

    total = 90  # 3.0s @ 30 FPS
    fan_radius = 1.05
    fan_y = -1.19

    for f in range(total):
        sec = f / 30.0

        ignite = smoothstep(0.45, 1.05, sec)
        morph = smoothstep(1.08, 1.88, sec)
        head_reveal = smoothstep(1.20, 2.10, sec)
        speak = smoothstep(2.38, 2.95, sec)

        # Turbine recedes gradually while facial sculpture begins emerging from shadow (ZERO empty ring on black!)
        show_turbo = sec < 1.62
        turbo.hide_render = not show_turbo
        for ch in turbo.children_recursive:
            ch.hide_render = not show_turbo
        if show_turbo:
            spin = sec * 1.15 * (1.0 - smoothstep(0.55, 1.25, sec) * 0.85)
            turbo.rotation_euler = (math.pi * 0.5, spin, 0.0)
            recede = smoothstep(1.02, 1.62, sec) * 2.8
            turbo.location = (0.0, recede, 0.0)
            key_t.data.energy = 540 * (1.0 - smoothstep(1.08, 1.62, sec) * 0.92)
        else:
            key_t.data.energy = 0

        # Head sculpture emerges smoothly through motivated key/rim light right as turbine clears
        show_head = sec >= 1.22
        head.hide_render = not show_head
        for ch in head.children_recursive:
            if not show_head:
                ch.hide_render = True
            elif ch in legacy_hide:
                ch.hide_render = True
            elif ch in face_lms:
                ch.hide_render = sec < 2.18
            elif ch in roi_brackets:
                ch.hide_render = sec < 1.94
            else:
                ch.hide_render = False
        upper_lip.hide_render = not show_head
        lower_lip.hide_render = not show_head

        if show_head:
            head.location = (0.0, (1.0 - head_reveal) * 0.55, 0.0)
            head_key.data.energy = 260 * head_reveal
            mouth_open = math.sin(speak * math.pi * 1.6) * 0.036 if speak > 0 else 0.0
            lower_lip.location.z = lower_lip_base_z - max(0.0, mouth_open)
        else:
            head_key.data.energy = 0

        rim_v.data.energy = 260 * (1.0 - smoothstep(1.0, 1.45, sec) * 0.35) + head_reveal * 90
        rim_c.data.energy = 240 + head_reveal * 120

        # Restrained optical emissive values (no washed-out bloom)
        beacon_em_v.inputs["Strength"].default_value = 0.4 + ignite * 3.4
        beacon_em_c.inputs["Strength"].default_value = 0.3 + ignite * 2.8
        link_em.inputs["Strength"].default_value = smoothstep(0.68, 1.15, sec) * 2.4
        roi_em.inputs["Strength"].default_value = smoothstep(1.94, 2.28, sec) * 2.8

        mouth_dy = math.sin(speak * math.pi * 1.6) * 0.036 if speak > 0 else 0.0
        head_y_off = (1.0 - head_reveal) * 0.55 if show_head else 0.0
        for i, sp in enumerate(beacons):
            ang = 2.0 * math.pi * i / 16.0
            rot_ang = ang + (sec * 1.15 * (1.0 - smoothstep(0.55, 1.25, sec) * 0.85)) * (1.0 - morph)
            src = Vector((math.cos(rot_ang) * fan_radius, fan_y, math.sin(rot_ang) * fan_radius))
            dst = lip_targets[i].copy()
            dst.y += head_y_off
            if math.sin(ang) < 0.0:
                dst.z -= max(0.0, mouth_dy)
            pos = src.lerp(dst, morph)
            sp.location = pos
            s = (0.55 + ignite * 0.65) * (1.0 - morph * 0.32)
            sp.scale = (s, s, s)
            sp.hide_render = sec < 0.28
            spline.points[i].co = (pos.x, pos.y, pos.z, 1.0)

        curve_obj.hide_render = sec < 0.65

        # Camera choreography (exact approved 3.0s timing & 33.1mm WebGL boundary match)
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
            cam_data.lens = 43.1 - k * 10.0

        cam.location = cam_loc
        cam.rotation_euler = (target - cam.location).to_track_quat("-Z", "Y").to_euler()

        bpy.context.scene.render.filepath = os.path.join(OUT_DIR, f"frame_{f:04d}.png")
        bpy.ops.render.render(write_still=True)

    print(f"DONE {total} turbofan->readlips v2 ({MODE}: {WIDTH}x{HEIGHT} @ {SAMPLES}spp) -> {OUT_DIR}")


if __name__ == "__main__":
    main()
