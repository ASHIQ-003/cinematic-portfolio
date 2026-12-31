import bpy
import bmesh
import os
import math
from mathutils import Vector

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC_DIR = os.path.join(ROOT, "source")
EXP_DIR = os.path.join(ROOT, "exports")
PRV_DIR = os.path.join(ROOT, "previews")
for d in (SRC_DIR, EXP_DIR, PRV_DIR):
    os.makedirs(d, exist_ok=True)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_mat(name, color, roughness=0.32, metallic=0.25, emission=None, emission_strength=0.0):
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


def build_sculpted_head_mesh(name, mat):
    """Build a single clean, sleek, low-poly/smooth sculpted human head silhouette using bmesh rings (no glued spheres)."""
    bm = bmesh.new()
    # (z, rx, ry_front, ry_back, y_offset)
    rings = [
        (-1.18, 0.36, 0.34, 0.34, 0.14),   # base neck
        (-0.88, 0.34, 0.34, 0.36, 0.12),   # mid neck
        (-0.68, 0.36, 0.44, 0.38, 0.04),   # jawline junction
        (-0.56, 0.46, 0.64, 0.42, -0.02),  # chin bottom
        (-0.42, 0.58, 0.78, 0.50, -0.04),  # lower lip / jaw
        (-0.26, 0.64, 0.80, 0.58, -0.03),  # upper lip / philtrum
        (-0.08, 0.68, 0.82, 0.66, -0.02),  # cheekbones
        (0.12,  0.71, 0.79, 0.72, -0.01),  # eye line
        (0.32,  0.72, 0.82, 0.76, -0.02),  # brow ridge
        (0.56,  0.71, 0.74, 0.78, 0.02),   # forehead
        (0.82,  0.62, 0.62, 0.68, 0.06),   # upper cranium
        (1.02,  0.42, 0.42, 0.46, 0.08),   # crown
        (1.12,  0.14, 0.14, 0.16, 0.08),   # top cap
    ]
    segs = 32
    ring_verts = []
    for z, rx, ryf, ryb, yo in rings:
        verts = []
        for i in range(segs):
            a = (i / segs) * math.pi * 2.0
            ca = math.cos(a)
            sa = math.sin(a)
            x = ca * rx
            # Front is -Y, back is +Y
            ry = ryf if sa < 0 else ryb
            y = yo + sa * ry
            # Subtle sculpted nose bridge & tip at front centerline (sa near -1)
            frontness = max(0.0, -sa) ** 8
            if -0.14 <= z <= 0.16:
                y -= frontness * 0.22 * (1.0 - abs(z + 0.02) / 0.20)
            # Subtle eye socket recess
            if 0.04 <= z <= 0.22 and abs(abs(x) - 0.28) < 0.16 and sa < -0.5:
                y += 0.08 * math.cos((abs(x) - 0.28) / 0.16 * math.pi * 0.5)
            # Subtle lip ridge
            if -0.44 <= z <= -0.22 and sa < -0.65:
                y -= (max(0.0, -sa) ** 6) * 0.07 * math.sin(((z + 0.44) / 0.22) * math.pi)
            verts.append(bm.verts.new((x, y, z)))
        ring_verts.append(verts)

    for r in range(len(ring_verts) - 1):
        for i in range(segs):
            ni = (i + 1) % segs
            bm.faces.new((ring_verts[r][i], ring_verts[r][ni], ring_verts[r + 1][ni], ring_verts[r + 1][i]))
    bm.faces.new(ring_verts[-1])
    bm.faces.new(list(reversed(ring_verts[0])))

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name + "_mesh")
    bm.to_mesh(me)
    bm.free()

    obj = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(mat)
    sub = obj.modifiers.new("Subsurf", "SUBSURF")
    sub.levels = 1
    sub.render_levels = 2
    for p in me.polygons:
        p.use_smooth = True
    return obj


def main():
    clear_scene()
    slate_sculpt = make_mat("MAT_GraphiteSculpture", (0.28, 0.31, 0.38), roughness=0.28, metallic=0.68)
    pedestal_mat = make_mat("MAT_DarkPedestal", (0.06, 0.07, 0.09), roughness=0.35, metallic=0.72)
    lip_upper_mat = make_mat("MAT_LipUpper", (0.72, 0.76, 0.84), roughness=0.26, metallic=0.45)
    roi_mat = make_mat("MAT_MouthROI", (1.0, 0.23, 0.11), roughness=0.20, emission=(1.0, 0.23, 0.11), emission_strength=3.2)
    lm_mat = make_mat("MAT_LandmarkNode", (1.0, 0.36, 0.22), roughness=0.18, emission=(1.0, 0.36, 0.22), emission_strength=2.8)
    lm_cool = make_mat("MAT_LandmarkFace", (0.65, 0.82, 1.0), roughness=0.20, emission=(0.65, 0.82, 1.0), emission_strength=1.4)

    head_root = bpy.data.objects.new("HEAD_Root", None)
    bpy.context.collection.objects.link(head_root)

    # Pedestal ring
    bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=0.86, depth=0.14, location=(0, 0.12, -1.25))
    ped = bpy.context.active_object
    ped.name = "HEAD_Pedestal"
    ped.data.materials.append(pedestal_mat)
    bpy.ops.object.shade_smooth()

    # Sleek continuous sculpted head
    head = build_sculpted_head_mesh("HEAD_Cranium", slate_sculpt)
    head.parent = head_root

    # Articulable minimal lip strips (animated in Three.js for silent speech)
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, -0.84, -0.30))
    lu = bpy.context.active_object
    lu.name = "LIP_Upper"
    lu.scale = (0.42, 0.08, 0.036)
    bpy.ops.object.transform_apply(scale=True)
    lu.modifiers.new("Bevel", "BEVEL").width = 0.014
    lu.data.materials.append(lip_upper_mat)
    lu.parent = head_root

    jaw_pivot = bpy.data.objects.new("HEAD_Jaw", None)
    bpy.context.collection.objects.link(jaw_pivot)
    jaw_pivot.location = (0, -0.84, -0.38)
    jaw_pivot.parent = head_root
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, 0, 0))
    ll = bpy.context.active_object
    ll.name = "LIP_Lower"
    ll.scale = (0.38, 0.08, 0.038)
    bpy.ops.object.transform_apply(scale=True)
    ll.modifiers.new("Bevel", "BEVEL").width = 0.014
    ll.data.materials.append(lip_upper_mat)
    ll.parent = jaw_pivot

    # Precision Mouth ROI bounding box hovering cleanly in front of the lips
    roi_grp = bpy.data.objects.new("ROI_Mouth", None)
    bpy.context.collection.objects.link(roi_grp)
    roi_grp.location = (0, -0.96, -0.34)
    bars = [
        (0, 0, 0.19, 0.72, 0.018),
        (0, 0, -0.19, 0.72, 0.018),
        (-0.35, 0, 0, 0.018, 0.40),
        (0.35, 0, 0, 0.018, 0.40),
    ]
    for i, (bx, by, bz, bw, bh) in enumerate(bars):
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(bx, by, bz))
        b = bpy.context.active_object
        b.name = f"ROI_Bar_{i}"
        b.scale = (bw, 0.018, bh)
        bpy.ops.object.transform_apply(scale=True)
        b.data.materials.append(roi_mat)
        b.parent = roi_grp

    # 16 Outer Lip Landmarks
    for i in range(16):
        a = (i / 16.0) * math.pi * 2.0
        lx = math.cos(a) * 0.25
        lz = -0.34 + math.sin(a) * 0.095
        bpy.ops.mesh.primitive_uv_sphere_add(segments=10, ring_count=8, radius=0.018, location=(lx, -0.94, lz))
        lm = bpy.context.active_object
        lm.name = f"LM_Lip_{i:02d}"
        lm.data.materials.append(lm_mat)
        lm.parent = head_root

    # Subtle eye-line, nose, and brow tracking dots
    for i, (fx, fy, fz) in enumerate([
        (-0.28, -0.78, 0.14), (0.28, -0.78, 0.14), (0.0, -1.03, -0.02),
        (-0.48, -0.68, 0.30), (0.48, -0.68, 0.30), (0.0, -0.84, 0.32),
        (-0.56, -0.56, -0.10), (0.56, -0.56, -0.10),
    ]):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=10, ring_count=8, radius=0.015, location=(fx, fy, fz))
        lm = bpy.context.active_object
        lm.name = f"LM_Face_{i:02d}"
        lm.data.materials.append(lm_cool)
        lm.parent = head_root

    world = bpy.data.worlds.new("Studio")
    bpy.context.scene.world = world
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs[0].default_value = (0.008, 0.009, 0.014, 1.0)

    def add_area(loc, target, energy, size, color=(1, 1, 1)):
        bpy.ops.object.light_add(type="AREA", location=loc)
        l = bpy.context.active_object
        l.data.energy = energy
        l.data.size = size
        l.data.color = color
        l.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()

    add_area((-2.8, -3.0, 2.2), (0, -0.4, 0.0), 180, 2.6, (0.90, 0.95, 1.0))
    add_area((3.2, -1.8, 1.2), (0, -0.5, -0.2), 140, 2.4, (1.0, 0.36, 0.22))
    add_area((0.0, 3.2, 2.8), (0, 0, 0.1), 160, 3.2, (0.68, 0.84, 1.0))

    bpy.ops.object.camera_add(location=(1.85, -3.9, 0.35))
    cam = bpy.context.active_object
    cam.data.lens = 50
    cam.rotation_euler = (Vector((0, -0.25, -0.05)) - cam.location).to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.camera = cam

    blend_path = os.path.join(SRC_DIR, "readlips_head.blend")
    glb_path = os.path.join(EXP_DIR, "readlips_head.glb")
    bpy.ops.wm.save_as_mainfile(filepath=blend_path)
    bpy.ops.export_scene.gltf(filepath=glb_path, export_format="GLB", use_selection=False, export_apply=True)

    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "GPU"
    sc.cycles.samples = 48
    sc.cycles.use_denoising = True
    sc.render.resolution_x = 1280
    sc.render.resolution_y = 720
    sc.render.filepath = os.path.join(PRV_DIR, "readlips_preview.png")
    bpy.ops.render.render(write_still=True)
    print("ReadLips sleek sculpture built & exported:", glb_path)


if __name__ == "__main__":
    main()
