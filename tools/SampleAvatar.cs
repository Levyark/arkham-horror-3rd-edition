// Ferramenta de Editor. Usa somente o Animator e a malha do bundle local.
using System;
using System.Linq;
using System.IO;
using UnityEngine;
using UnityEngine.Playables;
using UnityEngine.Animations;
using Object = UnityEngine.Object;
public static class SampleAvatar {
 public static void Run(){
  var path=Environment.GetEnvironmentVariable("AH_CLIP_DIR");
  var bundle=AssetBundle.LoadFromFile(File.ReadAllText(Path.Combine(path,"source.txt")).Trim());
  if(!bundle)throw new Exception("Bundle indisponível");
  var prefab=bundle.LoadAllAssets<GameObject>().First(x=>x.GetComponentInChildren<Animator>(true));
  var root=Object.Instantiate(prefab);
  var anim=root.GetComponentInChildren<Animator>(true);
  var skin=root.GetComponentsInChildren<SkinnedMeshRenderer>(true).OrderByDescending(x=>x.bones.Length).First();
  var bones=skin.bones;
  var bind=skin.sharedMesh.bindposes;
  var clips=anim.runtimeAnimatorController.animationClips.Distinct().ToArray();
  Debug.Log("AH avatar "+anim.avatar+" humanoid "+anim.isHuman+" bones "+bones.Length+" clips "+clips.Length);
  anim.cullingMode=AnimatorCullingMode.AlwaysAnimate;
  anim.applyRootMotion=false;
  anim.runtimeAnimatorController=null;
  using(var file=new BinaryWriter(File.Create(Path.Combine(path,"motions.bin")))){
   file.Write(bones.Length);
   foreach(var bone in bones)file.Write(bone.name);
   file.Write(clips.Length);
   foreach(var clip in clips){
    var graph=PlayableGraph.Create("Sample");
    try{
     anim.Rebind();
     graph.SetTimeUpdateMode(DirectorUpdateMode.Manual);
     var output=AnimationPlayableOutput.Create(graph,"Output",anim);
     var playable=AnimationClipPlayable.Create(graph,clip);
     output.SetSourcePlayable(playable);
     playable.SetSpeed(0);
     graph.Play();
     int count=Mathf.CeilToInt(clip.length*30)+1;
     file.Write(clip.name);file.Write(count);file.Write(clip.length);
     Debug.Log("AH clip "+clip.name+" "+count);
     for(int f=0;f<count;f++){
      playable.SetTime((double)clip.length*f/(count-1));
      graph.Evaluate(0);
      var inverse=skin.transform.worldToLocalMatrix;
      for(int i=0;i<bones.Length;i++){
       var pose=inverse*bones[i].localToWorldMatrix*bind[i];
       for(int j=0;j<12;j++)file.Write(pose[j/4,j%4]);
      }
     }
    }finally{graph.Destroy();}
   }
  }
  Object.DestroyImmediate(root);
  bundle.Unload(true);
 }
}
