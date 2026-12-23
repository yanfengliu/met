"""Path-traces the light bake's scene in Blender's Cycles; run.ts writes the job and reads the pictures. blender -b --factory-startup -P cycles.py -- <folder>"""
import json
import math
import os
import sys
import time

import bpy
import mathutils
import numpy as np

folder = sys.argv[sys.argv.index("--") + 1]
job = json.load(open(os.path.join(folder, "job.json"), encoding="utf-8"))
started = time.time()


def say(text):
    print(f"met: {time.time() - started:.1f} s {text}", flush=True)


for thing in list(bpy.data.objects):
    bpy.data.objects.remove(thing)
scene = bpy.context.scene

# Their triangles: a corner and two edges, y up. Blender's z is up: (x, y, z) becomes (x, -z, y).
soup = np.fromfile(os.path.join(folder, "triangles.f32"), dtype=np.float32).reshape(-1, 9)
words = np.fromfile(os.path.join(folder, "words.u32"), dtype=np.uint32)
twins = np.fromfile(os.path.join(folder, "twins.u8"), dtype=np.uint8)
kinds = (words >> 24).astype(np.int32)
count = len(words)
a = soup[:, 0:3]
corners = np.stack([a, a + soup[:, 3:6], a + soup[:, 6:9]], axis=1).reshape(-1, 3)
corners = np.stack([corners[:, 0], -corners[:, 2], corners[:, 1]], axis=1).astype(np.float32)
mesh = bpy.data.meshes.new("museum")
mesh.vertices.add(count * 3)
mesh.vertices.foreach_set("co", corners.ravel())
mesh.loops.add(count * 3)
mesh.loops.foreach_set("vertex_index", np.arange(count * 3, dtype=np.int32))
mesh.polygons.add(count)
mesh.polygons.foreach_set("loop_start", np.arange(0, count * 3, 3, dtype=np.int32))
mesh.polygons.foreach_set("material_index", np.minimum(kinds, 6))
# Colours are kept as the square of a byte; a pane's two faces share what the pane passes.
rgb = np.stack([(words >> 16) & 255, (words >> 8) & 255, words & 255], axis=1).astype(np.float32) / 255.0
rgb = rgb * rgb
rgb[twins == 1] = np.sqrt(rgb[twins == 1])
colour = mesh.attributes.new("back", "FLOAT_COLOR", "FACE")
colour.data.foreach_set("color", np.concatenate([rgb, np.ones((count, 1), np.float32)], axis=1).astype(np.float32).ravel())
mesh.update()
mesh.validate()


def material(kind):
    m = bpy.data.materials.new(kind)
    m.use_nodes = True
    nodes, links = m.node_tree.nodes, m.node_tree.links
    nodes.clear()
    out = nodes.new("ShaderNodeOutputMaterial")
    paint = nodes.new("ShaderNodeAttribute")
    paint.attribute_name = "back"
    shader = nodes.new("ShaderNodeBsdfTransparent" if "glass" in kind.lower() or kind == "clear" else "ShaderNodeBsdfDiffuse")
    if kind != "diffuser":
        links.new(paint.outputs["Color"], shader.inputs["Color"])
    else:
        glow, both = nodes.new("ShaderNodeEmission"), nodes.new("ShaderNodeAddShader")
        glow.inputs["Strength"].default_value = job["glowMost"]
        links.new(paint.outputs["Color"], glow.inputs["Color"])
        shader.inputs["Color"].default_value = (job["panel"], job["panel"], job["panel"], 1)
        links.new(shader.outputs[0], both.inputs[0])
        links.new(glow.outputs[0], both.inputs[1])
        shader = both
    links.new(shader.outputs[0], out.inputs["Surface"])
    return m


for kind, _ in sorted(job["kinds"].items(), key=lambda item: item[1]):
    mesh.materials.append(material(kind))
scene.collection.objects.link(bpy.data.objects.new("museum", mesh))

width, height = job["sky"]
dome = bpy.data.images.new("sky", width, height, alpha=False, float_buffer=True)
dome.colorspace_settings.name = "Non-Color"
dome.pixels.foreach_set(np.fromfile(os.path.join(folder, "sky.f32"), dtype=np.float32))
world = bpy.data.worlds.new("sky")
world.use_nodes = True
scene.world = world
picture = world.node_tree.nodes.new("ShaderNodeTexEnvironment")
picture.image = dome
world.node_tree.links.new(picture.outputs["Color"], world.node_tree.nodes["Background"].inputs["Color"])

sun = bpy.data.lights.new("sun", "SUN")
strongest = max(job["sun"])
sun.energy = strongest
sun.color = [v / strongest for v in job["sun"]]
sun.angle = math.radians(0.53)
beam = bpy.data.objects.new("sun", sun)
x, y, z = job["toSun"]
beam.rotation_mode = "QUATERNION"
beam.rotation_quaternion = mathutils.Vector((x, -z, y)).to_track_quat("Z", "Y")
scene.collection.objects.link(beam)

scene.render.engine = "CYCLES"
cycles = scene.cycles
cycles.samples = job["samples"]
cycles.use_adaptive_sampling = False
cycles.use_denoising = True
cycles.max_bounces = 24
cycles.diffuse_bounces = 16
cycles.transparent_max_bounces = 64
cycles.sample_clamp_indirect = 0
cycles.sample_clamp_direct = 0
cycles.use_fast_gi = False
device = "CPU"
for kind in ("OPTIX", "CUDA"):
    try:
        preferences = bpy.context.preferences.addons["cycles"].preferences
        preferences.compute_device_type = kind
        preferences.get_devices()
        chosen = [d for d in preferences.devices if d.type == kind]
        for d in preferences.devices:
            d.use = d.type == kind
        if chosen:
            cycles.device = "GPU"
            device = f"{kind} {chosen[0].name}"
            break
    except (TypeError, KeyError):
        continue
say(f"{count} triangles, Blender {bpy.app.version_string}, {device}, {job['samples']} samples")

scene.render.resolution_x, scene.render.resolution_y = job["width"], job["height"]
scene.render.resolution_percentage = 100
scene.render.film_transparent = False
scene.view_settings.view_transform = "Raw"
scene.render.image_settings.file_format = "OPEN_EXR"
scene.render.image_settings.color_depth = "32"
for view in job["views"]:
    eye = bpy.data.cameras.new(view["name"])
    eye.sensor_fit = "VERTICAL"
    eye.angle_y = math.radians(view["fov"])
    eye.clip_start, eye.clip_end = 0.05, 3000
    stand = bpy.data.objects.new(view["name"], eye)
    (fx, fy, fz), (tx, ty, tz) = view["from"], view["to"]
    stand.location = (fx, -fz, fy)
    stand.rotation_mode = "QUATERNION"
    stand.rotation_quaternion = (mathutils.Vector((tx, -tz, ty)) - stand.location).to_track_quat("-Z", "Y")
    scene.collection.objects.link(stand)
    scene.camera = stand
    path = os.path.join(folder, view["name"] + ".exr")
    scene.render.filepath = path
    before = time.time()
    bpy.ops.render.render(write_still=True)
    done = bpy.data.images.load(path)
    done.colorspace_settings.name = "Non-Color"
    pixels = np.empty(job["width"] * job["height"] * 4, dtype=np.float32)
    done.pixels.foreach_get(pixels)
    pixels.tofile(os.path.join(folder, view["name"] + ".f32"))
    say(f"{view['name']} in {time.time() - before:.1f} s, mean {pixels.reshape(-1, 4)[:, 1].mean():.4f}")
