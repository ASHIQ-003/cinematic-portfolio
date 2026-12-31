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


def make_mat(name, color, roughness=0.45, metallic=0.2, emission=None, emission_strength=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if emission is not None and emission_strength > 0:
        bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    return m


def make_map_mat(name, tex_path):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    tex = nt.nodes.new("ShaderNodeTexImage")
    img = bpy.data.images.load(tex_path)
    img.pack()
    tex.image = img
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    bsdf.inputs["Roughness"].default_value = 0.65
    bsdf.inputs["Metallic"].default_value = 0.12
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


def add_route_tube(name, points, radius, mat):
    curve_data = bpy.data.curves.new(name + "_c", type="CURVE")
    curve_data.dimensions = "3D"
    curve_data.bevel_depth = radius
    curve_data.bevel_resolution = 4
    spline = curve_data.splines.new("NURBS")
    spline.points.add(len(points) - 1)
    for i, pt in enumerate(points):
        spline.points[i].co = (*pt, 1.0)
    spline.use_endpoint_u = True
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
    map_mat = make_map_mat("MAT_CityMap", os.path.join(TEX_DIR, "organbridge_city_map.png"))
    plinth_side = make_mat("MAT_CityPlinthSide", (0.04, 0.05, 0.07), roughness=0.5, metallic=0.35)
    bldg_dark = make_mat("MAT_CityBlockDark", (0.11, 0.13, 0.17), roughness=0.36, metallic=0.45)
    bldg_mid = make_mat("MAT_CityBlockMid", (0.17, 0.20, 0.26), roughness=0.32, metallic=0.52)
    hosp_white = make_mat("MAT_HospitalFacade", (0.78, 0.82, 0.88), roughness=0.28, metallic=0.28)
    emerald = make_mat("MAT_EmeraldBeacon", (0.16, 0.85, 0.56), roughness=0.2, emission=(0.16, 0.85, 0.56), emission_strength=2.6)
    vermilion = make_mat("MAT_VermilionRoute", (1.0, 0.23, 0.11), roughness=0.2, emission=(1.0, 0.23, 0.11), emission_strength=3.0)
    amber = make_mat("MAT_AmberAlt", (1.0, 0.72, 0.18), roughness=0.24, emission=(1.0, 0.72, 0.18), emission_strength=1.5)

    # City plinth with explicit top UVs
    w, d = 7.4, 5.4
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, 0, -0.14))
    plinth = bpy.context.active_object
    plinth.name = "CITY_Plinth"
    plinth.scale = (w, d, 0.28)
    bpy.ops.object.transform_apply(scale=True)
    me = plinth.data
    uv_layer = me.uv_layers.active or me.uv_layers.new(name="UVMap")
    for poly in me.polygons:
        if poly.normal.z > 0.5:
            poly.material_index = 0
            for li in poly.loop_indices:
                v = me.vertices[me.loops[li].vertex_index].co
                uv_layer.data[li].uv = ((v.x / w) + 0.5, (v.y / d) + 0.5)
        else:
            poly.material_index = 1
    plinth.data.materials.append(map_mat)
    plinth.data.materials.append(plinth_side)

    # Stylized architectural city blocks (arranged to frame the two hospital towers & corridors)
    blocks = [
        (-1.4, 1.4, 0.72, 0.65, 0.72), (-0.4, 1.6, 0.68, 0.58, 1.15), (0.65, 1.5, 0.76, 0.68, 0.88),
        (-1.5, -1.35, 0.65, 0.68, 0.58), (-0.4, -1.45, 0.82, 0.62, 0.96), (0.72, -1.32, 0.68, 0.64, 0.76),
        (-2.65, 0.25, 0.58, 0.78, 0.66), (2.75, -0.55, 0.62, 0.72, 0.70), (1.65, 1.35, 0.64, 0.64, 0.82),
        (-0.2, 0.25, 0.55, 0.55, 0.44), (0.85, -0.15, 0.52, 0.48, 0.56),
    ]
    for i, (bx, by, bw, bd, bh) in enumerate(blocks):
        add_box(f"CITY_Block_{i:02d}", (bw, bd, bh), (bx, by, bh * 0.5), bldg_mid if i % 2 == 0 else bldg_dark, 0.02)

    # Donor Hospital (West / Left)
    donor = bpy.data.objects.new("HOSP_Donor", None)
    bpy.context.collection.objects.link(donor)
    add_box("HOSP_Donor_Main", (0.95, 0.95, 1.38), (-2.55, -1.15, 0.69), hosp_white, 0.03, donor)
    add_box("HOSP_Donor_Wing", (0.72, 0.55, 0.88), (-2.05, -0.82, 0.44), hosp_white, 0.02, donor)
    add_box("HOSP_Donor_Beacon", (0.36, 0.36, 0.08), (-2.55, -1.15, 1.42), emerald, 0.01, donor)

    # Recipient Hospital OR (East / Right)
    recip = bpy.data.objects.new("HOSP_Recipient", None)
    bpy.context.collection.objects.link(recip)
    add_box("HOSP_Recip_Main", (1.05, 0.98, 1.62), (2.45, 1.05, 0.81), hosp_white, 0.03, recip)
    add_box("HOSP_Recip_Wing", (0.78, 0.56, 0.96), (1.88, 0.72, 0.48), hosp_white, 0.02, recip)
    add_box("HOSP_Recip_Beacon", (0.40, 0.40, 0.08), (2.45, 1.05, 1.66), vermilion, 0.01, recip)

    # Primary elevated green-corridor route + Alternate amber route
    add_route_tube(
        "ROUTE_Primary",
        [(-2.3, -1.0, 0.16), (-1.1, -0.65, 0.34), (0.05, 0.05, 0.52), (1.15, 0.62, 0.34), (2.25, 0.95, 0.16)],
        0.045, vermilion
    )
    add_route_tube(
        "ROUTE_Alt",
        [(-2.3, -1.0, 0.12), (-1.2, 0.95, 0.24), (0.45, 1.08, 0.28), (1.55, 0.98, 0.22), (2.25, 0.95, 0.12)],
        0.026, amber
    )

    # Sculpted Medical Transport Unit (animated along path in Three.js)
    amb = bpy.data.objects.new("AMBULANCE_Unit", None)
    bpy.context.collection.objects.link(amb)
    amb.location = (0.05, 0.05, 0.58)
    add_box("AMB_Body", (0.44, 0.22, 0.20), (0, 0, 0.10), hosp_white, 0.02, amb)
    add_box("AMB_Beacon", (0.14, 0.12, 0.06), (0.06, 0, 0.22), vermilion, 0.01, amb)

    world = bpy.data.worlds.new("Studio")
    bpy.context.scene.world = world
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs[0].default_value = (0.009, 0.012, 0.018, 1.0)

    def add_area(loc, target, energy, size, color=(1, 1, 1)):
        bpy.ops.object.light_add(type="AREA", location=loc)
        l = bpy.context.active_object
        l.data.energy = energy
        l.data.size = size
        l.data.color = color
        l.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()

    add_area((-4.8, -4.5, 5.2), (0, 0, 0.4), 260, 4.8, (0.85, 0.92, 1.0))
    add_area((4.8, -2.5, 4.4), (0.8, 0.4, 0.5), 220, 4.0, (1.0, 0.88, 0.80))
    add_area((0.0, 4.2, 5.0), (0, 0, 0.4), 190, 4.6, (0.58, 0.78, 1.0))

    bpy.ops.object.camera_add(location=(5.4, -6.2, 4.9))
    cam = bpy.context.active_object
    cam.data.lens = 38
    cam.rotation_euler = (Vector((0, 0.05, 0.35)) - cam.location).to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.camera = cam

    blend_path = os.path.join(SRC_DIR, "organbridge_city.blend")
    glb_path = os.path.join(EXP_DIR, "organbridge_city.glb")
    bpy.ops.wm.save_as_mainfile(filepath=blend_path)
    bpy.ops.export_scene.gltf(filepath=glb_path, export_format="GLB", use_selection=False, export_apply=True)

    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "GPU"
    sc.cycles.samples = 48
    sc.cycles.use_denoising = True
    sc.render.resolution_x = 1280
    sc.render.resolution_y = 720
    sc.render.filepath = os.path.join(PRV_DIR, "organbridge_preview.png")
    bpy.ops.render.render(write_still=True)
    print("OrganBridge built & exported:", glb_path)


if __name__ == "__main__":
    main()
