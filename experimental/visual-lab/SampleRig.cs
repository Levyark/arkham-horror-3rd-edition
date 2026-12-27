// Editor utility for isolated visual lab. Samples unified rig hierarchy, MeshRenderers,
// SkinnedMeshRenderers, rest bounding boxes, visibility toggles, and all AnimationClips.
using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Linq;
using UnityEditor;
using UnityEngine;
using UnityEngine.Animations;
using UnityEngine.Playables;
using Object = UnityEngine.Object;

public static class SampleRig
{
    [Serializable]
    private class Vec3Dto
    {
        public float x, y, z;
        public Vec3Dto() {}
        public Vec3Dto(Vector3 v) { x = v.x; y = v.y; z = v.z; }
    }

    [Serializable]
    private class NodeDto
    {
        public int index;
        public int parentIndex;
        public string name;
        public string hierarchyPath;
        public bool activeAtRest;
        public float[] restWorldMatrix; // 16 row-major floats
    }

    [Serializable]
    private class SmrDto
    {
        public int rendererIndex;
        public string hierarchyPath;
        public int nodeIndex;
        public string goName;
        public string meshName;
        public bool enabledAtRest;
        public bool activeAtRest;
        public int rootBoneNodeIndex;
        public int[] boneNodeIndices;
        public float[] bindposes; // boneCount * 16 row-major floats
        public int subMeshCount;
        public string[] materialNames;
    }

    [Serializable]
    private class MrDto
    {
        public int rendererIndex;
        public string hierarchyPath;
        public int nodeIndex;
        public string goName;
        public string meshName;
        public bool enabledAtRest;
        public bool activeAtRest;
        public int subMeshCount;
        public string[] materialNames;
    }

    [Serializable]
    private class ClipDto
    {
        public string name;
        public float duration;
        public int frameCount;
        public bool isHumanMotion;
        public bool hasLoopTime;
        public bool hasBounds0;
        public Vec3Dto bounds0Min;
        public Vec3Dto bounds0Max;
    }

    [Serializable]
    private class RigMetaDto
    {
        public string prefabName;
        public bool hasAnimator;
        public bool isHuman;
        public string avatarName;
        public int nodeCount;
        public int rendererCount;
        public bool hasRestBounds;
        public Vec3Dto restBoundsMin;
        public Vec3Dto restBoundsMax;
        public float restHeight;
        public List<NodeDto> nodes;
        public List<SmrDto> smrs;
        public List<MrDto> mrs;
        public List<ClipDto> clips;
    }

    private struct SavedLocalState
    {
        public Transform tr;
        public Vector3 pos;
        public Quaternion rot;
        public Vector3 scale;
        public bool activeSelf;
    }

    private static string GetHierarchyPath(Transform t, Transform root)
    {
        var parts = new List<string>();
        Transform cur = t;
        while (cur != null && cur != root)
        {
            parts.Add(cur.name);
            cur = cur.parent;
        }
        parts.Reverse();
        return string.Join("/", parts);
    }

    private static float[] MatrixToRowMajor(Matrix4x4 m)
    {
        var arr = new float[16];
        for (int r = 0; r < 4; r++)
            for (int c = 0; c < 4; c++)
                arr[r * 4 + c] = m[r, c];
        return arr;
    }

    private static void WriteMatrix3x4(BinaryWriter w, Matrix4x4 m)
    {
        for (int r = 0; r < 3; r++)
            for (int c = 0; c < 4; c++)
                w.Write(m[r, c]);
    }

    private static bool ComputeBounds(
        Transform wrapper,
        List<SkinnedMeshRenderer> smrs,
        List<MeshRenderer> mrs,
        bool onlyVisible,
        out Vector3 minV,
        out Vector3 maxV)
    {
        minV = new Vector3(float.PositiveInfinity, float.PositiveInfinity, float.PositiveInfinity);
        maxV = new Vector3(float.NegativeInfinity, float.NegativeInfinity, float.NegativeInfinity);
        bool any = false;
        Matrix4x4 invWrapper = wrapper.worldToLocalMatrix;

        foreach (var smr in smrs)
        {
            if (smr == null || smr.sharedMesh == null) continue;
            if (onlyVisible && (!smr.enabled || !smr.gameObject.activeInHierarchy)) continue;
            var baked = new Mesh();
            try
            {
                smr.BakeMesh(baked, true);
                var verts = baked.vertices;
                if (verts != null && verts.Length > 0)
                {
                    // BakeMesh produces vertices in smr.transform local space with scale applied when useScale=true;
                    // use TRS(pos, rot, 1) to map into world without double-scaling.
                    var m = invWrapper * Matrix4x4.TRS(smr.transform.position, smr.transform.rotation, Vector3.one);
                    for (int i = 0; i < verts.Length; i++)
                    {
                        var p = m.MultiplyPoint3x4(verts[i]);
                        minV = Vector3.Min(minV, p);
                        maxV = Vector3.Max(maxV, p);
                        any = true;
                    }
                }
            }
            catch
            {
                // Fallback to renderer.bounds if BakeMesh fails
                var b = smr.bounds;
                var corners = new[]
                {
                    new Vector3(b.min.x, b.min.y, b.min.z),
                    new Vector3(b.max.x, b.min.y, b.min.z),
                    new Vector3(b.min.x, b.max.y, b.min.z),
                    new Vector3(b.max.x, b.max.y, b.min.z),
                    new Vector3(b.min.x, b.min.y, b.max.z),
                    new Vector3(b.max.x, b.min.y, b.max.z),
                    new Vector3(b.min.x, b.max.y, b.max.z),
                    new Vector3(b.max.x, b.max.y, b.max.z),
                };
                foreach (var c in corners)
                {
                    var p = invWrapper.MultiplyPoint3x4(c);
                    minV = Vector3.Min(minV, p);
                    maxV = Vector3.Max(maxV, p);
                    any = true;
                }
            }
            finally
            {
                Object.DestroyImmediate(baked);
            }
        }

        foreach (var mr in mrs)
        {
            if (mr == null) continue;
            if (onlyVisible && (!mr.enabled || !mr.gameObject.activeInHierarchy)) continue;
            var mf = mr.GetComponent<MeshFilter>();
            if (mf == null || mf.sharedMesh == null) continue;
            var verts = mf.sharedMesh.vertices;
            if (verts == null || verts.Length == 0) continue;
            var m = invWrapper * mr.transform.localToWorldMatrix;
            for (int i = 0; i < verts.Length; i++)
            {
                var p = m.MultiplyPoint3x4(verts[i]);
                minV = Vector3.Min(minV, p);
                maxV = Vector3.Max(maxV, p);
                any = true;
            }
        }

        return any;
    }

    public static void Run()
    {
        var outDir = Environment.GetEnvironmentVariable("AH_CLIP_DIR");
        if (string.IsNullOrEmpty(outDir))
            throw new Exception("AH_CLIP_DIR not set");
        Directory.CreateDirectory(outDir);

        var sourceFile = Path.Combine(outDir, "source.txt");
        var bundlePath = File.ReadAllText(sourceFile).Trim();
        var bundle = AssetBundle.LoadFromFile(bundlePath);
        if (!bundle)
            throw new Exception("Failed to load AssetBundle from source.txt");

        GameObject wrapper = null;
        GameObject root = null;
        try
        {
            var prefabs = bundle.LoadAllAssets<GameObject>();
            GameObject chosenPrefab = prefabs.FirstOrDefault(p => p.GetComponentInChildren<Animator>(true) != null)
                ?? prefabs.FirstOrDefault(p => p.GetComponentInChildren<SkinnedMeshRenderer>(true) != null);
            if (!chosenPrefab)
                throw new Exception("No prefab with Animator or SkinnedMeshRenderer found in bundle");

            wrapper = new GameObject("__AH_LAB_WRAPPER__");
            wrapper.transform.position = Vector3.zero;
            wrapper.transform.rotation = Quaternion.identity;
            wrapper.transform.localScale = Vector3.one;

            root = Object.Instantiate(chosenPrefab, wrapper.transform, false);
            root.name = chosenPrefab.name;

            var anim = root.GetComponentInChildren<Animator>(true);
            var smrs = root.GetComponentsInChildren<SkinnedMeshRenderer>(true).ToList();
            var mrs = root.GetComponentsInChildren<MeshRenderer>(true).ToList();

            // Collect ALL transforms we need: every SMR transform + bones + rootBone, every MR transform,
            // plus every ancestor up to wrapper (excluding wrapper itself).
            var needed = new HashSet<Transform>();
            Action<Transform> addChain = t =>
            {
                var cur = t;
                while (cur != null && cur != wrapper.transform)
                {
                    needed.Add(cur);
                    cur = cur.parent;
                }
            };
            addChain(root.transform);
            if (anim != null) addChain(anim.transform);
            foreach (var smr in smrs)
            {
                addChain(smr.transform);
                if (smr.rootBone != null) addChain(smr.rootBone);
                if (smr.bones != null)
                    foreach (var b in smr.bones)
                        if (b != null) addChain(b);
            }
            foreach (var mr in mrs)
            {
                addChain(mr.transform);
            }

            // Also include all transforms under root if there are no huge extraneous hierarchies,
            // ordered parent-before-child via DFS.
            var ordered = new List<Transform>();
            Action<Transform> dfs = null;
            dfs = t =>
            {
                if (needed.Contains(t))
                    ordered.Add(t);
                for (int i = 0; i < t.childCount; i++)
                    dfs(t.GetChild(i));
            };
            dfs(root.transform);

            var indexByTr = new Dictionary<Transform, int>();
            for (int i = 0; i < ordered.Count; i++)
                indexByTr[ordered[i]] = i;

            // Save rest local states for restoration between clips
            var allChildTransforms = root.GetComponentsInChildren<Transform>(true);
            var savedTransforms = new List<SavedLocalState>(allChildTransforms.Length);
            foreach (var tr in allChildTransforms)
            {
                savedTransforms.Add(new SavedLocalState
                {
                    tr = tr,
                    pos = tr.localPosition,
                    rot = tr.localRotation,
                    scale = tr.localScale,
                    activeSelf = tr.gameObject.activeSelf
                });
            }

            var allRenderers = new List<Renderer>(smrs.Count + mrs.Count);
            var savedRendererEnabled = new List<bool>(smrs.Count + mrs.Count);
            foreach (var s in smrs) { allRenderers.Add(s); savedRendererEnabled.Add(s.enabled); }
            foreach (var m in mrs) { allRenderers.Add(m); savedRendererEnabled.Add(m.enabled); }

            var invWrapper = wrapper.transform.worldToLocalMatrix;

            // Capture rest metadata
            var meta = new RigMetaDto
            {
                prefabName = chosenPrefab.name,
                hasAnimator = anim != null,
                isHuman = anim != null && anim.isHuman,
                avatarName = anim != null && anim.avatar != null ? anim.avatar.name : "",
                nodeCount = ordered.Count,
                rendererCount = allRenderers.Count,
                nodes = new List<NodeDto>(ordered.Count),
                smrs = new List<SmrDto>(smrs.Count),
                mrs = new List<MrDto>(mrs.Count),
                clips = new List<ClipDto>(),
            };

            for (int i = 0; i < ordered.Count; i++)
            {
                var tr = ordered[i];
                int parentIdx = -1;
                if (tr.parent != null && tr.parent != wrapper.transform && indexByTr.TryGetValue(tr.parent, out var p))
                    parentIdx = p;
                meta.nodes.Add(new NodeDto
                {
                    index = i,
                    parentIndex = parentIdx,
                    name = tr.name,
                    hierarchyPath = GetHierarchyPath(tr, wrapper.transform),
                    activeAtRest = tr.gameObject.activeInHierarchy,
                    restWorldMatrix = MatrixToRowMajor(invWrapper * tr.localToWorldMatrix),
                });
            }

            int rIdx = 0;
            foreach (var smr in smrs)
            {
                var mesh = smr.sharedMesh;
                var bones = smr.bones ?? new Transform[0];
                var bindposes = mesh != null ? mesh.bindposes : new Matrix4x4[0];
                var boneIndices = new int[bones.Length];
                var flatBind = new float[bones.Length * 16];
                for (int b = 0; b < bones.Length; b++)
                {
                    boneIndices[b] = (bones[b] != null && indexByTr.TryGetValue(bones[b], out var bi)) ? bi : -1;
                    var bp = (b < bindposes.Length) ? bindposes[b] : Matrix4x4.identity;
                    var rm = MatrixToRowMajor(bp);
                    Array.Copy(rm, 0, flatBind, b * 16, 16);
                }
                meta.smrs.Add(new SmrDto
                {
                    rendererIndex = rIdx++,
                    hierarchyPath = GetHierarchyPath(smr.transform, wrapper.transform),
                    nodeIndex = indexByTr[smr.transform],
                    goName = smr.gameObject.name,
                    meshName = mesh != null ? mesh.name : "",
                    enabledAtRest = smr.enabled,
                    activeAtRest = smr.gameObject.activeInHierarchy,
                    rootBoneNodeIndex = (smr.rootBone != null && indexByTr.TryGetValue(smr.rootBone, out var rbi)) ? rbi : -1,
                    boneNodeIndices = boneIndices,
                    bindposes = flatBind,
                    subMeshCount = mesh != null ? mesh.subMeshCount : 0,
                    materialNames = smr.sharedMaterials.Select(mt => mt != null ? mt.name : "").ToArray(),
                });
            }

            foreach (var mr in mrs)
            {
                var mf = mr.GetComponent<MeshFilter>();
                var mesh = mf != null ? mf.sharedMesh : null;
                meta.mrs.Add(new MrDto
                {
                    rendererIndex = rIdx++,
                    hierarchyPath = GetHierarchyPath(mr.transform, wrapper.transform),
                    nodeIndex = indexByTr[mr.transform],
                    goName = mr.gameObject.name,
                    meshName = mesh != null ? mesh.name : "",
                    enabledAtRest = mr.enabled,
                    activeAtRest = mr.gameObject.activeInHierarchy,
                    subMeshCount = mesh != null ? mesh.subMeshCount : 0,
                    materialNames = mr.sharedMaterials.Select(mt => mt != null ? mt.name : "").ToArray(),
                });
            }

            // Measure rest bounds (visible renderers first; fallback to all if none enabled)
            Vector3 restMin, restMax;
            bool hasRest = ComputeBounds(wrapper.transform, smrs, mrs, true, out restMin, out restMax);
            if (!hasRest)
                hasRest = ComputeBounds(wrapper.transform, smrs, mrs, false, out restMin, out restMax);
            meta.hasRestBounds = hasRest;
            if (hasRest)
            {
                meta.restBoundsMin = new Vec3Dto(restMin);
                meta.restBoundsMax = new Vec3Dto(restMax);
                meta.restHeight = restMax.y - restMin.y;
            }

            // Collect unique AnimationClips from AnimatorController + LoadAllAssets<AnimationClip>
            var clipList = new List<AnimationClip>();
            var seenClips = new HashSet<int>();
            if (anim != null && anim.runtimeAnimatorController != null)
            {
                foreach (var c in anim.runtimeAnimatorController.animationClips)
                {
                    if (c != null && seenClips.Add(c.GetInstanceID()))
                        clipList.Add(c);
                }
            }
            foreach (var c in bundle.LoadAllAssets<AnimationClip>())
            {
                if (c != null && seenClips.Add(c.GetInstanceID()))
                    clipList.Add(c);
            }

            if (anim != null)
            {
                anim.cullingMode = AnimatorCullingMode.AlwaysAnimate;
                anim.applyRootMotion = false;
                anim.runtimeAnimatorController = null;
            }

            var binPath = Path.Combine(outDir, "rig_samples.bin");
            using (var bw = new BinaryWriter(File.Create(binPath)))
            {
                bw.Write(ordered.Count);
                bw.Write(allRenderers.Count);
                bw.Write(clipList.Count);

                foreach (var clip in clipList)
                {
                    // Restore rest state before sampling each clip
                    foreach (var st in savedTransforms)
                    {
                        st.tr.localPosition = st.pos;
                        st.tr.localRotation = st.rot;
                        st.tr.localScale = st.scale;
                        st.tr.gameObject.SetActive(st.activeSelf);
                    }
                    for (int i = 0; i < allRenderers.Count; i++)
                        allRenderers[i].enabled = savedRendererEnabled[i];

                    float duration = Math.Max(0f, clip.length);
                    int frameCount = duration > 0f ? Math.Max(2, Mathf.CeilToInt(duration * 30f) + 1) : 2;
                    var clipDto = new ClipDto
                    {
                        name = clip.name,
                        duration = duration,
                        frameCount = frameCount,
                        isHumanMotion = clip.isHumanMotion,
                        hasLoopTime = clip.isLooping,
                        hasBounds0 = false,
                    };

                    if (anim != null)
                    {
                        var graph = PlayableGraph.Create("LabSample");
                        try
                        {
                            anim.Rebind();
                            graph.SetTimeUpdateMode(DirectorUpdateMode.Manual);
                            var output = AnimationPlayableOutput.Create(graph, "Output", anim);
                            var playable = AnimationClipPlayable.Create(graph, clip);
                            output.SetSourcePlayable(playable);
                            playable.SetSpeed(0);
                            graph.Play();

                            for (int f = 0; f < frameCount; f++)
                            {
                                double t = duration > 0f ? (double)duration * f / (frameCount - 1) : 0.0;
                                playable.SetTime(t);
                                graph.Evaluate(0);

                                if (f == 0)
                                {
                                    Vector3 b0Min, b0Max;
                                    if (ComputeBounds(wrapper.transform, smrs, mrs, true, out b0Min, out b0Max))
                                    {
                                        clipDto.hasBounds0 = true;
                                        clipDto.bounds0Min = new Vec3Dto(b0Min);
                                        clipDto.bounds0Max = new Vec3Dto(b0Max);
                                    }
                                }

                                var invW = wrapper.transform.worldToLocalMatrix;
                                for (int n = 0; n < ordered.Count; n++)
                                    WriteMatrix3x4(bw, invW * ordered[n].localToWorldMatrix);
                                for (int r = 0; r < allRenderers.Count; r++)
                                {
                                    var rr = allRenderers[r];
                                    byte vis = (byte)((rr.enabled && rr.gameObject.activeInHierarchy) ? 1 : 0);
                                    bw.Write(vis);
                                }
                            }
                        }
                        finally
                        {
                            graph.Destroy();
                        }
                    }
                    else
                    {
                        for (int f = 0; f < frameCount; f++)
                        {
                            var invW = wrapper.transform.worldToLocalMatrix;
                            for (int n = 0; n < ordered.Count; n++)
                                WriteMatrix3x4(bw, invW * ordered[n].localToWorldMatrix);
                            for (int r = 0; r < allRenderers.Count; r++)
                            {
                                var rr = allRenderers[r];
                                byte vis = (byte)((rr.enabled && rr.gameObject.activeInHierarchy) ? 1 : 0);
                                bw.Write(vis);
                            }
                        }
                    }

                    meta.clips.Add(clipDto);
                    Debug.Log($"AHLAB clip={clip.name} dur={duration.ToString("F3", CultureInfo.InvariantCulture)} frames={frameCount}");
                }
            }

            var metaPath = Path.Combine(outDir, "rig_meta.json");
            File.WriteAllText(metaPath, JsonUtility.ToJson(meta, true));
            Debug.Log($"AHLAB DONE prefab={meta.prefabName} nodes={meta.nodeCount} smrs={meta.smrs.Count} mrs={meta.mrs.Count} clips={meta.clips.Count} restH={meta.restHeight.ToString("F4", CultureInfo.InvariantCulture)}");
        }
        finally
        {
            if (root != null) Object.DestroyImmediate(root);
            if (wrapper != null) Object.DestroyImmediate(wrapper);
            bundle.Unload(true);
        }
    }
}
