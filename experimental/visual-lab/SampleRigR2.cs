// Round 2 Unity Editor utility for isolated visual lab.
// 1. SampleRigR2.Run(): identical rig/matrix/visibility sampling as SampleRig.cs PLUS per-frame SMR BlendShape weights.
// 2. SampleRigR2.CaptureSourceBatch(): offscreen GPU Camera.Render() synchronized source captures (without -nographics).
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

public static class SampleRigR2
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
        public float[] restWorldMatrix;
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
        public float[] bindposes;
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

    [Serializable]
    private class BsClipDto
    {
        public string name;
        public int frameCount;
        public int byteOffset;
        public int floatCount;
        public float maxWeight;
    }

    [Serializable]
    private class BsEntryDto
    {
        public string goName;
        public string hierarchyPath;
        public string meshName;
        public string[] blendShapeNames;
        public List<BsClipDto> clips;
    }

    [Serializable]
    private class BsMetaDto
    {
        public List<BsEntryDto> entries;
    }

    [Serializable]
    private class CaptureShotDto
    {
        public string name;
        public string clipName;
        public float timeSec;
        public string view;
        public string[] hideGOs;
        public string[] showGOs;
    }

    [Serializable]
    private class CaptureModelJobDto
    {
        public string id;
        public string bundlePath;
        public string outDir;
        public float yawDeg;
        public List<CaptureShotDto> shots;
    }

    [Serializable]
    private class CaptureJobDto
    {
        public string reportPath;
        public int width;
        public int height;
        public List<CaptureModelJobDto> models;
    }

    [Serializable]
    private class CaptureShotResultDto
    {
        public string name;
        public string clipName;
        public float timeSec;
        public string view;
        public string pngPath;
        public bool ok;
        public float magentaPct;
        public float meanLuma;
        public string error;
    }

    [Serializable]
    private class CaptureModelResultDto
    {
        public string id;
        public bool ok;
        public string error;
        public List<string> missingShaders;
        public List<CaptureShotResultDto> shots;
    }

    [Serializable]
    private class CaptureReportDto
    {
        public bool ok;
        public string graphicsDeviceName;
        public string graphicsDeviceType;
        public int width;
        public int height;
        public List<CaptureModelResultDto> models;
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
            var b = smr.bounds;
            if (b.size.sqrMagnitude > 1e-8f)
            {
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
            int step = verts.Length > 2000 ? Math.Max(1, verts.Length / 1000) : 1;
            for (int i = 0; i < verts.Length; i += step)
            {
                var p = m.MultiplyPoint3x4(verts[i]);
                minV = Vector3.Min(minV, p);
                maxV = Vector3.Max(maxV, p);
                any = true;
            }
        }
        return any;
    }

    private static List<AnimationClip> CollectClips(AssetBundle bundle, Animator anim)
    {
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
        return clipList;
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

            wrapper = new GameObject("__AH_LAB_R2_WRAPPER__");
            wrapper.transform.position = Vector3.zero;
            wrapper.transform.rotation = Quaternion.identity;
            wrapper.transform.localScale = Vector3.one;

            root = Object.Instantiate(chosenPrefab, wrapper.transform, false);
            root.name = chosenPrefab.name;

            var anim = root.GetComponentInChildren<Animator>(true);
            var smrs = root.GetComponentsInChildren<SkinnedMeshRenderer>(true).ToList();
            var mrs = root.GetComponentsInChildren<MeshRenderer>(true).ToList();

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
                addChain(mr.transform);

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

            // Track initial BlendShape weights for clean reset between clips
            var bsSmrs = smrs.Where(s => s != null && s.sharedMesh != null && s.sharedMesh.blendShapeCount > 0).ToList();
            var savedBsWeights = new Dictionary<SkinnedMeshRenderer, float[]>();
            var bsEntries = new List<BsEntryDto>();
            foreach (var s in bsSmrs)
            {
                int cnt = s.sharedMesh.blendShapeCount;
                var w = new float[cnt];
                var names = new string[cnt];
                for (int k = 0; k < cnt; k++)
                {
                    w[k] = s.GetBlendShapeWeight(k);
                    names[k] = s.sharedMesh.GetBlendShapeName(k);
                }
                savedBsWeights[s] = w;
                bsEntries.Add(new BsEntryDto
                {
                    goName = s.gameObject.name,
                    hierarchyPath = GetHierarchyPath(s.transform, wrapper.transform),
                    meshName = s.sharedMesh.name,
                    blendShapeNames = names,
                    clips = new List<BsClipDto>(),
                });
            }

            var invWrapper = wrapper.transform.worldToLocalMatrix;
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

            var clipList = CollectClips(bundle, anim);
            if (anim != null)
            {
                anim.cullingMode = AnimatorCullingMode.AlwaysAnimate;
                anim.applyRootMotion = false;
                anim.runtimeAnimatorController = null;
            }

            var binPath = Path.Combine(outDir, "rig_samples.bin");
            var bsBinPath = Path.Combine(outDir, "rig_blendshapes.bin");
            int bsOffsetFloats = 0;

            using (var bw = new BinaryWriter(File.Create(binPath)))
            using (var bsw = new BinaryWriter(File.Create(bsBinPath)))
            {
                bw.Write(ordered.Count);
                bw.Write(allRenderers.Count);
                bw.Write(clipList.Count);

                foreach (var clip in clipList)
                {
                    foreach (var st in savedTransforms)
                    {
                        st.tr.localPosition = st.pos;
                        st.tr.localRotation = st.rot;
                        st.tr.localScale = st.scale;
                        st.tr.gameObject.SetActive(st.activeSelf);
                    }
                    for (int i = 0; i < allRenderers.Count; i++)
                        allRenderers[i].enabled = savedRendererEnabled[i];
                    foreach (var s in bsSmrs)
                    {
                        var orig = savedBsWeights[s];
                        for (int k = 0; k < orig.Length; k++)
                            s.SetBlendShapeWeight(k, orig[k]);
                    }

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

                    var bsFrameBuf = new float[bsSmrs.Count][];
                    var bsMaxW = new float[bsSmrs.Count];
                    for (int si = 0; si < bsSmrs.Count; si++)
                        bsFrameBuf[si] = new float[frameCount * bsSmrs[si].sharedMesh.blendShapeCount];

                    if (anim != null)
                    {
                        var graph = PlayableGraph.Create("LabSampleR2");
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
                                for (int si = 0; si < bsSmrs.Count; si++)
                                {
                                    var smr = bsSmrs[si];
                                    int M = smr.sharedMesh.blendShapeCount;
                                    int rowStart = f * M;
                                    for (int k = 0; k < M; k++)
                                    {
                                        float w01 = smr.GetBlendShapeWeight(k) * 0.01f;
                                        bsFrameBuf[si][rowStart + k] = w01;
                                        if (Mathf.Abs(w01) > bsMaxW[si]) bsMaxW[si] = Mathf.Abs(w01);
                                    }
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

                    for (int si = 0; si < bsSmrs.Count; si++)
                    {
                        var arr = bsFrameBuf[si];
                        int bo = bsOffsetFloats * 4;
                        for (int k = 0; k < arr.Length; k++)
                            bsw.Write(arr[k]);
                        bsOffsetFloats += arr.Length;
                        bsEntries[si].clips.Add(new BsClipDto
                        {
                            name = clip.name,
                            frameCount = frameCount,
                            byteOffset = bo,
                            floatCount = arr.Length,
                            maxWeight = bsMaxW[si],
                        });
                    }

                    meta.clips.Add(clipDto);
                    Debug.Log($"AHLABR2 clip={clip.name} dur={duration.ToString("F3", CultureInfo.InvariantCulture)} frames={frameCount}");
                }
            }

            File.WriteAllText(Path.Combine(outDir, "rig_meta.json"), JsonUtility.ToJson(meta, true));
            File.WriteAllText(Path.Combine(outDir, "rig_blendshapes.json"), JsonUtility.ToJson(new BsMetaDto { entries = bsEntries }, true));
            Debug.Log($"AHLABR2 DONE prefab={meta.prefabName} nodes={meta.nodeCount} smrs={meta.smrs.Count} mrs={meta.mrs.Count} clips={meta.clips.Count} bsSmrs={bsSmrs.Count}");
        }
        finally
        {
            if (root != null) Object.DestroyImmediate(root);
            if (wrapper != null) Object.DestroyImmediate(wrapper);
            bundle.Unload(true);
        }
    }

    public static void CaptureSourceBatch()
    {
        var jobPath = Environment.GetEnvironmentVariable("AH_CAPTURE_JOB");
        if (string.IsNullOrEmpty(jobPath) || !File.Exists(jobPath))
            throw new Exception("AH_CAPTURE_JOB missing or not found");
        var job = JsonUtility.FromJson<CaptureJobDto>(File.ReadAllText(jobPath));
        int width = job.width > 0 ? job.width : 960;
        int height = job.height > 0 ? job.height : 720;

        var report = new CaptureReportDto
        {
            ok = true,
            graphicsDeviceName = SystemInfo.graphicsDeviceName,
            graphicsDeviceType = SystemInfo.graphicsDeviceType.ToString(),
            width = width,
            height = height,
            models = new List<CaptureModelResultDto>(),
        };

        // Dedicated studio camera and lighting matching visual-lab viewer
        var rigGo = new GameObject("__AH_CAPTURE_RIG__");
        var camGo = new GameObject("__AH_CAPTURE_CAM__");
        camGo.transform.SetParent(rigGo.transform, false);
        var cam = camGo.AddComponent<Camera>();
        cam.clearFlags = CameraClearFlags.SolidColor;
        cam.backgroundColor = new Color(27f / 255f, 35f / 255f, 44f / 255f, 1f);
        cam.fieldOfView = 34f;
        cam.nearClipPlane = 0.05f;
        cam.farClipPlane = 200f;
        cam.allowHDR = false;

        RenderSettings.ambientMode = UnityEngine.Rendering.AmbientMode.Trilight;
        RenderSettings.ambientSkyColor = new Color(0.95f, 0.96f, 0.98f);
        RenderSettings.ambientEquatorColor = new Color(0.55f, 0.58f, 0.62f);
        RenderSettings.ambientGroundColor = new Color(0.24f, 0.27f, 0.30f);

        Action<string, Vector3, Color, float> addLight = (nm, dir, col, intensity) =>
        {
            var lgo = new GameObject(nm);
            lgo.transform.SetParent(rigGo.transform, false);
            lgo.transform.rotation = Quaternion.LookRotation(dir);
            var lt = lgo.AddComponent<Light>();
            lt.type = LightType.Directional;
            lt.color = col;
            lt.intensity = intensity;
            lt.shadows = LightShadows.None;
        };
        addLight("Key", new Vector3(-0.4f, -0.7f, -0.6f), new Color(1.0f, 0.96f, 0.90f), 1.35f);
        addLight("Fill", new Vector3(0.6f, -0.3f, -0.6f), new Color(1.0f, 0.92f, 0.82f), 0.45f);
        addLight("Rim", new Vector3(0.5f, -0.45f, 0.7f), new Color(0.76f, 0.86f, 0.97f), 0.65f);

        var rt = new RenderTexture(width, height, 24, RenderTextureFormat.ARGB32);
        var tex = new Texture2D(width, height, TextureFormat.RGB24, false);

        try
        {
            cam.targetTexture = rt;
            foreach (var mj in job.models)
            {
                var mrDto = new CaptureModelResultDto
                {
                    id = mj.id,
                    ok = true,
                    missingShaders = new List<string>(),
                    shots = new List<CaptureShotResultDto>(),
                };
                Directory.CreateDirectory(mj.outDir);

                AssetBundle bundle = null;
                GameObject wrapper = null;
                GameObject root = null;
                try
                {
                    bundle = AssetBundle.LoadFromFile(mj.bundlePath);
                    if (!bundle)
                        throw new Exception("Failed to load bundle");

                    var prefabs = bundle.LoadAllAssets<GameObject>();
                    var chosen = prefabs.FirstOrDefault(p => p.GetComponentInChildren<Animator>(true) != null)
                        ?? prefabs.FirstOrDefault(p => p.GetComponentInChildren<SkinnedMeshRenderer>(true) != null);
                    if (!chosen)
                        throw new Exception("No prefab found");

                    wrapper = new GameObject("__AH_CAP_WRAP__");
                    wrapper.transform.position = Vector3.zero;
                    wrapper.transform.rotation = Quaternion.Euler(0f, mj.yawDeg, 0f);
                    wrapper.transform.localScale = Vector3.one;
                    root = Object.Instantiate(chosen, wrapper.transform, false);
                    root.name = chosen.name;

                    var anim = root.GetComponentInChildren<Animator>(true);
                    var smrs = root.GetComponentsInChildren<SkinnedMeshRenderer>(true).ToList();
                    var mrs = root.GetComponentsInChildren<MeshRenderer>(true).ToList();
                    var allRenderers = new List<Renderer>();
                    var savedRendererEnabled = new List<bool>();
                    foreach (var s in smrs)
                    {
                        s.forceMatrixRecalculationPerRender = true;
                        s.updateWhenOffscreen = true;
                        allRenderers.Add(s);
                        savedRendererEnabled.Add(s.enabled);
                    }
                    foreach (var m in mrs)
                    {
                        allRenderers.Add(m);
                        savedRendererEnabled.Add(m.enabled);
                    }

                    // Check shaders
                    foreach (var rr in allRenderers)
                    {
                        if (rr.sharedMaterials == null) continue;
                        foreach (var mt in rr.sharedMaterials)
                        {
                            if (mt == null || mt.shader == null || mt.shader.name == "Hidden/InternalErrorShader" || !mt.shader.isSupported)
                            {
                                var desc = (mt != null ? mt.name : "null") + ":" + (mt != null && mt.shader != null ? mt.shader.name : "null");
                                if (!mrDto.missingShaders.Contains(desc))
                                    mrDto.missingShaders.Add(desc);
                            }
                        }
                    }

                    var allChildTrs = root.GetComponentsInChildren<Transform>(true);
                    var savedTrs = allChildTrs.Select(t => new SavedLocalState
                    {
                        tr = t,
                        pos = t.localPosition,
                        rot = t.localRotation,
                        scale = t.localScale,
                        activeSelf = t.gameObject.activeSelf,
                    }).ToList();

                    var bsSmrs = smrs.Where(s => s.sharedMesh != null && s.sharedMesh.blendShapeCount > 0).ToList();
                    var savedBs = bsSmrs.ToDictionary(
                        s => s,
                        s => Enumerable.Range(0, s.sharedMesh.blendShapeCount).Select(k => s.GetBlendShapeWeight(k)).ToArray()
                    );

                    var clips = CollectClips(bundle, anim);
                    if (anim != null)
                    {
                        anim.cullingMode = AnimatorCullingMode.AlwaysAnimate;
                        anim.applyRootMotion = false;
                        anim.runtimeAnimatorController = null;
                    }

                    // Compute base framing height from initial visible rest bounds
                    Vector3 baseMin, baseMax;
                    if (!ComputeBounds(wrapper.transform, smrs, mrs, true, out baseMin, out baseMax))
                        ComputeBounds(wrapper.transform, smrs, mrs, false, out baseMin, out baseMax);

                    foreach (var shot in mj.shots)
                    {
                        var sr = new CaptureShotResultDto
                        {
                            name = shot.name,
                            clipName = shot.clipName,
                            timeSec = shot.timeSec,
                            view = shot.view,
                            ok = false,
                        };
                        try
                        {
                            foreach (var st in savedTrs)
                            {
                                st.tr.localPosition = st.pos;
                                st.tr.localRotation = st.rot;
                                st.tr.localScale = st.scale;
                                st.tr.gameObject.SetActive(st.activeSelf);
                            }
                            for (int i = 0; i < allRenderers.Count; i++)
                                allRenderers[i].enabled = savedRendererEnabled[i];
                            foreach (var kv in savedBs)
                                for (int k = 0; k < kv.Value.Length; k++)
                                    kv.Key.SetBlendShapeWeight(k, kv.Value[k]);

                            if (shot.hideGOs != null && shot.hideGOs.Length > 0)
                            {
                                var hs = new HashSet<string>(shot.hideGOs);
                                foreach (var t in allChildTrs)
                                    if (hs.Contains(t.gameObject.name))
                                        t.gameObject.SetActive(false);
                            }
                            if (shot.showGOs != null && shot.showGOs.Length > 0)
                            {
                                var ss = new HashSet<string>(shot.showGOs);
                                foreach (var t in allChildTrs)
                                    if (ss.Contains(t.gameObject.name))
                                        t.gameObject.SetActive(true);
                            }

                            if (!string.IsNullOrEmpty(shot.clipName) && shot.clipName != "__rest__" && anim != null)
                            {
                                var clip = clips.FirstOrDefault(c => c.name == shot.clipName);
                                if (clip == null)
                                    throw new Exception($"Clip not found: {shot.clipName}");
                                var graph = PlayableGraph.Create("LabCap");
                                try
                                {
                                    anim.Rebind();
                                    graph.SetTimeUpdateMode(DirectorUpdateMode.Manual);
                                    var output = AnimationPlayableOutput.Create(graph, "Out", anim);
                                    var playable = AnimationClipPlayable.Create(graph, clip);
                                    output.SetSourcePlayable(playable);
                                    playable.SetSpeed(0);
                                    graph.Play();
                                    playable.SetTime(Math.Max(0.0, Math.Min(clip.length, shot.timeSec)));
                                    graph.Evaluate(0);
                                }
                                finally
                                {
                                    graph.Destroy();
                                }
                            }

                            // Re-apply GO hides/shows after PlayableGraph in case animation curves touched them
                            if (shot.hideGOs != null && shot.hideGOs.Length > 0)
                            {
                                var hs = new HashSet<string>(shot.hideGOs);
                                foreach (var t in allChildTrs)
                                    if (hs.Contains(t.gameObject.name))
                                        t.gameObject.SetActive(false);
                            }
                            if (shot.showGOs != null && shot.showGOs.Length > 0)
                            {
                                var ss = new HashSet<string>(shot.showGOs);
                                foreach (var t in allChildTrs)
                                    if (ss.Contains(t.gameObject.name))
                                        t.gameObject.SetActive(true);
                            }

                            // Frame using rest bounds so pose changes (e.g., death/sitting) remain visually comparable
                            Vector3 fMin = baseMin;
                            Vector3 fMax = baseMax;
                            float h = Math.Max(0.2f, fMax.y - fMin.y);
                            Vector3 center = 0.5f * (fMin + fMax);
                            float dist = Math.Max(0.8f, h * 2.15f);
                            if (shot.view == "face")
                            {
                                Vector3 target = new Vector3(center.x, fMin.y + h * 0.85f, center.z);
                                Vector3 camPos = new Vector3(center.x - h * 0.14f, fMin.y + h * 0.88f, center.z + h * 0.55f);
                                camGo.transform.position = camPos;
                                camGo.transform.LookAt(target, Vector3.up);
                            }
                            else
                            {
                                Vector3 target = new Vector3(center.x, fMin.y + h * 0.50f, center.z);
                                Vector3 camPos = new Vector3(center.x, fMin.y + h * 0.525f, center.z + dist);
                                camGo.transform.position = camPos;
                                camGo.transform.LookAt(target, Vector3.up);
                            }

                            cam.Render();
                            RenderTexture.active = rt;
                            tex.ReadPixels(new Rect(0, 0, width, height), 0, 0);
                            tex.Apply();
                            RenderTexture.active = null;

                            var pixels = tex.GetPixels32();
                            int mag = 0;
                            double lumaSum = 0.0;
                            for (int i = 0; i < pixels.Length; i++)
                            {
                                var px = pixels[i];
                                if (px.r > 220 && px.g < 45 && px.b > 220) mag++;
                                lumaSum += 0.299 * px.r + 0.587 * px.g + 0.114 * px.b;
                            }
                            sr.magentaPct = (float)(100.0 * mag / Math.Max(1, pixels.Length));
                            sr.meanLuma = (float)(lumaSum / Math.Max(1, pixels.Length));

                            var pngBytes = ImageConversion.EncodeToPNG(tex);
                            var pngPath = Path.Combine(mj.outDir, shot.name + ".png");
                            File.WriteAllBytes(pngPath, pngBytes);
                            sr.pngPath = pngPath;
                            sr.ok = true;
                        }
                        catch (Exception ex)
                        {
                            sr.ok = false;
                            sr.error = ex.Message;
                            mrDto.ok = false;
                        }
                        mrDto.shots.Add(sr);
                    }
                }
                catch (Exception ex)
                {
                    mrDto.ok = false;
                    mrDto.error = ex.Message;
                    report.ok = false;
                }
                finally
                {
                    if (root != null) Object.DestroyImmediate(root);
                    if (wrapper != null) Object.DestroyImmediate(wrapper);
                    if (bundle != null) bundle.Unload(true);
                }
                report.models.Add(mrDto);
                Debug.Log($"AHCAPR2 model={mj.id} ok={mrDto.ok} shots={mrDto.shots.Count} missingShaders={mrDto.missingShaders.Count}");
            }
        }
        finally
        {
            cam.targetTexture = null;
            RenderTexture.active = null;
            Object.DestroyImmediate(tex);
            rt.Release();
            Object.DestroyImmediate(rt);
            Object.DestroyImmediate(rigGo);
        }

        if (!string.IsNullOrEmpty(job.reportPath))
        {
            Directory.CreateDirectory(Path.GetDirectoryName(job.reportPath));
            File.WriteAllText(job.reportPath, JsonUtility.ToJson(report, true));
        }
        Debug.Log($"AHCAPR2 DONE ok={report.ok} gpu={report.graphicsDeviceName} type={report.graphicsDeviceType}");
    }
}
