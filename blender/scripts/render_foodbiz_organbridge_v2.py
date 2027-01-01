import math
import os
import sys
import bpy
from mathutils import Vector

try:
    from PIL import Image, ImageDraw, ImageFont
except ImportError:
    Image = None

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
SOURCE_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, "..", "source"))
TEX_DIR = os.path.join(os.environ.get("TMP", SCRIPT_DIR), "foodbiz_organ_v2_tex")
os.makedirs(TEX_DIR, exist_ok=True)

MODE = "proof"
for i, arg in enumerate(sys.argv):
    if arg == "--res" and i + 1 < len(sys.argv):
        MODE = sys.argv[i + 1].lower()

if MODE == "prod":
    WIDTH, HEIGHT, SAMPLES = 1920, 1080, 32
    OUT_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, "..", "renders", "bridge_foodbiz_organbridge_v2_1080p"))
else:
    WIDTH, HEIGHT, SAMPLES = 960, 540, 16
    OUT_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, "..", "renders", "bridge_foodbiz_organbridge_v2_proof"))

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
    scene.view_settings.exposure = -0.62

    world = bpy.data.worlds.new("FoodOrganV2World")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    bg.inputs["Color"].default_value = (0.0014, 0.0017, 0.0026, 1.0)
    bg.inputs["Strength"].default_value = 0.28


def generate_textures():
    """Load pre-generated crisp FSSAI panel labels, urban road deck, and window grid textures."""
    paths = {}
    base = r"D:\ReadLipsProject\portfolio_renders\tmp\foodbiz_organ_v2_tex"
    mapping = {
        "basic": "panel_basic.png",
        "state": "panel_state.png",
        "central": "panel_central.png",
        "road": "city_road_deck.png",
        "windows": "building_windows.png",
    }
    for k, fn in mapping.items():
        p = os.path.join(base, fn)
        if os.path.exists(p):
            paths[k] = p
    return paths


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


def make_image_mat(name, img_path, emit_strength=1.4, roughness=0.4, projection="FLAT", use_generated=False):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = bpy.data.images.load(img_path)
    tex.projection = projection
    if use_generated:
        tc = nt.nodes.new("ShaderNodeTexCoord")
        nt.links.new(tc.outputs["Generated"], tex.inputs["Vector"])
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    if emit_strength > 0:
        nt.links.new(tex.outputs["Color"], bsdf.inputs["Emission Color"])
        bsdf.inputs["Emission Strength"].default_value = emit_strength
    bsdf.inputs["Roughness"].default_value = roughness
    return mat


def make_solid_mat(name, color, metallic=0.1, roughness=0.35):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    return mat


def build_hospital_cross(name, loc, mat_red, parent):
    grp = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(grp)
    grp.location = Vector(loc)
    grp.parent = parent
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, 0, 0))
    a = bpy.context.active_object
    a.scale = (0.28, 0.08, 0.03)
    a.data.materials.append(mat_red)
    a.parent = grp
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, 0, 0))
    b = bpy.context.active_object
    b.scale = (0.08, 0.28, 0.03)
    b.data.materials.append(mat_red)
    b.parent = grp
    return grp


def build_hero_ambulance(parent):
    """Build a crisp recognizable emergency ambulance (white body, red stripe, windshield, lightbar, headlights)."""
    grp = bpy.data.objects.new("HeroAmbulance", None)
    bpy.context.collection.objects.link(grp)
    grp.parent = parent

    m_white = make_solid_mat("AmbWhite", (0.90, 0.92, 0.95), metallic=0.15, roughness=0.26)
    m_glass = make_solid_mat("AmbGlass", (0.05, 0.08, 0.12), metallic=0.8, roughness=0.08)
    m_dark = make_solid_mat("AmbDark", (0.06, 0.07, 0.09), metallic=0.2, roughness=0.6)
    m_red, _ = make_emissive_mat("AmbRed", (0.95, 0.14, 0.06), 3.6)
    m_blue, _ = make_emissive_mat("AmbBlue", (0.18, 0.72, 1.0), 4.0)
    m_head, _ = make_emissive_mat("AmbHead", (1.0, 0.94, 0.80), 6.0)

    def box(name, loc, scale, mat):
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc)
        o = bpy.context.active_object
        o.name = name
        o.scale = scale
        o.data.materials.append(mat)
        o.parent = grp
        return o

    # Main patient cabin + forward cab
    box("Amb_Cabin", (-0.08, 0.0, 0.16), (0.48, 0.24, 0.22), m_white)
    box("Amb_Cab", (0.24, 0.0, 0.12), (0.22, 0.22, 0.15), m_white)
    # Red emergency side stripes
    box("Amb_Stripe_L", (-0.08, -0.122, 0.15), (0.48, 0.01, 0.04), m_red)
    box("Amb_Stripe_R", (-0.08, 0.122, 0.15), (0.48, 0.01, 0.04), m_red)
    # Windshield
    box("Amb_Windshield", (0.31, 0.0, 0.16), (0.08, 0.19, 0.08), m_glass)
    # Wheels
    for wx in (-0.18, 0.22):
        for wy in (-0.12, 0.12):
            box(f"Amb_W_{wx}_{wy}", (wx, wy, 0.045), (0.09, 0.035, 0.09), m_dark)
    # Roof emergency lightbar
    box("Amb_Bar_R", (0.08, -0.045, 0.29), (0.06, 0.08, 0.03), m_red)
    box("Amb_Bar_B", (0.08, 0.045, 0.29), (0.06, 0.08, 0.03), m_blue)
    # Headlights
    box("Amb_HL_L", (0.355, -0.075, 0.09), (0.018, 0.045, 0.025), m_head)
    box("Amb_HL_R", (0.355, 0.075, 0.09), (0.018, 0.045, 0.025), m_head)
    return grp


def smoothstep(edge0, edge1, x):
    t = max(0.0, min(1.0, (x - edge0) / (edge1 - edge0)))
    return t * t * (3.0 - 2.0 * t)


def catmull_point(pts, u):
    u = max(0.0, min(0.9999, u))
    n = len(pts) - 1
    seg = int(u * n)
    t = u * n - seg
    p0 = pts[max(0, seg - 1)]
    p1 = pts[seg]
    p2 = pts[min(n, seg + 1)]
    p3 = pts[min(n, seg + 2)]
    return 0.5 * (
        (2.0 * p1)
        + (-p0 + p2) * t
        + (2.0 * p0 - 5.0 * p1 + 4.0 * p2 - p3) * t * t
        + (-p0 + 3.0 * p1 - 3.0 * p2 + p3) * t * t * t
    )


def main():
    clear_scene()
    configure_cycles(samples=SAMPLES, width=WIDTH, height=HEIGHT)
    tex = generate_textures()

    # Load authentic Blender assets at exact (0, 0, 0)
    foodbiz = append_blend("foodbiz_kitchen.blend", "FoodBizRoot")
    foodbiz.location = (0.0, 0.0, 0.0)
    city = append_blend("organbridge_city.blend", "CityRoot")
    city.location = (0.0, 0.0, 0.0)
    bpy.context.view_layer.update()

    # Hide generic pastel rectangles, floating arc routes, tiny old ambulance box, & two blocks obstructing the arterial corridor
    hide_food = [o for o in foodbiz.children_recursive if o.name.startswith("NODE_")]
    hide_city = [
        o for o in city.children_recursive
        if o.name.startswith("ROUTE_")
        or o.name.startswith("AMB_")
        or o.name in ("CITY_Block_09", "CITY_Block_10")
    ]

    # Upgrade city deck with arterial roads & lane markings, and buildings with subtle lit windows
    plinth = bpy.data.objects.get("CITY_Plinth")
    if plinth and "road" in tex:
        plinth.data.materials.clear()
        plinth.data.materials.append(make_image_mat("CityRoadMat", tex["road"], emit_strength=0.35, roughness=0.55, use_generated=True))

    win_mat = make_image_mat("CityWinMat", tex["windows"], emit_strength=0.85, roughness=0.45, projection="BOX", use_generated=True) if "windows" in tex else None
    if win_mat:
        for o in city.children_recursive:
            if o.name.startswith("CITY_Block_"):
                o.data.materials.clear()
                o.data.materials.append(win_mat)

    # Add illuminated red hospital crosses on Donor & Recipient rooftops
    m_hosp_cross, _ = make_emissive_mat("HospCrossRed", (0.96, 0.16, 0.08), 3.4)
    build_hospital_cross("Cross_Donor", (-2.55, -1.14, 1.48), m_hosp_cross, city)
    build_hospital_cross("Cross_Recip", (2.45, 1.05, 1.72), m_hosp_cross, city)

    # Build crisp dark translucent FSSAI glass panels (BASIC, STATE, CENTRAL)
    panel_objs = []
    panel_src_locs = [
        Vector((-1.85, -0.25, 2.95)),
        Vector((0.00, -0.25, 3.25)),
        Vector((1.85, -0.25, 3.55)),
    ]
    for key, loc in zip(("basic", "state", "central"), panel_src_locs):
        bpy.ops.mesh.primitive_plane_add(size=1.0, location=loc, rotation=(math.pi * 0.5, 0.0, 0.0))
        po = bpy.context.active_object
        po.name = f"GlassPanel_{key}"
        po.scale = (1.18, 0.48, 1.0)
        if key in tex:
            po.data.materials.append(make_image_mat(f"PanelMat_{key}", tex[key], emit_strength=1.55, roughness=0.22))
        panel_objs.append(po)

    # Ground-level road-following emergency corridor spline (stays strictly ON THE ROAD!)
    road_pts = [
        Vector((-2.55, -1.14, 0.03)),
        Vector((-1.50, -0.10, 0.03)),
        Vector((0.00, -0.10, 0.03)),
        Vector((1.40, -0.10, 0.03)),
        Vector((2.45, 1.05, 0.03)),
    ]
    # Elevated regulatory pathway points cleanly BEHIND the 3 panels (never cuts through text!)
    reg_pts = [
        Vector((-1.85, -0.10, 2.95)),
        Vector((-0.92, -0.10, 3.10)),
        Vector((0.00, -0.10, 3.25)),
        Vector((0.92, -0.10, 3.40)),
        Vector((1.85, -0.10, 3.55)),
    ]

    path_mat, path_em = make_emissive_mat("CorridorRoadMat", (0.20, 0.80, 0.96), 3.6)
    curve_data = bpy.data.curves.new("TransferPathV2", type="CURVE")
    curve_data.dimensions = "3D"
    curve_data.bevel_depth = 0.032
    curve_data.bevel_resolution = 4
    spline = curve_data.splines.new("NURBS")
    spline.points.add(len(road_pts) - 1)
    spline.use_endpoint_u = True
    path_obj = bpy.data.objects.new("TransferPathObjV2", curve_data)
    bpy.context.collection.objects.link(path_obj)
    path_obj.data.materials.append(path_mat)

    # Hero Ambulance riding strictly on the road corridor
    amb = build_hero_ambulance(city)

    # Warm-to-cool motivated lighting
    key = add_area("Key", (-3.8, -5.2, 6.2), (0, 0, 0.5), 520, 4.6, (1.0, 0.88, 0.72))
    rim = add_area("Rim", (4.2, 3.8, 5.4), (0, 0, 0.4), 380, 4.2, (0.36, 0.78, 1.0))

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
        # 0.0-0.7s: Regulatory intelligence — warm kitchen + dark glass panels BASIC/STATE/CENTRAL
        # 0.7-1.5s: Geometric transformation — pathway descends cleanly ONTO ground-level arterial road
        # 1.5-2.2s: City activation — hospitals & lit windows rise around the road-locked corridor
        # 2.2-3.0s: Cinematic payoff — low-angle hero tracking shot following the moving ambulance!
        morph = smoothstep(0.68, 1.58, sec)
        city_rise = smoothstep(1.22, 2.05, sec)
        payoff = smoothstep(2.05, 3.0, sec)

        show_food = sec < 1.38
        foodbiz.hide_render = not show_food
        for ch in foodbiz.children_recursive:
            ch.hide_render = (not show_food) or (ch in hide_food)
        if show_food:
            foodbiz.location = (0.0, 0.0, -smoothstep(0.88, 1.38, sec) * 2.1)

        # Fade glass panels smoothly downward into the descending pathway
        show_panels = sec < 1.48
        for i, po in enumerate(panel_objs):
            po.hide_render = not show_panels
            if show_panels:
                po.location = panel_src_locs[i].lerp(road_pts[i * 2] + Vector((0, 0, 0.25)), morph)
                s_fade = 1.0 - smoothstep(0.95, 1.48, sec)
                po.scale = (1.18 * (0.4 + 0.6 * s_fade), 0.48 * (0.4 + 0.6 * s_fade), 1.0)

        show_city = sec >= 1.18
        city.hide_render = not show_city
        for ch in city.children_recursive:
            if not show_city or ch in hide_city:
                ch.hide_render = True
            else:
                ch.hide_render = False
        if show_city:
            city.location = (0.0, 0.0, -(1.0 - city_rise) * 1.1)

        # Morph pathway spline strictly from elevated decision graph -> ground-level road!
        for i in range(len(road_pts)):
            p = reg_pts[i].lerp(road_pts[i], morph)
            spline.points[i].co = (p.x, p.y, p.z, 1.0)
        path_em.inputs["Strength"].default_value = 2.8 + smoothstep(1.3, 2.0, sec) * 1.8

        # Animate Hero Ambulance along the open ground-level road corridor (never clips into recipient hospital wall!)
        amb_u = smoothstep(1.45, 3.0, sec) * 0.46 + 0.16
        amb_pos = catmull_point(road_pts, amb_u)
        amb_next = catmull_point(road_pts, min(0.99, amb_u + 0.04))
        amb_dir = (amb_next - amb_pos)
        amb_yaw = math.atan2(amb_dir.y, amb_dir.x)
        amb.location = Vector((amb_pos.x, amb_pos.y, 0.02))
        amb.rotation_euler = (0.0, 0.0, amb_yaw)
        amb.hide_render = sec < 1.38
        for ch in amb.children_recursive:
            ch.hide_render = sec < 1.38

        # Warm-to-cool lighting transition
        key.data.color = (
            1.0 * (1 - morph) + 0.70 * morph,
            0.88 * (1 - morph) + 0.86 * morph,
            0.72 * (1 - morph) + 1.0 * morph,
        )
        key.data.energy = 520 * (1 - morph * 0.25) + city_rise * 160
        rim.data.energy = 380 + morph * 180

        # Camera arc: kitchen -> overhead decision map -> low-angle HERO AMBULANCE TRACKING SHOT!
        if sec < 1.25:
            k = smoothstep(0.0, 1.25, sec)
            cam_loc = Vector((0.8 * (1 - k), -6.4 * (1 - k) - 1.4 * k, 4.0 * (1 - k) + 8.0 * k))
            target = Vector((0.0, -0.1, 1.8 * (1 - k) + 2.2 * k))
        elif sec < 2.05:
            k = smoothstep(1.25, 2.05, sec)
            cam_loc = Vector((-0.8 * k, -1.4 * (1 - k) - 2.6 * k, 8.0 * (1 - k) + 4.8 * k))
            target = Vector((0.0, -0.1, 2.2 * (1 - k) + 0.25 * k))
        else:
            # Low-angle hero tracking shot following right behind-and-beside the moving ambulance!
            behind = amb_pos - Vector((math.cos(amb_yaw), math.sin(amb_yaw), 0.0)) * 2.15 + Vector((0.0, -0.95, 1.05))
            cam_loc = Vector((-0.8, -2.6, 4.8)).lerp(behind, payoff)
            target = Vector((0.0, -0.1, 0.25)).lerp(amb_pos + Vector((0.35, 0.1, 0.18)), payoff)

        cam.location = cam_loc
        cam.rotation_euler = (target - cam.location).to_track_quat("-Z", "Y").to_euler()

        bpy.context.scene.render.filepath = os.path.join(OUT_DIR, f"frame_{f:04d}.png")
        bpy.ops.render.render(write_still=True)

    print(f"DONE {total} foodbiz->organbridge v2 ({MODE}: {WIDTH}x{HEIGHT} @ {SAMPLES}spp) -> {OUT_DIR}")


if __name__ == "__main__":
    main()
