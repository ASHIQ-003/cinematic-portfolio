import bpy
import os
import math
from mathutils import Vector

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TEX_DIR = os.path.join(ROOT, "textures")
SRC_DIR = os.path.join(ROOT, "source")
EXP_DIR = os.path.join(ROOT, "exports")
PRV_DIR = os.path.join(ROOT, "previews")
for d in (SRC_DIR, EXP_DIR, PRV_DIR):
    os.makedirs(d, exist_ok=True)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_mat(name, color, roughness=0.4, metallic=0.0, emission=None, emission_strength=0.0, alpha=1.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if alpha < 1.0:
        bsdf.inputs["Alpha"].default_value = alpha
    if emission is not None and emission_strength > 0:
        bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    return m


def make_textured_paper_mat(name, tex_path):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    tex = nt.nodes.new("ShaderNodeTexImage")
    img = bpy.data.images.load(tex_path)
    img.pack()
    tex.image = img
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    bsdf.inputs["Roughness"].default_value = 0.78
    bsdf.inputs["Metallic"].default_value = 0.0
    return m


def add_uv_sheet(name, w, h, thickness, tex_mat, edge_mat, loc, rot):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, 0, 0), rotation=(0, 0, 0))
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = (w, h, thickness)
    bpy.ops.object.transform_apply(scale=True)

    # Edit active UVMap for the top face (+Z) with exact [0,1] bounds
    me = obj.data
    uv_layer = me.uv_layers.active or me.uv_layers.new(name="UVMap")
    for poly in me.polygons:
        if poly.normal.z > 0.5:
            poly.material_index = 0
            for li in poly.loop_indices:
                v = me.vertices[me.loops[li].vertex_index].co
                u = max(0.0, min(1.0, (v.x / w) + 0.5))
                vv = max(0.0, min(1.0, (v.y / h) + 0.5))
                uv_layer.data[li].uv = (u, vv)
        else:
            poly.material_index = 1
    obj.data.materials.append(tex_mat)
    obj.data.materials.append(edge_mat)

    bev = obj.modifiers.new("Bevel", "BEVEL")
    bev.width = 0.012
    bev.segments = 2
    obj.location = loc
    obj.rotation_euler = rot
    return obj


def add_arc(name, p0, p1, arch_h, radius, mat):
    curve_data = bpy.data.curves.new(name + "_curve", type="CURVE")
    curve_data.dimensions = "3D"
    curve_data.bevel_depth = radius
    curve_data.bevel_resolution = 4
    spline = curve_data.splines.new("BEZIER")
    spline.bezier_points.add(2)
    mid = (Vector(p0) + Vector(p1)) * 0.5 + Vector((0, 0, arch_h))
    pts = [Vector(p0), mid, Vector(p1)]
    for i, pt in enumerate(pts):
        bp = spline.bezier_points[i]
        bp.co = pt
        bp.handle_left_type = "AUTO"
        bp.handle_right_type = "AUTO"
    obj = bpy.data.objects.new(name, curve_data)
    bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.convert(target="MESH")
    obj = bpy.context.active_object
    obj.name = name
    obj.data.materials.append(mat)
    return obj


def main():
    clear_scene()
    en_mat = make_textured_paper_mat("MAT_ParityX_EN", os.path.join(TEX_DIR, "parityx_en.png"))
    tg_mat = make_textured_paper_mat("MAT_ParityX_TG", os.path.join(TEX_DIR, "parityx_target.png"))
    edge_mat = make_mat("MAT_PaperEdge", (0.86, 0.85, 0.82), roughness=0.72)
    slate_mat = make_mat("MAT_SlatePlinth", (0.04, 0.05, 0.07), roughness=0.52, metallic=0.32)
    ok_mat = make_mat("MAT_AlignEmerald", (0.14, 0.78, 0.56), roughness=0.25, emission=(0.14, 0.78, 0.56), emission_strength=1.8)
    drift_mat = make_mat("MAT_AlignVermilion", (1.0, 0.23, 0.11), roughness=0.22, emission=(1.0, 0.23, 0.11), emission_strength=2.6)
    frame_mat = make_mat("MAT_DiscrepancyFrame", (1.0, 0.23, 0.11), roughness=0.24, metallic=0.4, emission=(1.0, 0.23, 0.11), emission_strength=1.2)
    token_mat = make_mat("MAT_FloatingToken", (0.92, 0.94, 0.98), roughness=0.32, metallic=0.2)

    # Subtle inspection plinth
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, 0, -0.45))
    plinth = bpy.context.active_object
    plinth.name = "PLINTH_ParityX"
    plinth.scale = (6.6, 4.2, 0.16)
    bpy.ops.object.transform_apply(scale=True)
    plinth.data.materials.append(slate_mat)
    bev = plinth.modifiers.new("Bevel", "BEVEL")
    bev.width = 0.03
    bev.segments = 2

    # Two angled floating dimensional documents
    doc_en = add_uv_sheet(
        "DOC_Source", 2.05, 2.64, 0.045, en_mat, edge_mat,
        loc=(-1.35, 0.0, 0.18), rot=(0.06, 0.10, -0.05)
    )
    doc_tg = add_uv_sheet(
        "DOC_Target", 2.05, 2.64, 0.045, tg_mat, edge_mat,
        loc=(1.35, 0.0, 0.22), rot=(0.06, -0.10, 0.05)
    )

    # Semantic alignment arcs bridging source -> target clauses
    add_arc("ALIGN_01", (-0.42, 0.65, 0.28), (0.42, 0.65, 0.30), 0.42, 0.016, ok_mat)
    add_arc("ALIGN_Drift", (-0.42, 0.16, 0.30), (0.42, 0.16, 0.34), 0.68, 0.028, drift_mat)
    add_arc("ALIGN_03", (-0.42, -0.58, 0.26), (0.42, -0.58, 0.28), 0.36, 0.015, ok_mat)

    # Floating discrepancy highlight frame above Equation (3.2) on target doc
    frame_group = bpy.data.objects.new("FRAME_Discrepancy", None)
    bpy.context.collection.objects.link(frame_group)
    frame_group.location = (1.35, 0.16, 0.46)
    frame_group.rotation_euler = (0.06, -0.10, 0.05)
    bars = [
        (0, 0.19, 1.72, 0.045),
        (0, -0.19, 1.72, 0.045),
        (-0.84, 0, 0.045, 0.42),
        (0.84, 0, 0.045, 0.42),
    ]
    for i, (bx, by, bw, bh) in enumerate(bars):
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(bx, by, 0))
        b = bpy.context.active_object
        b.name = f"FRAME_Bar_{i}"
        b.scale = (bw, bh, 0.05)
        bpy.ops.object.transform_apply(scale=True)
        b.data.materials.append(frame_mat)
        b.parent = frame_group

    # Subtle extracted semantic glyph tiles rising off Equation (3.2)
    tokens = [(-0.22, 0.16, 0.68), (0.0, 0.22, 0.88), (0.24, 0.16, 0.68)]
    for i, loc in enumerate(tokens):
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc)
        tk = bpy.context.active_object
        tk.name = f"TOKEN_Glyph_{i}"
        tk.scale = (0.14, 0.14, 0.025)
        bpy.ops.object.transform_apply(scale=True)
        tk.data.materials.append(drift_mat if i == 1 else token_mat)

    # Studio lighting for preview
    world = bpy.data.worlds.new("Studio")
    bpy.context.scene.world = world
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs[0].default_value = (0.012, 0.013, 0.018, 1.0)

    def add_area(loc, target, energy, size, color=(1, 1, 1)):
        bpy.ops.object.light_add(type="AREA", location=loc)
        l = bpy.context.active_object
        l.data.energy = energy
        l.data.size = size
        l.data.color = color
        direction = Vector(target) - Vector(loc)
        l.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()

    add_area((-3.5, -3.5, 4.5), (0, 0, 0.2), 220, 4.0, (0.95, 0.97, 1.0))
    add_area((3.8, -2.5, 3.8), (0.8, 0, 0.2), 160, 3.5, (1.0, 0.88, 0.84))
    add_area((0.0, 3.5, 3.2), (0, 0, 0.2), 120, 4.5, (0.72, 0.82, 1.0))

    # Camera
    bpy.ops.object.camera_add(location=(0.0, -4.6, 3.65))
    cam = bpy.context.active_object
    cam.data.lens = 42
    cam.rotation_euler = (Vector((0, 0, 0.18)) - cam.location).to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.camera = cam

    # Save & Export GLB
    blend_path = os.path.join(SRC_DIR, "parityx_docs.blend")
    glb_path = os.path.join(EXP_DIR, "parityx_docs.glb")
    bpy.ops.wm.save_as_mainfile(filepath=blend_path)
    bpy.ops.export_scene.gltf(filepath=glb_path, export_format="GLB", use_selection=False, export_apply=True)

    # Preview render (Cycles OPTIX GPU, 48 samples)
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "GPU"
    sc.cycles.samples = 48
    sc.cycles.use_denoising = True
    sc.render.resolution_x = 1280
    sc.render.resolution_y = 720
    sc.render.filepath = os.path.join(PRV_DIR, "parityx_preview.png")
    bpy.ops.render.render(write_still=True)
    print("ParityX built & exported:", glb_path)


if __name__ == "__main__":
    main()
