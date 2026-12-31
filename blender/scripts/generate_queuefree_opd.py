"""
QueueFree OPD — High-Fidelity Architectural Hospital Environment Generator (Blender 5.x bpy)
Produces:
  - blender/source/queuefree_opd.blend (editable source file)
  - blender/exports/queuefree_opd.glb (hierarchy-preserved glTF binary)
  - blender/previews/queuefree_overview.png (isometric establishing render)
  - blender/previews/queuefree_corridor.png (low corridor/active OPD bay render)

Run with:
  blender --background --python blender/scripts/generate_queuefree_opd.py
"""

import math
import os

import bmesh
import bpy
from mathutils import Matrix, Vector

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
ROOT_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, ".."))
SRC_DIR = os.path.join(ROOT_DIR, "source")
EXP_DIR = os.path.join(ROOT_DIR, "exports")
PRV_DIR = os.path.join(ROOT_DIR, "previews")

for d in (SRC_DIR, EXP_DIR, PRV_DIR):
    os.makedirs(d, exist_ok=True)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def create_empty(name, parent=None, location=(0, 0, 0)):
    obj = bpy.data.objects.new(name, None)
    obj.location = location
    bpy.context.collection.objects.link(obj)
    if parent:
        obj.parent = parent
    return obj


def set_smooth(obj):
    if obj.type != "MESH" or not obj.data.polygons:
        return
    obj.data.polygons.foreach_set("use_smooth", [True] * len(obj.data.polygons))
    obj.data.update()


def make_mat(name, color, metallic=0.0, roughness=0.4, emission=None, emission_strength=0.0, alpha=1.0, coat=0.0, tex_grid=False):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    out.location = (550, 0)
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.location = (220, 0)
    bsdf.inputs["Base Color"].default_value = color
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    if "Alpha" in bsdf.inputs:
        bsdf.inputs["Alpha"].default_value = alpha
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = coat
    if emission and "Emission Color" in bsdf.inputs:
        bsdf.inputs["Emission Color"].default_value = emission
        bsdf.inputs["Emission Strength"].default_value = emission_strength

    if tex_grid:
        coord = nt.nodes.new("ShaderNodeTexCoord")
        brick = nt.nodes.new("ShaderNodeTexBrick")
        brick.location = (-200, 120)
        brick.inputs["Color1"].default_value = (0.09, 0.11, 0.14, 1.0)
        brick.inputs["Color2"].default_value = (0.11, 0.13, 0.17, 1.0)
        brick.inputs["Mortar"].default_value = (0.04, 0.05, 0.07, 1.0)
        brick.inputs["Scale"].default_value = 3.2
        brick.inputs["Mortar Size"].default_value = 0.015
        brick.inputs["Row Height"].default_value = 0.5
        brick.inputs["Brick Width"].default_value = 0.5
        brick.offset = 0.0
        nt.links.new(coord.outputs["Object"], brick.inputs["Vector"])
        nt.links.new(brick.outputs["Color"], bsdf.inputs["Base Color"])

    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def add_box(name, size_xyz, loc_xyz, mat, parent=None, bevel_w=0.0):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0, matrix=Matrix.Diagonal((size_xyz[0], size_xyz[1], size_xyz[2], 1.0)))
    if bevel_w > 0.0:
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bevel_w, segments=2, affect="EDGES", clamp_overlap=True)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.location = loc_xyz
    obj.data.materials.append(mat)
    bpy.context.collection.objects.link(obj)
    if parent:
        obj.parent = parent
    if bevel_w > 0:
        set_smooth(obj)
    return obj


def add_cyl(name, r, h, loc_xyz, mat, parent=None, rot_euler=(0, 0, 0), segs=24):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=segs, radius1=r, radius2=r, depth=h)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.location = loc_xyz
    obj.rotation_euler = rot_euler
    obj.data.materials.append(mat)
    bpy.context.collection.objects.link(obj)
    if parent:
        obj.parent = parent
    set_smooth(obj)
    return obj


def make_image_screen_mat(name, img_path, emission_strength=1.25):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Roughness"].default_value = 0.22
    bsdf.inputs["Metallic"].default_value = 0.05
    tex = nt.nodes.new("ShaderNodeTexImage")
    img = bpy.data.images.load(img_path, check_existing=True)
    tex.image = img
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    if "Emission Color" in bsdf.inputs:
        nt.links.new(tex.outputs["Color"], bsdf.inputs["Emission Color"])
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def add_uv_panel(name, width, height, loc_xyz, rot_euler, mat, parent=None):
    bm = bmesh.new()
    v0 = bm.verts.new((-width / 2, 0.0, -height / 2))
    v1 = bm.verts.new((width / 2, 0.0, -height / 2))
    v2 = bm.verts.new((width / 2, 0.0, height / 2))
    v3 = bm.verts.new((-width / 2, 0.0, height / 2))
    f = bm.faces.new((v0, v1, v2, v3))
    uv_layer = bm.loops.layers.uv.new("UVMap")
    uvs = [(0, 0), (1, 0), (1, 1), (0, 1)]
    for loop, uv in zip(f.loops, uvs):
        loop[uv_layer].uv = uv
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.location = loc_xyz
    obj.rotation_euler = rot_euler
    obj.data.materials.append(mat)
    bpy.context.collection.objects.link(obj)
    if parent:
        obj.parent = parent
    return obj


def add_avatar(name, loc_xyz, body_mat, head_mat, parent, facing_rad=0.0):
    g = create_empty(name, parent=parent, location=loc_xyz)
    g.rotation_euler = (0, 0, facing_rad)
    # Refined stylized architectural miniature figure (smooth tapered capsule torso + connected neck + rounded head)
    bm_body = bmesh.new()
    bmesh.ops.create_cone(bm_body, cap_ends=True, cap_tris=False, segments=20, radius1=0.145, radius2=0.175, depth=0.62, matrix=Matrix.Translation((0.0, 0.0, 0.80)))
    bmesh.ops.create_uvsphere(bm_body, u_segments=20, v_segments=12, radius=0.175, matrix=Matrix.Translation((0.0, 0.0, 1.11)) @ Matrix.Diagonal((1.0, 1.0, 0.48, 1.0)))
    bmesh.ops.create_cone(bm_body, cap_ends=True, cap_tris=False, segments=16, radius1=0.075, radius2=0.095, depth=0.52, matrix=Matrix.Translation((0.0, 0.075, 0.26)))
    bmesh.ops.create_cone(bm_body, cap_ends=True, cap_tris=False, segments=16, radius1=0.075, radius2=0.095, depth=0.52, matrix=Matrix.Translation((0.0, -0.075, 0.26)))
    m_body = bpy.data.meshes.new(f"{name}_Body")
    bm_body.to_mesh(m_body)
    bm_body.free()
    b_obj = bpy.data.objects.new(f"{name}_Body", m_body)
    b_obj.data.materials.append(body_mat)
    b_obj.parent = g
    bpy.context.collection.objects.link(b_obj)
    set_smooth(b_obj)

    bm_head = bmesh.new()
    bmesh.ops.create_cone(bm_head, cap_ends=True, cap_tris=False, segments=14, radius1=0.055, radius2=0.05, depth=0.12, matrix=Matrix.Translation((0.0, 0.0, 1.21)))
    bmesh.ops.create_uvsphere(bm_head, u_segments=24, v_segments=16, radius=0.115, matrix=Matrix.Translation((0.0, 0.0, 1.35)) @ Matrix.Diagonal((0.95, 0.92, 1.08, 1.0)))
    m_head = bpy.data.meshes.new(f"{name}_Head")
    bm_head.to_mesh(m_head)
    bm_head.free()
    h_obj = bpy.data.objects.new(f"{name}_Head", m_head)
    h_obj.data.materials.append(head_mat)
    h_obj.parent = g
    bpy.context.collection.objects.link(h_obj)
    set_smooth(h_obj)
    return g


def build_queuefree_opd():
    clear_scene()
    root = create_empty("QUEUEFREE_OPD")

    # Curated matte architectural miniature palette (no excessive floor/furniture sheen)
    mat_floor = make_mat("MAT_TerrazzoFloor", (0.11, 0.13, 0.16, 1.0), metallic=0.04, roughness=0.64, coat=0.04, tex_grid=True)
    mat_slab_edge = make_mat("MAT_ConcreteEdge", (0.08, 0.09, 0.12, 1.0), metallic=0.05, roughness=0.78)
    mat_wall = make_mat("MAT_ArchitecturalPlaster", (0.27, 0.30, 0.35, 1.0), metallic=0.0, roughness=0.76)
    mat_wall_accent = make_mat("MAT_SlateAccent", (0.15, 0.18, 0.23, 1.0), metallic=0.05, roughness=0.68)
    mat_wood = make_mat("MAT_WarmOakSlat", (0.40, 0.27, 0.17, 1.0), metallic=0.0, roughness=0.66)
    mat_steel = make_mat("MAT_BrushedSteel", (0.72, 0.76, 0.82, 1.0), metallic=0.90, roughness=0.30)
    mat_dark_metal = make_mat("MAT_AnodizedFrame", (0.10, 0.11, 0.14, 1.0), metallic=0.78, roughness=0.40)
    mat_glass = make_mat("MAT_PartitionGlass", (0.72, 0.88, 0.96, 1.0), metallic=0.05, roughness=0.06, alpha=0.22, coat=0.85)
    mat_vermilion = make_mat("MAT_QueueFreeVermilion", (0.95, 0.14, 0.04, 1.0), metallic=0.10, roughness=0.34, emission=(1.0, 0.14, 0.04, 1.0), emission_strength=1.45)
    mat_cool_led = make_mat("MAT_CeilingLED", (0.90, 0.95, 1.0, 1.0), metallic=0.0, roughness=0.2, emission=(0.88, 0.94, 1.0, 1.0), emission_strength=2.2)
    mat_patient = make_mat("MAT_PatientBody", (0.76, 0.80, 0.86, 1.0), metallic=0.0, roughness=0.65)
    mat_doctor = make_mat("MAT_DoctorCoat", (0.20, 0.56, 0.80, 1.0), metallic=0.0, roughness=0.58)
    mat_skin = make_mat("MAT_AvatarNeutral", (0.82, 0.72, 0.65, 1.0), metallic=0.0, roughness=0.58)
    mat_foliage = make_mat("MAT_PlantLeaf", (0.16, 0.36, 0.24, 1.0), metallic=0.0, roughness=0.65)
    mat_screen = make_mat("MAT_MonitorGlow", (0.12, 0.24, 0.38, 1.0), metallic=0.1, roughness=0.2, emission=(0.25, 0.62, 0.95, 1.0), emission_strength=1.25)

    tex_dir = os.path.join(ROOT_DIR, "textures")
    mat_token_board = make_image_screen_mat("MAT_TokenBoardUI", os.path.join(tex_dir, "token_board.png"), emission_strength=1.35)
    mat_qr_kiosk = make_image_screen_mat("MAT_QRKioskUI", os.path.join(tex_dir, "qr_kiosk.png"), emission_strength=1.15)

    # 1. ZONE_Floor (Thick architectural plinth + recessed perimeter trim)
    zone_floor = create_empty("ZONE_Floor", parent=root)
    add_box("Floor_Slab", (10.4, 7.2, 0.24), (0.0, 0.0, -0.12), mat_floor, parent=zone_floor, bevel_w=0.02)
    add_box("Floor_SubPlinth", (10.6, 7.4, 0.14), (0.0, 0.0, -0.31), mat_slab_edge, parent=zone_floor, bevel_w=0.02)

    # Low back perimeter architectural walls (cutaway front/right for unobstructed camera view)
    add_box("Wall_Back", (10.4, 0.22, 2.55), (0.0, 3.49, 1.275), mat_wall_accent, parent=zone_floor)
    add_box("Wall_Left", (0.22, 7.2, 2.55), (-5.09, 0.0, 1.275), mat_wall_accent, parent=zone_floor)
    # Recessed ceiling beam canopy on back edge
    add_box("Canopy_RearBeam", (10.4, 0.38, 0.18), (0.0, 3.30, 2.55), mat_dark_metal, parent=zone_floor)
    for lx in (-3.2, 0.0, 3.2):
        add_box(f"LightBaffle_{lx:.1f}", (1.8, 0.14, 0.06), (lx, 3.25, 2.43), mat_cool_led, parent=zone_floor)

    # Live Queue Token Display Board on Back Wall (Illustrative QueueFree UI texture)
    add_box("TokenBoard_Frame", (2.85, 0.12, 1.12), (-0.8, 3.32, 1.72), mat_dark_metal, parent=zone_floor, bevel_w=0.02)
    add_uv_panel("TokenBoard_Screen", 2.66, 0.98, (-0.8, 3.24, 1.72), (0, 0, 0), mat_token_board, parent=zone_floor)

    # 2. ZONE_Reception (Wood-slat counter, canopy, steel columns, workstations, receptionist)
    zone_rec = create_empty("ZONE_Reception", parent=root)
    add_box("Rec_CounterBase", (1.25, 2.95, 0.92), (-3.55, 0.75, 0.46), mat_wall, parent=zone_rec, bevel_w=0.03)
    add_box("Rec_CounterTop", (1.42, 3.12, 0.08), (-3.52, 0.75, 0.96), mat_steel, parent=zone_rec, bevel_w=0.015)
    # Wood-slat decorative front cladding
    for si in range(14):
        sy = -0.62 + si * 0.21
        add_box(f"Rec_Slat_{si:02d}", (0.06, 0.09, 0.78), (-2.91, sy, 0.48), mat_wood, parent=zone_rec, bevel_w=0.01)
    # Dual monitors
    for my in (0.15, 1.35):
        add_box(f"Rec_Mon_{my:.2f}", (0.05, 0.56, 0.34), (-3.42, my, 1.24), mat_screen, parent=zone_rec)
        add_box(f"Rec_MonStand_{my:.2f}", (0.08, 0.12, 0.14), (-3.45, my, 1.04), mat_dark_metal, parent=zone_rec)
    # Canopy & structural columns
    add_box("Rec_Canopy", (1.95, 3.65, 0.12), (-3.45, 0.75, 2.28), mat_dark_metal, parent=zone_rec, bevel_w=0.02)
    add_box("Rec_CanopyStrip", (0.12, 3.4, 0.04), (-2.62, 0.75, 2.21), mat_cool_led, parent=zone_rec)
    for cy in (-0.9, 2.4):
        add_cyl(f"Rec_Col_{cy:.1f}", 0.06, 2.28, (-2.62, cy, 1.14), mat_steel, parent=zone_rec)
    add_avatar("Receptionist", (-4.18, 0.75, 0.0), mat_doctor, mat_skin, zone_rec, facing_rad=0.0)

    # 3. ZONE_Kiosk (Freestanding QR Self Check-In Kiosk with QueueFree QR UI texture)
    zone_kiosk = create_empty("ZONE_Kiosk", parent=root, location=(-3.25, -1.65, 0.0))
    add_box("Kiosk_Base", (0.62, 0.62, 0.06), (0.0, 0.0, 0.03), mat_dark_metal, parent=zone_kiosk, bevel_w=0.015)
    add_box("Kiosk_Body", (0.34, 0.54, 1.42), (0.0, 0.0, 0.72), mat_wall_accent, parent=zone_kiosk, bevel_w=0.03)
    add_uv_panel("Kiosk_Screen", 0.44, 0.66, (0.18, 0.0, 1.04), (0, 0, math.pi / 2), mat_qr_kiosk, parent=zone_kiosk)

    # 4. ZONE_WaitingLounge (3 sculpted gang seating benches + planter + low coffee table)
    zone_wait = create_empty("ZONE_WaitingLounge", parent=root)
    for row_i, wy in enumerate((-1.45, -0.15, 1.15)):
        bench_g = create_empty(f"Bench_Row_{row_i+1}", parent=zone_wait, location=(-0.85, wy, 0.0))
        add_box(f"BenchBeam_{row_i}", (2.45, 0.08, 0.08), (0.0, 0.0, 0.28), mat_dark_metal, parent=bench_g)
        for lx in (-1.05, 0.0, 1.05):
            add_box(f"BenchLeg_{row_i}_{lx}", (0.06, 0.42, 0.28), (lx, 0.0, 0.14), mat_steel, parent=bench_g)
        for seat_i, sx in enumerate((-0.82, 0.0, 0.82)):
            add_box(f"Seat_{row_i}_{seat_i}", (0.68, 0.48, 0.07), (sx, 0.02, 0.36), mat_wall, parent=bench_g, bevel_w=0.02)
            add_box(f"Back_{row_i}_{seat_i}", (0.68, 0.07, 0.46), (sx, -0.20, 0.62), mat_wall_accent, parent=bench_g, bevel_w=0.02)
            add_box(f"Arm_{row_i}_{seat_i}", (0.04, 0.42, 0.18), (sx + 0.37, 0.0, 0.48), mat_steel, parent=bench_g)

    # Planter box with stylized indoor plants
    add_box("Planter_Box", (0.75, 0.75, 0.56), (-0.85, 2.55, 0.28), mat_wood, parent=zone_wait, bevel_w=0.02)
    for pi, (px, py, r) in enumerate(((-0.98, 2.45, 0.26), (-0.72, 2.65, 0.22), (-0.85, 2.42, 0.18))):
        bm = bmesh.new()
        bmesh.ops.create_icosphere(bm, subdivisions=2, radius=r)
        m = bpy.data.meshes.new(f"Plant_{pi}")
        bm.to_mesh(m)
        bm.free()
        po = bpy.data.objects.new(f"Plant_{pi}", m)
        po.location = (px, py, 0.78 + pi * 0.12)
        po.data.materials.append(mat_foliage)
        po.parent = zone_wait
        bpy.context.collection.objects.link(po)

    # 5. ZONE_ConsultationBays (OPD-01, OPD-02_ACTIVE, OPD-03)
    zone_bays = create_empty("ZONE_ConsultationBays", parent=root)
    bay_ys = (-2.05, 0.0, 2.05)
    for idx, by in enumerate(bay_ys):
        is_active = idx == 1
        bay_name = "BAY_02_ACTIVE" if is_active else f"BAY_0{idx+1}"
        bay_g = create_empty(bay_name, parent=zone_bays, location=(3.45, by, 0.0))

        # Back solid acoustic wall + horizontal aluminum reveal
        add_box(f"{bay_name}_BackWall", (0.18, 1.92, 2.25), (1.58, 0.0, 1.125), mat_wall_accent, parent=bay_g)
        add_box(f"{bay_name}_BackMonitor", (0.05, 0.78, 0.48), (1.45, 0.0, 1.48), mat_vermilion if is_active else mat_screen, parent=bay_g)

        # Framed glass side partitions
        for side_y in (-0.96, 0.96):
            add_box(f"{bay_name}_Glass_{side_y:.2f}", (2.45, 0.05, 1.85), (0.32, side_y, 0.96), mat_glass, parent=bay_g)
            add_box(f"{bay_name}_MullionTop_{side_y:.2f}", (2.52, 0.09, 0.09), (0.32, side_y, 1.92), mat_vermilion if is_active else mat_dark_metal, parent=bay_g)
            add_cyl(f"{bay_name}_Post_{side_y:.2f}", 0.045, 1.92, (-0.90, side_y, 0.96), mat_steel, parent=bay_g)

        # Overhead recessed linear bay light
        add_box(f"{bay_name}_Light", (1.6, 0.16, 0.05), (0.35, 0.0, 2.18), mat_vermilion if is_active else mat_cool_led, parent=bay_g)

        # Consultation Desk + Chair + Examination Bed + Doctor
        add_box(f"{bay_name}_Desk", (0.82, 1.28, 0.74), (0.38, 0.0, 0.37), mat_wood if not is_active else mat_dark_metal, parent=bay_g, bevel_w=0.02)
        add_box(f"{bay_name}_DeskTop", (0.88, 1.36, 0.06), (0.38, 0.0, 0.77), mat_steel, parent=bay_g, bevel_w=0.01)
        add_box(f"{bay_name}_Monitor", (0.05, 0.48, 0.30), (0.28, -0.22, 0.98), mat_screen, parent=bay_g)
        # Examination couch & pillow
        add_box(f"{bay_name}_ExamBed", (0.72, 1.48, 0.54), (1.06, -0.05, 0.27), mat_wall, parent=bay_g, bevel_w=0.04)
        add_box(f"{bay_name}_Pillow", (0.48, 0.30, 0.09), (1.06, 0.52, 0.58), mat_patient, parent=bay_g, bevel_w=0.03)
        # Patient visitor chair in front of desk
        add_box(f"{bay_name}_ChairSeat", (0.42, 0.42, 0.06), (-0.34, 0.0, 0.44), mat_wall_accent, parent=bay_g, bevel_w=0.015)
        add_box(f"{bay_name}_ChairLeg", (0.08, 0.08, 0.44), (-0.34, 0.0, 0.22), mat_steel, parent=bay_g)
        add_avatar(f"{bay_name}_Doctor", (0.98, 0.42, 0.0), mat_doctor, mat_skin, bay_g, facing_rad=math.pi)

    # 6. ROUTING_Path (Clean open corridor routing curve from Kiosk -> around benches -> OPD-02_ACTIVE)
    route_pts = [
        (-2.55, -2.05, 0.03),
        (-1.45, -2.55, 0.03),
        (0.15, -2.45, 0.03),
        (1.25, -1.25, 0.03),
        (1.85, -0.15, 0.03),
        (2.45, 0.0, 0.03),
    ]
    curve_data = bpy.data.curves.new("ROUTING_Path", type="CURVE")
    curve_data.dimensions = "3D"
    curve_data.bevel_depth = 0.048
    curve_data.bevel_resolution = 8
    spline = curve_data.splines.new("BEZIER")
    spline.bezier_points.add(len(route_pts) - 1)
    for i, pt in enumerate(route_pts):
        bp = spline.bezier_points[i]
        bp.co = pt
        bp.handle_left_type = "AUTO"
        bp.handle_right_type = "AUTO"
    route_obj = bpy.data.objects.new("ROUTING_Path", curve_data)
    route_obj.data.materials.append(mat_vermilion)
    route_obj.parent = root
    bpy.context.collection.objects.link(route_obj)

    # 7. PATIENTS_Group (6 sculpted patient avatars progressing cleanly along open corridor)
    patients_g = create_empty("PATIENTS_Group", parent=root)
    patient_positions = [
        (-2.55, -2.05, 0.0, -0.35),
        (-1.55, -2.52, 0.0, -0.05),
        (-0.35, -2.52, 0.0, 0.15),
        (0.78, -1.92, 0.0, 0.65),
        (1.52, -0.68, 0.0, 0.72),
        (2.38, 0.0, 0.0, 0.0),
    ]
    for i, (px, py, pz, rot) in enumerate(patient_positions):
        add_avatar(
            f"PATIENT_{i+1:02d}",
            (px, py, pz),
            mat_vermilion if i == 5 else mat_patient,
            mat_skin,
            patients_g,
            facing_rad=rot,
        )

    return root


def setup_lighting_and_camera(scene):
    world = bpy.data.worlds.new("HospitalWorld")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs["Color"].default_value = (0.015, 0.018, 0.025, 1.0)
        bg.inputs["Strength"].default_value = 0.85

    def add_area(name, loc, rot_deg, energy, size, color):
        ld = bpy.data.lights.new(name, type="AREA")
        ld.energy = energy
        ld.size = size
        ld.color = color
        lo = bpy.data.objects.new(name, ld)
        lo.location = loc
        lo.rotation_euler = tuple(math.radians(a) for a in rot_deg)
        bpy.context.collection.objects.link(lo)

    add_area("KEY_TopWarm", (3.5, -5.5, 6.8), (42, 0, 28), 950.0, 6.5, (1.0, 0.96, 0.92))
    add_area("FILL_Cool", (-6.2, -3.5, 4.5), (56, 0, -54), 480.0, 6.0, (0.76, 0.87, 1.0))
    add_area("RIM_Rear", (2.0, 6.2, 4.2), (-52, 0, 165), 420.0, 5.5, (0.72, 0.84, 1.0))

    # Active Bay 02 vermilion pool light
    pt = bpy.data.lights.new("GLOW_Bay02", type="POINT")
    pt.energy = 160.0
    pt.color = (1.0, 0.23, 0.11)
    pt.shadow_soft_size = 0.4
    po = bpy.data.objects.new("GLOW_Bay02", pt)
    po.location = (3.45, 0.0, 1.85)
    bpy.context.collection.objects.link(po)

    cam_data = bpy.data.cameras.new("Camera")
    cam_data.lens = 36.0
    cam = bpy.data.objects.new("Camera", cam_data)
    bpy.context.collection.objects.link(cam)
    scene.camera = cam
    return cam


def aim_camera(cam, pos, target):
    cam.location = Vector(pos)
    cam.rotation_euler = (Vector(target) - cam.location).to_track_quat("-Z", "Y").to_euler()


def configure_renderer(scene, width=1280, height=720, samples=28):
    scene.render.resolution_x = width
    scene.render.resolution_y = height
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.view_settings.view_transform = "AgX" if "AgX" in [i.identifier for i in scene.view_settings.bl_rna.properties["view_transform"].enum_items] else "Filmic"
    scene.view_settings.exposure = 0.2

    scene.render.engine = "CYCLES"
    scene.cycles.samples = samples
    try:
        scene.cycles.use_denoising = True
        scene.cycles.denoising_input_passes = "RGB_ALBEDO_NORMAL"
    except Exception:
        scene.cycles.use_denoising = False
    try:
        prefs = bpy.context.preferences.addons["cycles"].preferences
        prefs.get_devices()
        gpu_found = False
        for backend in ("OPTIX", "CUDA"):
            try:
                prefs.compute_device_type = backend
                prefs.get_devices()
                for d in prefs.devices:
                    if d.type == backend:
                        d.use = True
                        gpu_found = True
                if gpu_found:
                    scene.cycles.device = "GPU"
                    print(f"[QueueFree] Using Cycles GPU backend: {backend}")
                    break
            except Exception:
                continue
        if not gpu_found:
            scene.cycles.device = "CPU"
            print("[QueueFree] Using Cycles CPU")
    except Exception:
        scene.cycles.device = "CPU"


def main():
    build_queuefree_opd()
    scene = bpy.context.scene
    cam = setup_lighting_and_camera(scene)
    configure_renderer(scene, width=1280, height=720, samples=64)

    blend_path = os.path.join(SRC_DIR, "queuefree_opd.blend")
    bpy.ops.wm.save_as_mainfile(filepath=blend_path)
    print(f"[QueueFree] Saved {blend_path}")

    glb_path = os.path.join(EXP_DIR, "queuefree_opd.glb")
    bpy.ops.export_scene.gltf(
        filepath=glb_path,
        export_format="GLB",
        use_selection=False,
        export_apply=False,
        export_materials="EXPORT",
        export_normals=True,
        export_lights=False,
        export_cameras=False,
    )
    print(f"[QueueFree] Exported {glb_path} ({os.path.getsize(glb_path) / 1024:.1f} KB)")

    # Render 1: Isometric Establishing Overview
    aim_camera(cam, (6.4, -7.8, 5.4), (0.0, 0.2, 0.7))
    scene.render.filepath = os.path.join(PRV_DIR, "queuefree_overview.png")
    bpy.ops.render.render(write_still=True)

    # Render 2: Corridor Close-Up Toward Active OPD-02 Bay
    aim_camera(cam, (-1.8, -4.6, 2.3), (2.8, 0.1, 0.9))
    scene.render.filepath = os.path.join(PRV_DIR, "queuefree_corridor.png")
    bpy.ops.render.render(write_still=True)

    print("[QueueFree] All previews rendered successfully.")


if __name__ == "__main__":
    main()
