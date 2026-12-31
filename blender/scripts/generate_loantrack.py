import bpy
import os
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


def make_mat(name, color, roughness=0.35, metallic=0.2, emission=None, emission_strength=0.0, alpha=1.0):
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


def make_tex_mat(name, tex_path):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    tex = nt.nodes.new("ShaderNodeTexImage")
    img = bpy.data.images.load(tex_path)
    img.pack()
    tex.image = img
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    bsdf.inputs["Roughness"].default_value = 0.72
    bsdf.inputs["Metallic"].default_value = 0.0
    return m


def add_box(name, scale, loc, mat, bevel=0.015, parent=None):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = scale
    bpy.ops.object.transform_apply(scale=True)
    obj.data.materials.append(mat)
    if bevel > 0:
        bev = obj.modifiers.new("Bevel", "BEVEL")
        bev.width = bevel
        bev.segments = 2
    if parent:
        obj.parent = parent
    return obj


def main():
    clear_scene()
    inv_mat = make_tex_mat("MAT_LoanTrack_Invoice", os.path.join(TEX_DIR, "loantrack_invoice.png"))
    paper_edge = make_mat("MAT_PaperEdge", (0.88, 0.89, 0.91), roughness=0.72, metallic=0.0)
    chassis_mat = make_mat("MAT_ScannerChassis", (0.08, 0.095, 0.125), roughness=0.34, metallic=0.78)
    rail_mat = make_mat("MAT_BrushedSteel", (0.72, 0.76, 0.82), roughness=0.22, metallic=0.92)
    beam_mat = make_mat("MAT_ScanBeam", (1.0, 0.23, 0.11), roughness=0.18, emission=(1.0, 0.23, 0.11), emission_strength=3.2)
    layer_blue = make_mat("MAT_LayerCyan", (0.24, 0.64, 0.96), roughness=0.15, metallic=0.1, alpha=0.28, emission=(0.24, 0.64, 0.96), emission_strength=0.6)
    layer_green = make_mat("MAT_LayerEmerald", (0.18, 0.82, 0.56), roughness=0.15, metallic=0.1, alpha=0.28, emission=(0.18, 0.82, 0.56), emission_strength=0.6)
    layer_red = make_mat("MAT_LayerVermilion", (1.0, 0.24, 0.12), roughness=0.15, metallic=0.1, alpha=0.30, emission=(1.0, 0.24, 0.12), emission_strength=0.8)

    # Scanner bed / chassis
    base_group = bpy.data.objects.new("SCAN_Base", None)
    bpy.context.collection.objects.link(base_group)
    add_box("SCAN_Deck", (3.6, 4.1, 0.24), (0, 0, -0.14), chassis_mat, 0.04, base_group)
    add_box("SCAN_Rail_L", (0.14, 3.85, 0.12), (-1.52, 0, 0.02), rail_mat, 0.02, base_group)
    add_box("SCAN_Rail_R", (0.14, 3.85, 0.12), (1.52, 0, 0.02), rail_mat, 0.02, base_group)

    # Optical scan gantry (slides along Y in Three.js)
    gantry = bpy.data.objects.new("SCAN_Gantry", None)
    bpy.context.collection.objects.link(gantry)
    add_box("SCAN_Arm_L", (0.16, 0.22, 0.72), (-1.52, 0, 0.36), chassis_mat, 0.02, gantry)
    add_box("SCAN_Arm_R", (0.16, 0.22, 0.72), (1.52, 0, 0.36), chassis_mat, 0.02, gantry)
    add_box("SCAN_Bridge", (3.24, 0.24, 0.16), (0, 0, 0.72), rail_mat, 0.02, gantry)
    add_box("SCAN_Beam", (2.82, 0.06, 0.04), (0, 0, 0.62), beam_mat, 0.01, gantry)

    # Textured dimensional invoice sheet
    w, h = 2.45, 3.16
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, 0, 0.03))
    inv = bpy.context.active_object
    inv.name = "INVOICE_Sheet"
    inv.scale = (w, h, 0.04)
    bpy.ops.object.transform_apply(scale=True)
    me = inv.data
    uv_layer = me.uv_layers.active or me.uv_layers.new(name="UVMap")
    for poly in me.polygons:
        if poly.normal.z > 0.5:
            poly.material_index = 0
            for li in poly.loop_indices:
                v = me.vertices[me.loops[li].vertex_index].co
                uv_layer.data[li].uv = ((v.x / w) + 0.5, (v.y / h) + 0.5)
        else:
            poly.material_index = 1
    inv.data.materials.append(inv_mat)
    inv.data.materials.append(paper_edge)

    # Floating OCR extraction layers (animated vertically in Three.js)
    l1 = add_box("LAYER_Header", (2.25, 0.44, 0.03), (0, 0.88, 0.48), layer_blue, 0.012)
    l2 = add_box("LAYER_LineItems", (2.25, 0.92, 0.03), (0, 0.06, 0.82), layer_blue, 0.012)
    l3 = add_box("LAYER_TotalAudit", (1.12, 0.38, 0.03), (0.56, -0.58, 1.16), layer_red, 0.012)
    l4 = add_box("LAYER_HashStamp", (0.98, 0.38, 0.03), (-0.62, -0.58, 1.16), layer_green, 0.012)

    world = bpy.data.worlds.new("Studio")
    bpy.context.scene.world = world
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs[0].default_value = (0.010, 0.012, 0.018, 1.0)

    def add_area(loc, target, energy, size, color=(1, 1, 1)):
        bpy.ops.object.light_add(type="AREA", location=loc)
        l = bpy.context.active_object
        l.data.energy = energy
        l.data.size = size
        l.data.color = color
        l.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()

    add_area((-3.6, -3.4, 4.6), (0, 0, 0.3), 240, 4.0, (0.92, 0.96, 1.0))
    add_area((3.8, -1.8, 3.6), (0, 0, 0.4), 160, 3.2, (1.0, 0.92, 0.86))
    add_area((0.0, 3.8, 3.4), (0, 0, 0.2), 140, 4.0, (0.58, 0.78, 1.0))

    bpy.ops.object.camera_add(location=(2.8, -4.3, 3.4))
    cam = bpy.context.active_object
    cam.data.lens = 42
    cam.rotation_euler = (Vector((0, 0, 0.35)) - cam.location).to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.camera = cam

    blend_path = os.path.join(SRC_DIR, "loantrack_scanner.blend")
    glb_path = os.path.join(EXP_DIR, "loantrack_scanner.glb")
    bpy.ops.wm.save_as_mainfile(filepath=blend_path)
    bpy.ops.export_scene.gltf(filepath=glb_path, export_format="GLB", use_selection=False, export_apply=True)

    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "GPU"
    sc.cycles.samples = 48
    sc.cycles.use_denoising = True
    sc.render.resolution_x = 1280
    sc.render.resolution_y = 720
    sc.render.filepath = os.path.join(PRV_DIR, "loantrack_preview.png")
    bpy.ops.render.render(write_still=True)
    print("LoanTrack built & exported:", glb_path)


if __name__ == "__main__":
    main()
