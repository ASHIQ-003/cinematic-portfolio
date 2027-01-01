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
    OUT_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, "..", "renders", "bridge_readlips_foodbiz_v2_1080p"))
else:
    WIDTH, HEIGHT, SAMPLES = 960, 540, 16
    OUT_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, "..", "renders", "bridge_readlips_foodbiz_v2_proof"))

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
    scene.view_settings.exposure = -0.64

    world = bpy.data.worlds.new("LipsFoodV2World")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    bg.inputs["Color"].default_value = (0.0016, 0.0018, 0.0028, 1.0)
    bg.inputs["Strength"].default_value = 0.34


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


def make_curve_tube(name, points, mat, bevel=0.0038):
    cu = bpy.data.curves.new(name + "_Curve", type="CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth = bevel
    cu.bevel_resolution = 2
    cu.resolution_u = 8
    sp = cu.splines.new("POLY")
    sp.points.add(len(points) - 1)
    for idx, p in enumerate(points):
        sp.points[idx].co = (p.x, p.y, p.z, 1.0)
    ob = bpy.data.objects.new(name, cu)
    bpy.context.collection.objects.link(ob)
    ob.data.materials.append(mat)
    return ob


def update_curve_points(ob, points):
    sp = ob.data.splines[0]
    for idx, p in enumerate(points):
        sp.points[idx].co = (p.x, p.y, p.z, 1.0)


def cubic_bezier(p0, p1, p2, p3, t):
    u = 1.0 - t
    return (p0 * (u * u * u) + p1 * (3 * u * u * t) + p2 * (3 * u * t * t) + p3 * (t * t * t))


def smoothstep(edge0, edge1, x):
    t = max(0.0, min(1.0, (x - edge0) / (edge1 - edge0)))
    return t * t * (3.0 - 2.0 * t)


def lip_landmarks_16(open_amt=0.0):
    """Exact 16 precision outer lip landmarks aligned to Sculpted_Lip_Upper / Sculpted_Lip_Lower."""
    pts = []
    half_w, base_y, mid_z = 0.232, -0.946, -0.342
    for i in range(16):
        ang = (i / 16.0) * math.tau
        ca = math.cos(ang)
        sa = math.sin(ang)
        x = ca * half_w
        y = base_y - 0.026 * (1.0 - ca * ca)
        if sa >= 0.0:
            z = mid_z + 0.056 * sa + 0.012 * open_amt * sa
        else:
            z = mid_z + 0.062 * sa - 0.028 * open_amt * (-sa)
        pts.append(Vector((x, y, z)))
    return pts


def build_panel_border(name, center, half_w, half_h, mat, bevel=0.0042):
    """Four crisp precision hairline rails that frame each regulatory panel."""
    x, y, z = center.x, center.y - 0.012, center.z
    corners = [
        Vector((x - half_w, y, z - half_h)),
        Vector((x + half_w, y, z - half_h)),
        Vector((x + half_w, y, z + half_h)),
        Vector((x - half_w, y, z + half_h)),
        Vector((x - half_w, y, z - half_h)),
    ]
    return make_curve_tube(name, corners, mat, bevel=bevel)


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
    panel_hw, panel_hh = 0.59, 0.24
    panel_objs = []
    for key, loc in zip(("basic", "state", "central"), panel_locs):
        bpy.ops.mesh.primitive_plane_add(size=1.0, location=loc, rotation=(math.pi * 0.5, 0.0, 0.0))
        po = bpy.context.active_object
        po.name = f"GlassPanel_{key}"
        po.scale = (panel_hw * 2.0, panel_hh * 2.0, 1.0)
        p_tex = os.path.join(TEX_DIR, f"panel_{key}.png")
        if os.path.exists(p_tex):
            po.data.materials.append(make_image_mat(f"PanelMat_{key}", p_tex, emit_strength=1.45))
        panel_objs.append(po)

    # Emissive materials: cool optical cyan + restrained vermilion accent
    mat_lm_c, em_lm_c = make_emissive_mat("LandmarkCyan", (0.24, 0.80, 0.96), 3.6)
    mat_lm_v, em_lm_v = make_emissive_mat("LandmarkVerm", (0.94, 0.20, 0.06), 4.0)
    mat_tr_c, em_tr_c = make_emissive_mat("TrackCyan", (0.20, 0.76, 0.94), 2.8)
    mat_tr_v, em_tr_v = make_emissive_mat("TrackVerm", (0.94, 0.20, 0.06), 3.2)
    mat_br_c, em_br_c = make_emissive_mat("BorderCyan", (0.24, 0.80, 0.96), 3.0)
    mat_br_v, em_br_v = make_emissive_mat("BorderVerm", (0.94, 0.22, 0.07), 3.4)

    # 16 precision lip-tracking landmark spheres + lip contour loop
    base_lms = lip_landmarks_16(0.0)
    lm_spheres = []
    for i, pt in enumerate(base_lms):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, radius=0.0145, location=pt)
        sp = bpy.context.active_object
        sp.name = f"LipLM_{i:02d}"
        # Vermilion at cardinal anchor points (0, 4, 8, 12) + cyan optical tracking points
        sp.data.materials.append(mat_lm_v if i % 4 == 0 else mat_lm_c)
        lm_spheres.append(sp)

    contour_pts = base_lms + [base_lms[0]]
    lip_contour = make_curve_tube("LipContourLoop", contour_pts, mat_lm_c, bevel=0.0024)

    # Assign each of the 16 landmarks strictly to one of the 3 structured regulatory panel bands:
    # Left 5 -> BASIC (panel 0), Center 6 -> STATE (panel 1), Right 5 -> CENTRAL (panel 2)
    panel_assignments = []
    for i in range(16):
        x = base_lms[i].x
        if x < -0.07:
            p_idx = 0
        elif x > 0.07:
            p_idx = 2
        else:
            p_idx = 1
        panel_assignments.append(p_idx)

    # Compute exact structured horizontal target row slot on each panel for every landmark
    panel_counts = {0: [], 1: [], 2: []}
    for i, p_idx in enumerate(panel_assignments):
        panel_counts[p_idx].append(i)

    lm_panel_targets = [Vector((0, 0, 0))] * 16
    lm_panel_left = [Vector((0, 0, 0))] * 16
    lm_panel_right = [Vector((0, 0, 0))] * 16
    for p_idx, indices in panel_counts.items():
        pc = panel_locs[p_idx]
        n = len(indices)
        # Sort by original Z so vertical topology stays organized & readable
        indices_sorted = sorted(indices, key=lambda idx: base_lms[idx].z)
        for rank, idx in enumerate(indices_sorted):
            v = (rank + 0.5) / float(n) - 0.5  # -0.5..+0.5
            row_z = pc.z + v * (panel_hh * 1.62)
            row_y = pc.y - 0.025
            lm_panel_left[idx] = Vector((pc.x - panel_hw * 0.92, row_y, row_z))
            lm_panel_right[idx] = Vector((pc.x + panel_hw * 0.92, row_y, row_z))
            lm_panel_targets[idx] = Vector((pc.x, row_y, row_z))

    # Build 16 continuous temporal feature track curves (12 samples each for smooth organic-to-geometric flow)
    track_segs = 12
    track_objs = []
    for i in range(16):
        init_pts = [base_lms[i].copy() for _ in range(track_segs)]
        is_accent = (i % 4 == 0)
        to = make_curve_tube(
            f"FeatureTrack_{i:02d}",
            init_pts,
            mat_tr_v if is_accent else mat_tr_c,
            bevel=0.0040 if is_accent else 0.0030,
        )
        track_objs.append(to)

    # 3 precision wireframe borders that snap around the converged structured rows & unfold the panels
    panel_borders = [
        build_panel_border("PanelBorder_basic", panel_locs[0], panel_hw, panel_hh, mat_br_c),
        build_panel_border("PanelBorder_state", panel_locs[1], panel_hw, panel_hh, mat_br_v),
        build_panel_border("PanelBorder_central", panel_locs[2], panel_hw, panel_hh, mat_br_c),
    ]

    # Subtle ambient fill + dramatic key/rim lights
    key = add_area("Key", (-2.6, -4.4, 3.8), (0, 0, 0.6), 460, 4.2, (0.94, 0.96, 1.0))
    rim_v = add_area("RimVerm", (3.6, -1.8, 2.4), (0, 0, 0), 280, 3.0, (1.0, 0.22, 0.08))
    rim_c = add_area("RimCyan", (-3.8, 2.0, 2.4), (0, 0, 0.4), 320, 3.6, (0.30, 0.82, 1.0))
    panel_fill = add_area("PanelFill", (0.0, -3.4, 3.6), (0.0, -0.25, 3.25), 0.0, 4.5, (0.65, 0.85, 1.0))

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

        # Choreographed continuous beats (ZERO black empty intermediate frames):
        # 0.00-0.55s: Sculpted lips articulate; 16 precision landmarks lock & pulse
        # 0.35-1.30s: All 16 landmarks stretch forward into crisp temporal feature tracks
        # 0.95-1.85s: Tracks organize into 3 crisp horizontal structured rows matching BASIC / STATE / CENTRAL
        # 1.28-2.05s: Structured rails physically unfold into the 3 translucent glass decision panels
        # 1.50-2.65s: Kitchen architecture rises smoothly around the panels as lighting warms to amber
        # 2.65-3.00s: Lock onto exact FoodBiz->OrganBridge v2 Frame 0 camera (0.8, -6.4, 4.0)

        open_amt = 0.25 + 0.75 * math.sin(min(1.0, sec / 0.85) * math.pi)
        cur_lms = lip_landmarks_16(open_amt)

        stretch = smoothstep(0.32, 1.28, sec)
        organize = smoothstep(0.88, 1.78, sec)
        panel_unfold = smoothstep(1.25, 1.98, sec)
        kitchen_in = smoothstep(1.52, 2.52, sec)

        # Head stays anchored softly until the feature tracks are strongly established (no sudden sink to black)
        show_head = sec < 1.55
        head.hide_render = not show_head
        for ch in head.children_recursive:
            ch.hide_render = (not show_head) or (ch in legacy_hide)
        upper_lip.hide_render = not show_head
        lower_lip.hide_render = not show_head
        if show_head:
            head_retreat = smoothstep(0.75, 1.55, sec)
            head.location = (0.0, head_retreat * 1.15, -head_retreat * 0.32)
            # Subtle jaw open animation via sculpted lower lip
            lower_lip.location = (0.0, 0.0, -0.018 * open_amt)

        # Update lip contour loop
        contour_fade = 1.0 - smoothstep(0.78, 1.22, sec)
        lip_contour.hide_render = sec > 1.24
        if not lip_contour.hide_render:
            shift_y = head.location.y
            shift_z = head.location.z
            c_pts = [p + Vector((0.0, shift_y, shift_z)) for p in cur_lms]
            c_pts.append(c_pts[0])
            update_curve_points(lip_contour, c_pts)

        # Update 16 landmark spheres: they travel along the leading edge of their temporal track!
        lm_fade = 1.0 - smoothstep(1.62, 2.08, sec)
        em_lm_c.inputs["Strength"].default_value = (3.4 + 0.8 * math.sin(sec * 10.0)) * lm_fade
        em_lm_v.inputs["Strength"].default_value = (3.8 + 0.9 * math.sin(sec * 10.0)) * lm_fade
        for i, sp in enumerate(lm_spheres):
            sp.hide_render = sec > 2.10
            if not sp.hide_render:
                src = cur_lms[i] + head.location if show_head else cur_lms[i] + Vector((0.0, 1.15, -0.32))
                dst = lm_panel_targets[i]
                # Curved mid-arc pulling up out of the lips and flaring toward the 3 panel columns
                p_idx = panel_assignments[i]
                ctrl = Vector((src.x * 3.8 + (p_idx - 1) * 0.85, -1.65, 1.35 + p_idx * 0.14))
                pos = cubic_bezier(src, (src + ctrl) * 0.5, ctrl, dst, organize)
                sp.location = pos
                sc = 1.0 + 0.35 * smoothstep(0.32, 0.78, sec) * (1.0 - organize)
                sp.scale = (sc, sc, sc)

        # Update 16 continuous temporal feature tracks stretching from landmarks into structured panel rows
        track_alpha = smoothstep(0.22, 0.50, sec) * (1.0 - smoothstep(1.75, 2.28, sec))
        em_tr_c.inputs["Strength"].default_value = 3.0 * track_alpha
        em_tr_v.inputs["Strength"].default_value = 3.5 * track_alpha
        for i, to in enumerate(track_objs):
            to.hide_render = sec < 0.22 or sec > 2.30
            if not to.hide_render:
                src = cur_lms[i] + head.location if show_head else cur_lms[i] + Vector((0.0, 1.15, -0.32))
                p_idx = panel_assignments[i]
                row_l = lm_panel_left[i]
                row_r = lm_panel_right[i]
                dst_mid = lm_panel_targets[i]

                # Smooth continuous path from landmark to panel row
                c1 = Vector((src.x * 2.2, src.y - 0.55, src.z + 0.65))
                c2 = Vector((dst_mid.x * 0.72, -1.20, dst_mid.z - 0.35))

                pts = []
                for s in range(track_segs):
                    u = s / float(track_segs - 1)
                    # Before organize completes: ribbon stretches smoothly along Bezier curve from 0..stretch
                    t_curve = u * (0.04 + 0.96 * stretch)
                    curved_pt = cubic_bezier(src, c1, c2, dst_mid, t_curve)
                    # As organize increases: ribbon flattens into the exact horizontal panel row rail!
                    row_pt = row_l.lerp(row_r, u)
                    pts.append(curved_pt.lerp(row_pt, organize))
                update_curve_points(to, pts)

        # Precision panel borders appear as tracks converge into structured rows (no blank gap!)
        border_vis = smoothstep(1.10, 1.55, sec) * (1.0 - smoothstep(2.35, 2.85, sec))
        em_br_c.inputs["Strength"].default_value = 3.2 * border_vis
        em_br_v.inputs["Strength"].default_value = 3.6 * border_vis
        for i, bo in enumerate(panel_borders):
            bo.hide_render = sec < 1.08 or sec > 2.88
            if not bo.hide_render:
                s_x = 0.25 + 0.75 * smoothstep(1.10, 1.62, sec)
                s_z = 0.08 + 0.92 * panel_unfold
                bo.scale = (s_x, 1.0, s_z)
                # Keep border centered on its panel while scaling
                pc = panel_locs[i]
                bo.location = (pc.x * (1.0 - s_x), 0.0, pc.z * (1.0 - s_z))

        # Physically unfold BASIC / STATE / CENTRAL glass panels directly from the converged track rows
        for i, po in enumerate(panel_objs):
            po.hide_render = sec < 1.24
            if not po.hide_render:
                po.location = panel_locs[i]
                sx = 0.35 + 0.65 * panel_unfold
                sy = 0.04 + 0.96 * panel_unfold
                po.scale = (panel_hw * 2.0 * sx, panel_hh * 2.0 * sy, 1.0)

        # Reveal FoodBiz kitchen architecture smoothly AROUND the active panels
        show_food = sec >= 1.48
        foodbiz.hide_render = not show_food
        for ch in foodbiz.children_recursive:
            ch.hide_render = (not show_food) or (ch in hide_nodes)
        if show_food:
            foodbiz.location = (0.0, 0.0, -(1.0 - kitchen_in) * 0.95)

        # Smooth lighting choreography: cool CV cyan -> neutral panel glow -> warm FoodBiz amber
        key.data.color = (
            0.94 * (1 - kitchen_in) + 1.0 * kitchen_in,
            0.96 * (1 - kitchen_in) + 0.88 * kitchen_in,
            1.0 * (1 - kitchen_in) + 0.72 * kitchen_in,
        )
        key.data.energy = 460.0 + 110.0 * kitchen_in
        panel_fill.data.energy = 260.0 * smoothstep(0.75, 1.55, sec) * (1.0 - 0.55 * kitchen_in)

        # Coordinated continuous camera arc:
        # Frame 0 EXACT match ReadLips end (0, -4.45, 0.08) -> mid-orbit tracking the 16 ribbons
        # -> Frame 89 EXACT match FoodBiz->OrganBridge v2 start (0.8, -6.4, 4.0)
        if sec < 1.20:
            k = smoothstep(0.0, 1.20, sec)
            cam_loc = Vector((
                -0.38 * math.sin(k * math.pi),
                -4.45 * (1 - k) - 4.75 * k,
                0.08 * (1 - k) + 2.35 * k,
            ))
            target = Vector((
                0.0,
                -0.15 * (1 - k) - 0.25 * k,
                -0.08 * (1 - k) + 2.30 * k,
            ))
        elif sec < 2.05:
            k = smoothstep(1.20, 2.05, sec)
            cam_loc = Vector((
                0.28 * k,
                -4.75 * (1 - k) - 5.20 * k,
                2.35 * (1 - k) + 3.45 * k,
            ))
            target = Vector((
                0.0,
                -0.25,
                2.30 * (1 - k) + 3.22 * k,
            ))
        else:
            k = smoothstep(2.05, 3.0, sec)
            cam_loc = Vector((
                0.28 * (1 - k) + 0.8 * k,
                -5.20 * (1 - k) - 6.40 * k,
                3.45 * (1 - k) + 4.00 * k,
            ))
            target = Vector((
                0.0,
                -0.25 * (1 - k) - 0.10 * k,
                3.22 * (1 - k) + 1.80 * k,
            ))

        cam.location = cam_loc
        cam.rotation_euler = (target - cam.location).to_track_quat("-Z", "Y").to_euler()

        bpy.context.scene.render.filepath = os.path.join(OUT_DIR, f"frame_{f:04d}.png")
        bpy.ops.render.render(write_still=True)

    print(f"DONE {total} readlips->foodbiz v2 ({MODE}: {WIDTH}x{HEIGHT} @ {SAMPLES}spp) -> {OUT_DIR}")


if __name__ == "__main__":
    main()
