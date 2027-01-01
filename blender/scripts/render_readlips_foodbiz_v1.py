import math
import os
import sys
import bpy
import bmesh
from mathutils import Vector

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
SOURCE_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, "..", "source"))
TEX_DIR = r"D:\ReadLipsProject\portfolio_renders\tmp\foodbiz_organ_v2_tex"

MODE = "proof"
for i, arg in enumerate(sys.argv):
    if arg == "--res" and i + 1 < len(sys.argv):
        MODE = sys.argv[i + 1].lower()

if MODE == "prod":
    WIDTH, HEIGHT, SAMPLES = 1920, 1080, 32
    OUT_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, "..", "renders", "bridge_readlips_foodbiz_v1_1080p"))
else:
    WIDTH, HEIGHT, SAMPLES = 960, 540, 16
    OUT_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, "..", "renders", "bridge_readlips_foodbiz_v1_proof"))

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
    scene.view_settings.exposure = -0.66

    world = bpy.data.worlds.new("LipsFoodWorld")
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


def make_image_mat(name, img_path, emit_strength=1.55, roughness=0.22):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = bpy.data.images.load(img_path)
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Emission Color"])
    bsdf.inputs["Emission Strength"].default_value = emit_strength
    bsdf.inputs["Roughness"].default_value = roughness
    return mat


def make_lip_graphite_mat(name):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (0.09, 0.095, 0.11, 1.0)
    bsdf.inputs["Metallic"].default_value = 0.35
    bsdf.inputs["Roughness"].default_value = 0.28
    return mat


def build_sculpted_lip(name, is_upper, parent, mat):
    mesh = bpy.data.meshes.new(name + "_Mesh")
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.parent = parent
    obj.data.materials.append(mat)
    bm = bmesh.new()
    segs_u, segs_v = 32, 12
    half_w, base_y = 0.225, -0.905
    base_z = -0.322 if is_upper else -0.362
    rings = []
    for iu in range(segs_u + 1):
        u = (iu / float(segs_u)) * 2.0 - 1.0
        x = u * half_w
        taper = math.sqrt(max(0.0, 1.0 - u * u))
        if is_upper:
            bow = -0.011 * math.exp(-((u / 0.18) ** 2)) + 0.016 * math.exp(-(((abs(u) - 0.24) / 0.22) ** 2))
            cz = base_z + (bow - 0.022 * (u * u)) * (0.45 + 0.55 * taper)
            r_z, r_y, cy = 0.008 + 0.028 * taper, 0.010 + 0.036 * taper, base_y - 0.028 * (taper ** 1.2)
        else:
            cz = base_z - 0.014 * (taper ** 1.1) + 0.018 * (u * u)
            r_z, r_y, cy = 0.008 + 0.033 * taper, 0.010 + 0.040 * taper, base_y - 0.032 * (taper ** 1.2)
        ring = [bm.verts.new((x, cy + math.cos(2 * math.pi * iv / segs_v) * r_y, cz + math.sin(2 * math.pi * iv / segs_v) * r_z)) for iv in range(segs_v)]
        rings.append(ring)
    bm.verts.ensure_lookup_table()
    for iu in range(segs_u):
        for iv in range(segs_v):
            jn = (iv + 1) % segs_v
            bm.faces.new((rings[iu][iv], rings[iu + 1][iv], rings[iu + 1][jn], rings[iu][jn]))
    bm.to_mesh(mesh)
    bm.free()
    for poly in mesh.polygons:
        poly.use_smooth = True
    return obj


def smoothstep(edge0, edge1, x):
    t = max(0.0, min(1.0, (x - edge0) / (edge1 - edge0)))
    return t * t * (3.0 - 2.0 * t)


def main():
    clear_scene()
    configure_cycles(samples=SAMPLES, width=WIDTH, height=HEIGHT)

    # Load authentic ReadLips head & FoodBiz kitchen
    head = append_blend("readlips_head.blend", "HeadRoot")
    head.location = (0.0, 0.0, 0.0)
    legacy_hide = [
        o for o in head.children_recursive
        if o.name in ("LIP_Upper", "LIP_Lower")
        or o.name.startswith("LM_Lip_")
        or o.name.startswith("ROI_Bar_")
    ]
    lip_mat = make_lip_graphite_mat("SculptedLipGraphite")
    upper_lip = build_sculpted_lip("Sculpted_Lip_Upper", True, head, lip_mat)
    lower_lip = build_sculpted_lip("Sculpted_Lip_Lower", False, head, lip_mat)

    foodbiz = append_blend("foodbiz_kitchen.blend", "FoodBizRoot")
    foodbiz.location = (0.0, 0.0, 0.0)
    hide_nodes = [o for o in foodbiz.children_recursive if o.name.startswith("NODE_")]
    bpy.context.view_layer.update()

    # Exact 3 dark translucent FSSAI glass panels (BASIC, STATE, CENTRAL) matching FoodBiz->OrganBridge v2 Frame 0!
    panel_locs = [
        Vector((-1.85, -0.25, 2.95)),
        Vector((0.00, -0.25, 3.25)),
        Vector((1.85, -0.25, 3.55)),
    ]
    panel_objs = []
    for key, loc in zip(("basic", "state", "central"), panel_locs):
        bpy.ops.mesh.primitive_plane_add(size=1.0, location=loc, rotation=(math.pi * 0.5, 0.0, 0.0))
        po = bpy.context.active_object
        po.name = f"GlassPanel_{key}"
        po.scale = (1.18, 0.48, 1.0)
        p_tex = os.path.join(TEX_DIR, f"panel_{key}.png")
        if os.path.exists(p_tex):
            po.data.materials.append(make_image_mat(f"PanelMat_{key}", p_tex))
        panel_objs.append(po)

    # 3 temporal VISUAL-speech feature track bars (derived from articulated lip landmarks -> NEVER audio waveforms!)
    mat_c, em_c = make_emissive_mat("TrackCyan", (0.22, 0.78, 0.94), 3.4)
    mat_v, em_v = make_emissive_mat("TrackVerm", (0.94, 0.20, 0.06), 3.6)
    track_src = [
        Vector((0.0, -0.96, -0.28)),
        Vector((0.0, -0.96, -0.34)),
        Vector((0.0, -0.96, -0.40)),
    ]
    tracks = []
    for i in range(3):
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=track_src[i])
        tr = bpy.context.active_object
        tr.name = f"VisualTrack_{i}"
        tr.scale = (0.48, 0.012, 0.014)
        tr.data.materials.append(mat_v if i == 1 else mat_c)
        tracks.append(tr)

    key = add_area("Key", (-2.6, -4.4, 3.8), (0, 0, 0.6), 460, 4.2, (0.94, 0.96, 1.0))
    rim_v = add_area("RimVerm", (3.6, -1.8, 2.4), (0, 0, 0), 260, 3.0, (1.0, 0.22, 0.08))
    rim_c = add_area("RimCyan", (-3.8, 2.0, 2.4), (0, 0, 0.4), 280, 3.4, (0.32, 0.80, 1.0))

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
        # 0.0-0.8s: Sculpted ReadLips head with subtle lip articulation
        # 0.8-1.65s: 3 temporal visual-speech feature tracks detach & expand into structured decision rows
        # 1.65-2.3s: Tracks resolve directly into BASIC / STATE / CENTRAL glass panels
        # 2.3-3.0s: SPICE & GRAIN KITCHEN rises smoothly around the regulatory architecture!
        detach = smoothstep(0.62, 1.52, sec)
        panel_in = smoothstep(1.15, 1.85, sec)
        kitchen_in = smoothstep(1.62, 2.45, sec)

        show_head = sec < 1.38
        head.hide_render = not show_head
        for ch in head.children_recursive:
            ch.hide_render = (not show_head) or (ch in legacy_hide)
        upper_lip.hide_render = not show_head
        lower_lip.hide_render = not show_head
        if show_head:
            head.location = (0.0, smoothstep(0.95, 1.38, sec) * 1.4, -smoothstep(0.95, 1.38, sec) * 0.5)

        show_food = sec >= 1.58
        foodbiz.hide_render = not show_food
        for ch in foodbiz.children_recursive:
            ch.hide_render = (not show_food) or (ch in hide_nodes)
        if show_food:
            foodbiz.location = (0.0, 0.0, -(1.0 - kitchen_in) * 1.1)

        # Update 3 visual-speech feature tracks -> converging onto panel centers
        track_fade = 1.0 - smoothstep(1.65, 2.15, sec)
        em_c.inputs["Strength"].default_value = 3.4 * smoothstep(0.20, 0.62, sec) * track_fade
        em_v.inputs["Strength"].default_value = 3.6 * smoothstep(0.20, 0.62, sec) * track_fade
        for i, tr in enumerate(tracks):
            pos = track_src[i].lerp(panel_locs[i], detach)
            tr.location = pos
            tr.scale = (0.48 + detach * 0.72, 0.012, 0.014)
            tr.hide_render = sec < 0.20 or sec > 2.18

        # Reveal BASIC / STATE / CENTRAL glass panels directly around the feature tracks (ZERO dark frame at F50!)
        for i, po in enumerate(panel_objs):
            po.hide_render = sec < 1.14
            po.location = panel_locs[i]
            s = 0.25 + 0.75 * panel_in
            po.scale = (1.18 * s, 0.48 * s, 1.0)

        # Lighting shift cool CV cyan -> warm kitchen amber
        key.data.color = (
            0.94 * (1 - kitchen_in) + 1.0 * kitchen_in,
            0.96 * (1 - kitchen_in) + 0.88 * kitchen_in,
            1.0 * (1 - kitchen_in) + 0.72 * kitchen_in,
        )

        # Camera arc: ReadLips Frame 89 (0, -4.45, 0.08) -> FoodBiz Frame 0 (0.8, -6.4, 4.0)
        if sec < 1.25:
            k = smoothstep(0.0, 1.25, sec)
            cam_loc = Vector((0.0, -4.45 * (1 - k) - 4.2 * k, 0.08 * (1 - k) + 2.4 * k))
            target = Vector((0.0, -0.15 * (1 - k) - 0.25 * k, -0.08 * (1 - k) + 2.85 * k))
        else:
            k = smoothstep(1.25, 3.0, sec)
            cam_loc = Vector((0.8 * k, -4.2 * (1 - k) - 6.4 * k, 2.4 * (1 - k) + 4.0 * k))
            target = Vector((0.0, -0.25 * (1 - k) - 0.1 * k, 2.85 * (1 - k) + 1.8 * k))

        cam.location = cam_loc
        cam.rotation_euler = (target - cam.location).to_track_quat("-Z", "Y").to_euler()

        bpy.context.scene.render.filepath = os.path.join(OUT_DIR, f"frame_{f:04d}.png")
        bpy.ops.render.render(write_still=True)

    print(f"DONE {total} readlips->foodbiz v1 ({MODE}: {WIDTH}x{HEIGHT} @ {SAMPLES}spp) -> {OUT_DIR}")


if __name__ == "__main__":
    main()
