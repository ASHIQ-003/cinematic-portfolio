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


def make_mat(name, color, roughness=0.45, metallic=0.1, emission=None, emission_strength=0.0):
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
    bsdf.inputs["Roughness"].default_value = 0.36
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Emission Color"])
    bsdf.inputs["Emission Strength"].default_value = 0.45
    return m


def add_box(name, scale, loc, mat, bevel=0.02, parent=None):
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
    floor_mat = make_mat("MAT_KitchenFloor", (0.14, 0.15, 0.18), roughness=0.58, metallic=0.1)
    wall_mat = make_mat("MAT_KitchenWall", (0.20, 0.21, 0.25), roughness=0.68, metallic=0.05)
    steel_mat = make_mat("MAT_StainlessSteel", (0.76, 0.79, 0.84), roughness=0.22, metallic=0.92)
    wood_mat = make_mat("MAT_WarmWood", (0.42, 0.27, 0.17), roughness=0.52, metallic=0.0)
    dark_mat = make_mat("MAT_CharcoalFrame", (0.08, 0.09, 0.11), roughness=0.38, metallic=0.6)
    warm_led = make_mat("MAT_WarmStrip", (1.0, 0.78, 0.56), roughness=0.2, emission=(1.0, 0.78, 0.56), emission_strength=2.2)
    vermilion = make_mat("MAT_VermilionTier", (1.0, 0.23, 0.11), roughness=0.24, emission=(1.0, 0.23, 0.11), emission_strength=2.0)
    emerald = make_mat("MAT_EmeraldTier", (0.16, 0.82, 0.56), roughness=0.24, emission=(0.16, 0.82, 0.56), emission_strength=1.5)
    sign_mat = make_tex_mat("MAT_FoodBizSign", os.path.join(TEX_DIR, "foodbiz_sign.png"))

    kitchen = bpy.data.objects.new("ZONE_Kitchen", None)
    bpy.context.collection.objects.link(kitchen)

    # Plinth & Walls
    add_box("KIT_Floor", (6.2, 4.4, 0.18), (0, 0, -0.09), floor_mat, 0.03, kitchen)
    add_box("KIT_BackWall", (6.0, 0.18, 2.25), (0, 2.0, 1.125), wall_mat, 0.02, kitchen)
    add_box("KIT_SideWall_L", (0.18, 4.2, 2.25), (-2.95, 0, 1.125), wall_mat, 0.02, kitchen)

    # Front service counter (warm wood slats + steel top)
    add_box("KIT_CounterBody", (3.6, 0.82, 0.86), (-0.7, -0.95, 0.43), wood_mat, 0.02, kitchen)
    add_box("KIT_CounterTop", (3.72, 0.96, 0.08), (-0.7, -0.95, 0.90), steel_mat, 0.015, kitchen)

    # Fascia canopy + Signage UV quad
    add_box("KIT_Fascia", (3.9, 0.24, 0.58), (-0.7, -0.95, 2.15), dark_mat, 0.02, kitchen)
    bpy.ops.mesh.primitive_plane_add(size=1.0, location=(-0.7, -1.09, 2.15), rotation=(1.5708, 0, 0))
    sign = bpy.context.active_object
    sign.name = "KIT_Signboard"
    sign.scale = (3.3, 0.50, 1.0)
    bpy.ops.object.transform_apply(scale=True)
    sign.data.materials.append(sign_mat)
    sign.parent = kitchen

    # Canopy columns & warm light strip
    for cx in (-2.42, 1.02):
        add_box(f"KIT_Post_{cx:.1f}", (0.10, 0.10, 1.24), (cx, -0.95, 1.50), dark_mat, 0.01, kitchen)
    add_box("KIT_LightStrip", (3.4, 0.10, 0.04), (-0.7, -0.95, 1.84), warm_led, 0.0, kitchen)

    # Commercial range oven + Exhaust hood
    add_box("KIT_OvenRange", (1.85, 0.88, 0.92), (-1.45, 1.38, 0.46), steel_mat, 0.025, kitchen)
    add_box("KIT_BurnerDeck", (1.7, 0.72, 0.06), (-1.45, 1.38, 0.94), dark_mat, 0.01, kitchen)
    add_box("KIT_ExhaustHood", (2.05, 0.96, 0.42), (-1.45, 1.38, 1.85), steel_mat, 0.025, kitchen)

    # Prep table & Commercial Fridge
    add_box("KIT_PrepTable", (1.35, 0.76, 0.84), (0.55, 1.42, 0.42), steel_mat, 0.02, kitchen)
    add_box("KIT_Fridge", (1.05, 0.92, 1.98), (2.15, 1.35, 0.99), steel_mat, 0.03, kitchen)
    add_box("KIT_FridgeDoor", (0.94, 0.06, 1.78), (2.15, 0.87, 0.99), dark_mat, 0.01, kitchen)

    # Floating FSSAI Regulatory Compliance Pathway Nodes (animated in Three.js)
    tiers = [
        ("NODE_Basic", (-1.85, -0.25, 2.95), emerald),
        ("NODE_State", (0.0, -0.25, 3.25), vermilion),
        ("NODE_Central", (1.85, -0.25, 3.55), emerald),
    ]
    for name, loc, mat in tiers:
        add_box(name, (1.18, 0.54, 0.14), loc, mat, 0.02)

    world = bpy.data.worlds.new("Studio")
    bpy.context.scene.world = world
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs[0].default_value = (0.010, 0.012, 0.016, 1.0)

    def add_area(loc, target, energy, size, color=(1, 1, 1)):
        bpy.ops.object.light_add(type="AREA", location=loc)
        l = bpy.context.active_object
        l.data.energy = energy
        l.data.size = size
        l.data.color = color
        l.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()

    add_area((-4.2, -4.5, 4.8), (0, 0, 0.9), 260, 4.5, (1.0, 0.95, 0.88))
    add_area((4.8, -3.2, 4.2), (0.4, 0.5, 1.0), 190, 3.8, (0.82, 0.90, 1.0))
    add_area((0.0, 3.5, 5.2), (0, 0.6, 1.0), 180, 4.5, (1.0, 0.82, 0.72))

    bpy.ops.object.camera_add(location=(5.4, -6.2, 4.6))
    cam = bpy.context.active_object
    cam.data.lens = 40
    cam.rotation_euler = (Vector((0, 0.2, 1.1)) - cam.location).to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.camera = cam

    blend_path = os.path.join(SRC_DIR, "foodbiz_kitchen.blend")
    glb_path = os.path.join(EXP_DIR, "foodbiz_kitchen.glb")
    bpy.ops.wm.save_as_mainfile(filepath=blend_path)
    bpy.ops.export_scene.gltf(filepath=glb_path, export_format="GLB", use_selection=False, export_apply=True)

    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "GPU"
    sc.cycles.samples = 48
    sc.cycles.use_denoising = True
    sc.render.resolution_x = 1280
    sc.render.resolution_y = 720
    sc.render.filepath = os.path.join(PRV_DIR, "foodbiz_preview.png")
    bpy.ops.render.render(write_still=True)
    print("FoodBiz AI built & exported:", glb_path)


if __name__ == "__main__":
    main()
