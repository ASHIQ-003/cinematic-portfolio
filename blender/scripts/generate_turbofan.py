"""
TurbofanGuard — High-Fidelity Cutaway Axial Turbofan Engine Generator (Blender 5.x bpy)
Produces:
  - blender/source/turbofan_guard.blend (editable source file)
  - blender/exports/turbofan_guard.glb (hierarchy-preserved glTF binary)
  - blender/previews/turbofan_hero.png (assembled 3/4 cutaway studio render)
  - blender/previews/turbofan_exploded.png (exploded axial stages studio render)
  - blender/previews/turbofan_detail.png (combustor & compressor close-up render)

Run with:
  blender --background --python blender/scripts/generate_turbofan.py
"""

import math
import os
import sys

import bmesh
import bpy
from mathutils import Euler, Matrix, Vector

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
ROOT_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, ".."))
SRC_DIR = os.path.join(ROOT_DIR, "source")
EXP_DIR = os.path.join(ROOT_DIR, "exports")
PRV_DIR = os.path.join(ROOT_DIR, "previews")

for d in (SRC_DIR, EXP_DIR, PRV_DIR):
    os.makedirs(d, exist_ok=True)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_pbr_material(
    name,
    base_color=(0.7, 0.72, 0.76, 1.0),
    metallic=0.85,
    roughness=0.25,
    emission_color=None,
    emission_strength=0.0,
    coat_weight=0.0,
    noise_scale=60.0,
    roughness_var=0.08,
    bump_strength=0.03,
):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    out.location = (600, 0)

    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.location = (250, 0)
    bsdf.inputs["Base Color"].default_value = base_color
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = coat_weight
    if emission_color and "Emission Color" in bsdf.inputs:
        bsdf.inputs["Emission Color"].default_value = emission_color
        bsdf.inputs["Emission Strength"].default_value = emission_strength

    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    # Subtle anisotropic-style procedural roughness/bump variation for realism
    if roughness_var > 0.0 and emission_strength == 0.0:
        tex_coord = nt.nodes.new("ShaderNodeTexCoord")
        tex_coord.location = (-600, -150)

        mapping = nt.nodes.new("ShaderNodeMapping")
        mapping.location = (-400, -150)
        mapping.inputs["Scale"].default_value = (1.0, 12.0, 1.0)
        nt.links.new(tex_coord.outputs["Object"], mapping.inputs["Vector"])

        noise = nt.nodes.new("ShaderNodeTexNoise")
        noise.location = (-200, -150)
        noise.inputs["Scale"].default_value = noise_scale
        noise.inputs["Detail"].default_value = 6.0
        nt.links.new(mapping.outputs["Vector"], noise.inputs["Vector"])

        map_range = nt.nodes.new("ShaderNodeMapRange")
        map_range.location = (0, -120)
        map_range.inputs["From Min"].default_value = 0.25
        map_range.inputs["From Max"].default_value = 0.75
        map_range.inputs["To Min"].default_value = max(0.05, roughness - roughness_var)
        map_range.inputs["To Max"].default_value = min(0.95, roughness + roughness_var)
        nt.links.new(noise.outputs["Fac"], map_range.inputs["Value"])
        nt.links.new(map_range.outputs["Result"], bsdf.inputs["Roughness"])

        if bump_strength > 0.0:
            bump = nt.nodes.new("ShaderNodeBump")
            bump.location = (30, -320)
            bump.inputs["Strength"].default_value = bump_strength
            bump.inputs["Distance"].default_value = 0.002
            nt.links.new(noise.outputs["Fac"], bump.inputs["Height"])
            nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])

    return mat


def set_smooth(obj):
    if obj.type != "MESH" or not obj.data.polygons:
        return
    obj.data.polygons.foreach_set("use_smooth", [True] * len(obj.data.polygons))
    obj.data.update()


def create_empty(name, parent=None, location=(0, 0, 0)):
    empty = bpy.data.objects.new(name, None)
    empty.location = location
    bpy.context.collection.objects.link(empty)
    if parent:
        empty.parent = parent
    return empty


def create_revolved_profile(name, profile_rz, segments=64, start_angle=0.0, sweep_angle=2 * math.pi, material=None, parent=None):
    """Revolve a closed or open (radius, z) profile around the Z axis."""
    bm = bmesh.new()
    is_full = abs(sweep_angle - 2 * math.pi) < 1e-4
    ring_count = segments if is_full else segments + 1

    rings = []
    for i in range(ring_count):
        ang = start_angle + (i / segments) * sweep_angle
        ca, sa = math.cos(ang), math.sin(ang)
        ring = []
        for r, z in profile_rz:
            ring.append(bm.verts.new((r * ca, r * sa, z)))
        rings.append(ring)

    bm.verts.ensure_lookup_table()
    n_pts = len(profile_rz)
    for i in range(segments):
        r1 = rings[i]
        r2 = rings[(i + 1) % ring_count]
        for j in range(n_pts - 1):
            v1, v2, v3, v4 = r1[j], r2[j], r2[j + 1], r1[j + 1]
            if (v1.co - v2.co).length < 1e-6 and (v3.co - v4.co).length < 1e-6:
                continue
            try:
                bm.faces.new((v1, v2, v3, v4))
            except ValueError:
                pass

    # Cap cutaway ends when open sweep
    if not is_full and n_pts >= 3:
        for ring, flip in ((rings[0], True), (rings[-1], False)):
            verts = list(reversed(ring)) if flip else list(ring)
            try:
                bm.faces.new(verts)
            except ValueError:
                pass

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    if material:
        obj.data.materials.append(material)
    if parent:
        obj.parent = parent
    set_smooth(obj)
    return obj


def create_airfoil_blade_mesh(name, r_root, r_tip, chord_root, chord_tip, twist_root_deg, twist_tip_deg, sweep_tip=0.0, thickness_ratio=0.09, span_steps=6, chord_steps=10):
    """Build a realistic twisted, swept, tapered NACA-like airfoil blade along +X (radial)."""
    bm = bmesh.new()
    sections = []

    for s in range(span_steps + 1):
        t = s / span_steps
        r = r_root + (r_tip - r_root) * t
        chord = chord_root + (chord_tip - chord_root) * t
        twist = math.radians(twist_root_deg + (twist_tip_deg - twist_root_deg) * t)
        sweep_z = sweep_tip * (t ** 1.7)
        lean_y = sweep_tip * 0.35 * math.sin(t * math.pi)
        thick = chord * thickness_ratio * (1.2 - 0.55 * t)

        ct, st = math.cos(twist), math.sin(twist)
        loop = []
        # Upper and lower airfoil contour
        for k in range(chord_steps):
            u = k / chord_steps
            # Cosine spacing for crisp leading/trailing edges
            x_c = 0.5 * (1 - math.cos(2 * math.pi * u))
            side = 1.0 if u < 0.5 else -1.0
            xc_norm = x_c if u <= 0.5 else x_c
            yt = 5.0 * thick * (
                0.2969 * math.sqrt(max(xc_norm, 0.0))
                - 0.1260 * xc_norm
                - 0.3516 * (xc_norm ** 2)
                + 0.2843 * (xc_norm ** 3)
                - 0.1015 * (xc_norm ** 4)
            )
            camber = 0.045 * chord * 4.0 * xc_norm * (1.0 - xc_norm)
            local_z = (xc_norm - 0.45) * chord
            local_y = camber + side * yt

            # Twist around radial X axis
            ry = local_y * ct - local_z * st + lean_y
            rz = local_y * st + local_z * ct + sweep_z
            loop.append(bm.verts.new((r, ry, rz)))
        sections.append(loop)

    n_loop = chord_steps
    for s in range(span_steps):
        l1, l2 = sections[s], sections[s + 1]
        for k in range(n_loop):
            kn = (k + 1) % n_loop
            try:
                bm.faces.new((l1[k], l1[kn], l2[kn], l2[k]))
            except ValueError:
                pass

    # Cap root and tip
    try:
        bm.faces.new(list(reversed(sections[0])))
        bm.faces.new(sections[-1])
    except ValueError:
        pass

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    return mesh


def add_blade_ring(name, count, z_pos, r_root, r_tip, chord_root, chord_tip, twist_root, twist_tip, sweep_tip, material, parent, thickness=0.09, leading_edge_mat=None):
    stage_empty = create_empty(name, parent=parent, location=(0, 0, z_pos))
    blade_mesh = create_airfoil_blade_mesh(
        f"{name}_BladeMesh",
        r_root=r_root,
        r_tip=r_tip,
        chord_root=chord_root,
        chord_tip=chord_tip,
        twist_root_deg=twist_root,
        twist_tip_deg=twist_tip,
        sweep_tip=sweep_tip,
        thickness_ratio=thickness,
    )
    blade_mesh.materials.append(material)

    for i in range(count):
        ang = (i / count) * 2.0 * math.pi
        b_obj = bpy.data.objects.new(f"{name}_B{i:02d}", blade_mesh)
        b_obj.rotation_euler = (0, 0, ang)
        b_obj.parent = stage_empty
        bpy.context.collection.objects.link(b_obj)
        set_smooth(b_obj)

    # Leading-edge accent tip ring on fan if requested
    if leading_edge_mat is not None:
        ring = create_revolved_profile(
            f"{name}_ShroudRing",
            [
                (r_tip - 0.01, -0.025),
                (r_tip + 0.018, -0.025),
                (r_tip + 0.018, 0.025),
                (r_tip - 0.01, 0.025),
                (r_tip - 0.01, -0.025),
            ],
            segments=48,
            material=leading_edge_mat,
            parent=stage_empty,
        )
        _ = ring

    return stage_empty


def add_bolt_ring(name, count, radius, z_pos, bolt_r, bolt_len, material, parent, start_angle=0.0, sweep_angle=2 * math.pi):
    bm = bmesh.new()
    is_full = abs(sweep_angle - 2 * math.pi) < 1e-4
    n = count if is_full else count
    for i in range(n):
        ang = start_angle + (i / (count if is_full else max(1, count - 1))) * sweep_angle
        x, y = radius * math.cos(ang), radius * math.sin(ang)
        mat = Matrix.Translation((x, y, z_pos)) @ Matrix.Rotation(math.pi / 2, 4, "Y")
        bmesh.ops.create_cone(
            bm,
            cap_ends=True,
            cap_tris=False,
            segments=6,
            radius1=bolt_r,
            radius2=bolt_r,
            depth=bolt_len,
            matrix=mat,
        )
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.data.materials.append(material)
    obj.parent = parent
    bpy.context.collection.objects.link(obj)
    return obj


def build_turbofan():
    clear_scene()
    root = create_empty("ROOT_Turbofan")

    # Materials
    mat_titanium = make_pbr_material(
        "MAT_BrushedTitanium",
        base_color=(0.76, 0.80, 0.86, 1.0),
        metallic=0.95,
        roughness=0.22,
        noise_scale=90.0,
        roughness_var=0.08,
        bump_strength=0.025,
    )
    mat_fan_blade = make_pbr_material(
        "MAT_CarbonTitaniumBlade",
        base_color=(0.16, 0.18, 0.22, 1.0),
        metallic=0.82,
        roughness=0.20,
        coat_weight=0.5,
        noise_scale=110.0,
        roughness_var=0.06,
        bump_strength=0.015,
    )
    mat_nacelle_outer = make_pbr_material(
        "MAT_AnodizedNacelle",
        base_color=(0.14, 0.16, 0.21, 1.0),
        metallic=0.80,
        roughness=0.30,
        coat_weight=0.35,
        noise_scale=45.0,
        roughness_var=0.07,
        bump_strength=0.02,
    )
    mat_nacelle_cut = make_pbr_material(
        "MAT_CutawayEdgeVermilion",
        base_color=(0.76, 0.12, 0.04, 1.0),
        metallic=0.22,
        roughness=0.38,
        emission_color=(0.90, 0.12, 0.04, 1.0),
        emission_strength=0.12,
    )
    mat_inconel = make_pbr_material(
        "MAT_InconelHotSection",
        base_color=(0.50, 0.40, 0.34, 1.0),
        metallic=0.90,
        roughness=0.34,
        noise_scale=75.0,
        roughness_var=0.10,
        bump_strength=0.03,
    )
    mat_steel_comp = make_pbr_material(
        "MAT_CompressorSteel",
        base_color=(0.64, 0.69, 0.76, 1.0),
        metallic=0.92,
        roughness=0.26,
        noise_scale=100.0,
        roughness_var=0.06,
        bump_strength=0.02,
    )
    mat_combustor_glow = make_pbr_material(
        "MAT_CombustorIncandescent",
        base_color=(0.95, 0.13, 0.02, 1.0),
        metallic=0.12,
        roughness=0.40,
        emission_color=(1.0, 0.14, 0.02, 1.0),
        emission_strength=1.85,
    )
    mat_dark_liner = make_pbr_material(
        "MAT_AcousticLiner",
        base_color=(0.07, 0.08, 0.10, 1.0),
        metallic=0.55,
        roughness=0.55,
        noise_scale=140.0,
        roughness_var=0.12,
        bump_strength=0.06,
    )
    mat_brass_pipe = make_pbr_material(
        "MAT_HydraulicLine",
        base_color=(0.82, 0.64, 0.34, 1.0),
        metallic=0.92,
        roughness=0.24,
    )

    # Wider cutaway opening facing camera (165 deg solid shell = 195 deg open engineering reveal)
    cut_start = math.radians(65)
    cut_sweep = math.radians(165)

    # 1. STATIC: Outer Nacelle Cutaway with thick structural profile & flanged lip
    static_nacelle = create_empty("STATIC_NacelleCutaway", parent=root)
    nacelle_prof = [
        (1.02, 1.62),
        (1.08, 1.72),
        (1.19, 1.68),
        (1.30, 1.38),
        (1.34, 0.55),
        (1.30, -0.35),
        (1.22, -1.10),
        (1.08, -1.68),
        (0.95, -1.78),
        (0.90, -1.72),
        (1.02, -1.10),
        (1.12, -0.32),
        (1.14, 0.52),
        (1.12, 1.30),
        (1.02, 1.62),
    ]
    create_revolved_profile(
        "Nacelle_Shell",
        nacelle_prof,
        segments=72,
        start_angle=cut_start,
        sweep_angle=cut_sweep,
        material=mat_nacelle_outer,
        parent=static_nacelle,
    )
    # Bright brushed titanium intake lip ring
    lip_prof = [
        (1.02, 1.62),
        (1.08, 1.73),
        (1.19, 1.69),
        (1.22, 1.56),
        (1.10, 1.54),
        (1.02, 1.62),
    ]
    create_revolved_profile(
        "Nacelle_IntakeLip",
        lip_prof,
        segments=72,
        start_angle=cut_start,
        sweep_angle=cut_sweep,
        material=mat_titanium,
        parent=static_nacelle,
    )
    # Circumferential structural flange rings & bolts
    for fz, fr in ((1.35, 1.32), (0.55, 1.36), (-0.35, 1.32), (-1.10, 1.24)):
        flange_prof = [
            (fr - 0.04, fz - 0.035),
            (fr + 0.045, fz - 0.035),
            (fr + 0.045, fz + 0.035),
            (fr - 0.04, fz + 0.035),
            (fr - 0.04, fz - 0.035),
        ]
        create_revolved_profile(
            f"Nacelle_Flange_{fz:.2f}",
            flange_prof,
            segments=60,
            start_angle=cut_start,
            sweep_angle=cut_sweep,
            material=mat_titanium,
            parent=static_nacelle,
        )
        add_bolt_ring(
            f"Nacelle_Bolts_{fz:.2f}",
            28,
            fr + 0.015,
            fz,
            0.016,
            0.09,
            mat_steel_comp,
            static_nacelle,
            start_angle=cut_start + 0.05,
            sweep_angle=cut_sweep - 0.1,
        )

    # Inner core gas-path cutaway casing
    core_prof = [
        (0.76, 1.00),
        (0.68, 0.55),
        (0.60, 0.00),
        (0.64, -0.58),
        (0.72, -1.28),
        (0.68, -1.32),
        (0.59, -0.58),
        (0.55, 0.00),
        (0.63, 0.55),
        (0.71, 1.00),
        (0.76, 1.00),
    ]
    create_revolved_profile(
        "Core_CasingCutaway",
        core_prof,
        segments=64,
        start_angle=cut_start + 0.05,
        sweep_angle=cut_sweep - 0.1,
        material=mat_dark_liner,
        parent=static_nacelle,
    )

    # Highlighting cutaway accent strips along both cut edges
    for edge_ang, tag in ((cut_start, "A"), (cut_start + cut_sweep, "B")):
        ca, sa = math.cos(edge_ang), math.sin(edge_ang)
        bm = bmesh.new()
        mat = Matrix.Translation((ca * 1.19, sa * 1.19, 0.0)) @ Matrix.Rotation(edge_ang, 4, "Z")
        bmesh.ops.create_cube(bm, size=1.0, matrix=mat @ Matrix.Diagonal((0.18, 0.016, 2.85, 1.0)))
        m = bpy.data.meshes.new(f"CutEdge_{tag}")
        bm.to_mesh(m)
        bm.free()
        o = bpy.data.objects.new(f"CutEdge_{tag}", m)
        o.data.materials.append(mat_nacelle_cut)
        o.parent = static_nacelle
        bpy.context.collection.objects.link(o)

    # External hydraulic/fuel manifold pipes wrapped neatly around lower bypass casing
    static_piping = create_empty("STATIC_Piping", parent=root)
    for pi, (pr, pz, rad) in enumerate(((1.36, 0.18, 0.022), (1.33, -0.05, 0.016), (1.30, -0.72, 0.02))):
        curve_data = bpy.data.curves.new(f"ManifoldPipe_{pi}", type="CURVE")
        curve_data.dimensions = "3D"
        curve_data.bevel_depth = rad
        curve_data.bevel_resolution = 6
        spline = curve_data.splines.new("POLY")
        n_pts = 32
        spline.points.add(n_pts - 1)
        for k in range(n_pts):
            a = cut_start + 0.08 + (k / (n_pts - 1)) * (cut_sweep - 0.16)
            spline.points[k].co = (pr * math.cos(a), pr * math.sin(a), pz + math.sin(k * 0.5) * 0.03, 1.0)
        p_obj = bpy.data.objects.new(f"ManifoldPipe_{pi}", curve_data)
        p_obj.data.materials.append(mat_brass_pipe if pi == 0 else mat_titanium)
        p_obj.parent = static_piping
        bpy.context.collection.objects.link(p_obj)

    # 2. Central Drive Shafts (N1 Inner LP + N2 Outer HP spool)
    create_revolved_profile(
        "Core_DriveShaft_N1",
        [(0.0, -1.65), (0.12, -1.65), (0.12, 1.45), (0.0, 1.45), (0.0, -1.65)],
        segments=36,
        material=mat_titanium,
        parent=root,
    )
    create_revolved_profile(
        "Core_DriveShaft_N2",
        [(0.13, -0.88), (0.19, -0.88), (0.19, 0.42), (0.13, 0.42), (0.13, -0.88)],
        segments=36,
        material=mat_inconel,
        parent=root,
    )

    # 3. STAGE_NoseSpinner
    stage_nose = create_empty("STAGE_NoseSpinner", parent=root, location=(0, 0, 1.42))
    nose_prof = [
        (0.0, 0.78),
        (0.09, 0.68),
        (0.22, 0.46),
        (0.34, 0.18),
        (0.38, 0.0),
        (0.0, 0.0),
        (0.0, 0.78),
    ]
    create_revolved_profile("Spinner_Cone", nose_prof, segments=48, material=mat_titanium, parent=stage_nose)
    create_revolved_profile(
        "Spinner_VermilionBand",
        [(0.34, 0.06), (0.378, 0.06), (0.365, 0.14), (0.325, 0.14), (0.34, 0.06)],
        segments=48,
        material=mat_nacelle_cut,
        parent=stage_nose,
    )

    # 4. STAGE_Fan (22 wide-chord swept carbon-titanium airfoil blades)
    stage_fan = add_blade_ring(
        "STAGE_Fan",
        count=22,
        z_pos=1.22,
        r_root=0.36,
        r_tip=1.08,
        chord_root=0.22,
        chord_tip=0.34,
        twist_root=22.0,
        twist_tip=56.0,
        sweep_tip=-0.12,
        material=mat_fan_blade,
        parent=root,
        thickness=0.07,
    )
    create_revolved_profile(
        "Fan_HubDrum",
        [(0.12, -0.18), (0.37, -0.18), (0.37, 0.18), (0.12, 0.18), (0.12, -0.18)],
        segments=48,
        material=mat_titanium,
        parent=stage_fan,
    )
    add_bolt_ring("Fan_HubBolts", 14, 0.25, 0.19, 0.018, 0.04, mat_steel_comp, stage_fan)

    # 5. STAGE_LPC (3 low-pressure booster stages)
    stage_lpc = create_empty("STAGE_LPC", parent=root, location=(0, 0, 0.72))
    for i, (dz, r_out, cnt) in enumerate(((0.14, 0.72, 30), (0.0, 0.69, 34), (-0.14, 0.66, 36))):
        add_blade_ring(
            f"LPC_R{i+1}",
            count=cnt,
            z_pos=dz,
            r_root=0.29,
            r_tip=r_out,
            chord_root=0.095,
            chord_tip=0.08,
            twist_root=32.0,
            twist_tip=44.0,
            sweep_tip=-0.02,
            material=mat_steel_comp,
            parent=stage_lpc,
            thickness=0.085,
        )
        create_revolved_profile(
            f"LPC_Disk_{i+1}",
            [(0.13, dz - 0.045), (0.30, dz - 0.045), (0.30, dz + 0.045), (0.13, dz + 0.045), (0.13, dz - 0.045)],
            segments=36,
            material=mat_titanium,
            parent=stage_lpc,
        )

    # 6. STAGE_HPC (4 high-pressure compressor stages)
    stage_hpc = create_empty("STAGE_HPC", parent=root, location=(0, 0, 0.18))
    for i, (dz, r_out, cnt) in enumerate(((0.18, 0.62, 38), (0.06, 0.59, 42), (-0.06, 0.56, 44), (-0.18, 0.53, 46))):
        add_blade_ring(
            f"HPC_R{i+1}",
            count=cnt,
            z_pos=dz,
            r_root=0.27,
            r_tip=r_out,
            chord_root=0.072,
            chord_tip=0.06,
            twist_root=36.0,
            twist_tip=48.0,
            sweep_tip=0.0,
            material=mat_steel_comp,
            parent=stage_hpc,
            thickness=0.09,
        )
        create_revolved_profile(
            f"HPC_Disk_{i+1}",
            [(0.19, dz - 0.04), (0.28, dz - 0.04), (0.28, dz + 0.04), (0.19, dz + 0.04), (0.19, dz - 0.04)],
            segments=36,
            material=mat_titanium,
            parent=stage_hpc,
        )

    # 7. STAGE_Combustor (Annular flame liner + 18 radial fuel injector nozzles + incandescent core)
    stage_comb = create_empty("STAGE_Combustor", parent=root, location=(0, 0, -0.34))
    comb_outer = [
        (0.32, 0.24),
        (0.46, 0.26),
        (0.56, 0.14),
        (0.56, -0.18),
        (0.46, -0.26),
        (0.33, -0.24),
        (0.33, -0.18),
        (0.44, -0.19),
        (0.50, -0.12),
        (0.50, 0.12),
        (0.44, 0.19),
        (0.32, 0.18),
        (0.32, 0.24),
    ]
    create_revolved_profile(
        "Combustor_FlameLiner",
        comb_outer,
        segments=56,
        start_angle=cut_start + 0.08,
        sweep_angle=cut_sweep - 0.16,
        material=mat_inconel,
        parent=stage_comb,
    )
    create_revolved_profile(
        "Combustor_GlowCore",
        [(0.35, -0.16), (0.48, -0.16), (0.48, 0.14), (0.35, 0.14), (0.35, -0.16)],
        segments=48,
        material=mat_combustor_glow,
        parent=stage_comb,
    )
    # 18 radial fuel injector nozzles
    bm_inj = bmesh.new()
    for i in range(18):
        a = (i / 18) * 2.0 * math.pi
        m = Matrix.Translation((math.cos(a) * 0.42, math.sin(a) * 0.42, 0.24))
        bmesh.ops.create_cone(bm_inj, cap_ends=True, cap_tris=False, segments=10, radius1=0.028, radius2=0.042, depth=0.14, matrix=m)
    m_inj = bpy.data.meshes.new("Combustor_FuelNozzles")
    bm_inj.to_mesh(m_inj)
    bm_inj.free()
    o_inj = bpy.data.objects.new("Combustor_FuelNozzles", m_inj)
    o_inj.data.materials.append(mat_brass_pipe)
    o_inj.parent = stage_comb
    bpy.context.collection.objects.link(o_inj)

    # 8. STAGE_HPT (2 high-pressure turbine stages — Inconel)
    stage_hpt = create_empty("STAGE_HPT", parent=root, location=(0, 0, -0.80))
    for i, (dz, r_out, cnt) in enumerate(((0.09, 0.56, 36), (-0.09, 0.59, 34))):
        add_blade_ring(
            f"HPT_R{i+1}",
            count=cnt,
            z_pos=dz,
            r_root=0.28,
            r_tip=r_out,
            chord_root=0.088,
            chord_tip=0.082,
            twist_root=-34.0,
            twist_tip=-46.0,
            sweep_tip=0.02,
            material=mat_inconel,
            parent=stage_hpt,
            thickness=0.11,
        )
        create_revolved_profile(
            f"HPT_Disk_{i+1}",
            [(0.18, dz - 0.045), (0.29, dz - 0.045), (0.29, dz + 0.045), (0.18, dz + 0.045), (0.18, dz - 0.045)],
            segments=36,
            material=mat_inconel,
            parent=stage_hpt,
        )

    # 9. STAGE_LPT (3 low-pressure turbine stages)
    stage_lpt = create_empty("STAGE_LPT", parent=root, location=(0, 0, -1.24))
    for i, (dz, r_out, cnt) in enumerate(((0.16, 0.65, 38), (0.0, 0.70, 36), (-0.16, 0.74, 34))):
        add_blade_ring(
            f"LPT_R{i+1}",
            count=cnt,
            z_pos=dz,
            r_root=0.27,
            r_tip=r_out,
            chord_root=0.092,
            chord_tip=0.085,
            twist_root=-30.0,
            twist_tip=-44.0,
            sweep_tip=0.025,
            material=mat_titanium,
            parent=stage_lpt,
            thickness=0.095,
        )
        create_revolved_profile(
            f"LPT_Disk_{i+1}",
            [(0.12, dz - 0.045), (0.28, dz - 0.045), (0.28, dz + 0.045), (0.12, dz + 0.045), (0.12, dz - 0.045)],
            segments=36,
            material=mat_inconel,
            parent=stage_lpt,
        )

    # 10. STAGE_ExhaustCone
    stage_exhaust = create_empty("STAGE_ExhaustCone", parent=root, location=(0, 0, -1.62))
    cone_prof = [
        (0.0, -1.18),
        (0.14, -0.82),
        (0.28, -0.40),
        (0.36, 0.0),
        (0.0, 0.0),
        (0.0, -1.18),
    ]
    create_revolved_profile("Exhaust_TailCone", cone_prof, segments=48, material=mat_inconel, parent=stage_exhaust)

    return root, {
        "nose": stage_nose,
        "fan": stage_fan,
        "lpc": stage_lpc,
        "hpc": stage_hpc,
        "comb": stage_comb,
        "hpt": stage_hpt,
        "lpt": stage_lpt,
        "exhaust": stage_exhaust,
    }


def setup_studio_lighting_and_camera(scene):
    # Deep cinematic studio background
    world = bpy.data.worlds.new("StudioWorld")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs["Color"].default_value = (0.012, 0.014, 0.020, 1.0)
        bg.inputs["Strength"].default_value = 0.7

    def add_area_light(name, loc, rot_deg, energy, size, color):
        ld = bpy.data.lights.new(name=name, type="AREA")
        ld.energy = energy
        ld.size = size
        ld.color = color
        lo = bpy.data.objects.new(name=name, object_data=ld)
        lo.location = loc
        lo.rotation_euler = tuple(math.radians(a) for a in rot_deg)
        bpy.context.collection.objects.link(lo)
        return lo

    # Key, Fill, Cool Rim, Controlled Vermilion Core Glow
    add_area_light("KEY_Softbox", (4.8, -4.6, 4.2), (52, 0, 48), 460.0, 5.5, (1.0, 0.98, 0.96))
    add_area_light("FILL_Cool", (-5.2, -2.6, 2.2), (68, 0, -62), 230.0, 5.5, (0.78, 0.87, 1.0))
    add_area_light("RIM_Back", (-2.6, 4.8, 3.2), (-55, 0, -155), 390.0, 4.8, (0.70, 0.84, 1.0))

    pt_data = bpy.data.lights.new("GLOW_Combustor", type="POINT")
    pt_data.energy = 42.0
    pt_data.color = (1.0, 0.18, 0.04)
    pt_data.shadow_soft_size = 0.42
    pt_obj = bpy.data.objects.new("GLOW_Combustor", pt_data)
    pt_obj.location = (0.35, -0.35, -0.34)
    bpy.context.collection.objects.link(pt_obj)

    cam_data = bpy.data.cameras.new("Camera")
    cam_data.lens = 48.0
    cam = bpy.data.objects.new("Camera", cam_data)
    bpy.context.collection.objects.link(cam)
    scene.camera = cam
    return cam


def aim_camera(cam, pos, target):
    cam.location = Vector(pos)
    direction = Vector(target) - cam.location
    cam.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()


def configure_renderer(scene, width=1280, height=720, samples=32):
    scene.render.resolution_x = width
    scene.render.resolution_y = height
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.view_settings.view_transform = "AgX" if "AgX" in [i.identifier for i in scene.view_settings.bl_rna.properties["view_transform"].enum_items] else "Filmic"
    scene.view_settings.exposure = 0.15

    # Prefer Cycles with CUDA/OPTIX on RTX 3050 + denoising for clean studio renders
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
                    print(f"[TurbofanGuard] Using Cycles GPU backend: {backend}")
                    break
            except Exception:
                continue
        if not gpu_found:
            scene.cycles.device = "CPU"
            print("[TurbofanGuard] Using Cycles CPU")
    except Exception:
        scene.cycles.device = "CPU"


def main():
    root, stages = build_turbofan()
    scene = bpy.context.scene
    cam = setup_studio_lighting_and_camera(scene)
    configure_renderer(scene, width=1280, height=720, samples=64)

    # Save editable .blend source BEFORE rendering/exploding
    blend_path = os.path.join(SRC_DIR, "turbofan_guard.blend")
    bpy.ops.wm.save_as_mainfile(filepath=blend_path)
    print(f"[TurbofanGuard] Saved {blend_path}")

    # Export clean GLB (assembled hierarchy intact)
    glb_path = os.path.join(EXP_DIR, "turbofan_guard.glb")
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
    print(f"[TurbofanGuard] Exported {glb_path} ({os.path.getsize(glb_path) / 1024:.1f} KB)")

    # Orient engine horizontally ONLY for widescreen studio preview renders (keeps GLB Z-axial)
    root.rotation_euler = (0.0, math.pi / 2.0, 0.0)

    # Render 1: Hero Assembled Cutaway 3/4 (clean studio margins, full nose-to-exhaust visibility)
    cam.data.lens = 42.0
    aim_camera(cam, (3.4, -6.9, 1.85), (0.0, 0.0, 0.0))
    scene.render.filepath = os.path.join(PRV_DIR, "turbofan_hero.png")
    bpy.ops.render.render(write_still=True)

    # Render 2: Combustor & Compressor Close-Up Detail
    cam.data.lens = 50.0
    aim_camera(cam, (1.25, -2.95, 0.58), (-0.05, 0.0, 0.0))
    scene.render.filepath = os.path.join(PRV_DIR, "turbofan_detail.png")
    bpy.ops.render.render(write_still=True)

    # Render 3: Wide Separated Axial Exploded View (every stage unmistakably separated)
    stages["nose"].location.z += 1.45
    stages["fan"].location.z += 0.85
    stages["lpc"].location.z += 0.34
    stages["hpc"].location.z -= 0.08
    stages["comb"].location.z -= 0.62
    stages["hpt"].location.z -= 1.12
    stages["lpt"].location.z -= 1.62
    stages["exhaust"].location.z -= 2.22
    cam.data.lens = 40.0
    aim_camera(cam, (4.2, -9.8, 2.25), (0.0, 0.0, 0.0))
    scene.render.filepath = os.path.join(PRV_DIR, "turbofan_exploded.png")
    bpy.ops.render.render(write_still=True)

    print("[TurbofanGuard] All previews rendered successfully.")


if __name__ == "__main__":
    main()
