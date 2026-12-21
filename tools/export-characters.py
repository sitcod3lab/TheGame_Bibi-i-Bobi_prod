"""Export the same procedural meshes used by the game as skinned GLB files."""
import bpy
import sys
import array
from pathlib import Path

args = sys.argv[sys.argv.index("--") + 1:]
source, output, *ids = args
output = Path(output)

def linear(c):
    return c / 12.92 if c < 0.04045 else ((c + 0.055) / 1.055) ** 2.4

def smooth(a, b, x):
    t = max(0.0, min(1.0, (x-a)/(b-a)))
    return t*t*(3-2*t)

for name in ids:
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    values = array.array("f")
    with open(Path(source) / (name + ".bin"), "rb") as f:
        values.frombytes(f.read())
    verts, colors, faces, lookup = [], [], [], {}
    indices = []
    for i in range(0, len(values), 6):
        x, y, z, r, g, b = values[i:i+6]
        key = tuple(round(v, 5) for v in (x,y,z,r,g,b))
        if key not in lookup:
            lookup[key] = len(verts)
            verts.append((x,-z,y))
            colors.append((linear(r),linear(g),linear(b),1.0))
        indices.append(lookup[key])
    for i in range(0, len(indices), 3):
        a,b,c = indices[i:i+3]
        if len({a,b,c}) == 3:
            faces.append((c,b,a))
    mesh = bpy.data.meshes.new(name + "_mesh")
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    for p in mesh.polygons:
        p.use_smooth = True
    attr = mesh.color_attributes.new(name="Color", type="FLOAT_COLOR", domain="POINT")
    attr.data.foreach_set("color", [v for color in colors for v in color])
    mat = bpy.data.materials.new(name + "_paint")
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    vc = nodes.new("ShaderNodeVertexColor")
    vc.layer_name = "Color"
    bsdf = nodes.get("Principled BSDF")
    bsdf.inputs["Roughness"].default_value = .72
    mat.node_tree.links.new(vc.outputs["Color"], bsdf.inputs["Base Color"])
    obj.data.materials.append(mat)
    arm = bpy.data.armatures.new(name + "_skeleton")
    rig = bpy.data.objects.new(name + "_rig", arm)
    bpy.context.collection.objects.link(rig)
    bpy.context.view_layer.objects.active = rig
    rig.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    specs = [
      ("Root", (0,0,0), (0,0,.25), None),
      ("Spine", (0,0,.75), (0,0,1.22), "Root"),
      ("Head", (0,0,1.22), (0,0,1.85), "Spine"),
      ("Arm.L", (.23,0,1.12), (.32,0,.79), "Spine"),
      ("Arm.R", (-.23,0,1.12), (-.32,0,.79), "Spine"),
      ("Leg.L", (.11,0,.78), (.11,0,.08), "Root"),
      ("Leg.R", (-.11,0,.78), (-.11,0,.08), "Root")]
    for bone, head, tail, parent in specs:
        b = arm.edit_bones.new(bone)
        b.head, b.tail = head, tail
        if parent:
            b.parent = arm.edit_bones[parent]
    bpy.ops.object.mode_set(mode="OBJECT")
    groups = {bone: obj.vertex_groups.new(name=bone) for bone, *_ in specs}
    for i,(x,_,y) in enumerate(verts):
        side = ".L" if x >= 0 else ".R"
        head = smooth(1.16,1.32,y)
        armw = (1-head)*smooth(.20,.31,abs(x))*smooth(.72,.88,y)
        leg = (1-smooth(.68,.84,y))*(1-armw)
        weights = {"Head":head,"Arm"+side:armw,"Leg"+side:leg,
                   "Spine":max(0,1-head-armw-leg)}
        total = sum(weights.values())
        for bone, weight in weights.items():
            if weight > .001:
                groups[bone].add([i], weight/total, "REPLACE")
    modifier = obj.modifiers.new("Skin", "ARMATURE")
    modifier.object = rig
    obj.parent = rig
    bpy.ops.object.select_all(action="DESELECT")
    rig.select_set(True)
    obj.select_set(True)
    bpy.context.view_layer.objects.active = rig
    bpy.ops.export_scene.gltf(filepath=str(output / (name + ".glb")),
                              export_format="GLB", use_selection=True,
                              export_yup=True, export_skins=True)
    print("Exported", name, len(verts), len(faces))
