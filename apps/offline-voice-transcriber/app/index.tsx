import React,{useEffect,useRef,useState} from 'react';
import {useRouter} from 'expo-router';
import {Alert,AppState,Pressable,ScrollView,Text,TextInput,View,useColorScheme} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useAudioStream,requestRecordingPermissionsAsync,useAudioPlayer,setAudioModeAsync} from 'expo-audio';
import * as Picker from 'expo-document-picker';
import * as Sharing from 'expo-sharing';
import * as Device from 'expo-device';
import Storage from 'expo-sqlite/kv-store';
import {File,Paths} from 'expo-file-system';
import {models,available,downloadModel,removeModel,type Model} from '../src/modelStore';
import {recommended,compatible,srt,type Segment} from '../src/policy';
import {transcribe} from '../src/transcribe';
const langs=[['auto','Auto'],['en','English'],['vi','Tiếng Việt'],['es','Español'],['fr','Français'],['de','Deutsch'],['ja','日本語'],['zh','中文'],['ko','한국어'],['pt','Português'],['hi','हिन्दी'],['id','Indonesia'],['th','ไทย'],['ar','العربية']] as const;
const memory=Device.totalMemory??null;
export default function Voice(){
 const router=useRouter();
 const dark=useColorScheme()==='dark', bg=dark?'#111918':'#F8F6F0', ink=dark?'#EAF3EE':'#18352D', muted=dark?'#A6C3B8':'#456359', panel=dark?'#21342F':'#FFFFFF', accent=dark?'#79D5B5':'#176B55';
 const [selected,setSelected]=useState('auto'),[source,setSource]=useState<{uri:string;name:string}|null>(null),[lang,setLang]=useState('auto'),[text,setText]=useState(''),[original,setOriginal]=useState(''),[segments,setSegments]=useState<Segment[]>([]),[status,setStatus]=useState('Ready • no account or audio upload'),[busy,setBusy]=useState(false),[pct,setPct]=useState(0),[show,setShow]=useState(false),[reviewed,setReviewed]=useState(false),[complete,setComplete]=useState(false),[recording,setRecording]=useState(false),[,bump]=useState(0);
 const running=useRef<AbortController|null>(null), locked=useRef(false), rec=useRef(false), audio=useRef<string|null>(null), timer=useRef<ReturnType<typeof setTimeout>|null>(null);
 const {stream}=useAudioStream({sampleRate:16000,channels:1,encoding:'int16'});
 const player=useAudioPlayer(source?.uri??null);
 const current=models.find(m=>m.id===(selected==='auto'?recommended(memory):selected)&&compatible(m.minGiB,memory)&&available(m))??models.find(m=>m.id===recommended(memory))!;
 useEffect(()=>{void Storage.getItem('voice-model').then(v=>{if(v&&models.some(m=>m.id===v))setSelected(v);}).catch(()=>{});},[]);
 const choose=(id:string)=>{setSelected(id);void Storage.setItem('voice-model',id).catch(()=>setStatus('Preference could not be saved.'));};
 const cleanSource=()=>{player.pause();if(audio.current){try{const f=new File(audio.current);if(f.exists)f.delete();}catch{/* Temporary-file cleanup is best-effort. */} audio.current=null;}};
 const clear=()=>{cleanSource();setSource(null);setText('');setOriginal('');setSegments([]);setComplete(false);setReviewed(false);};
 const replace=(uri:string,name:string)=>{clear();audio.current=uri;setSource({uri,name});setStatus('Ready to transcribe');};
 const stopRecord=async()=>{
  if(!rec.current)return;rec.current=false;if(timer.current)clearTimeout(timer.current);
  try{const result=await stream.stopFileRecordingAsync();replace(result.uri,'Microphone recording.wav');}
  catch(e){setStatus(String(e));}
  finally{stream.stop();setRecording(false);locked.current=false;await setAudioModeAsync({allowsRecording:false}).catch(()=>{});}
 };
 useEffect(()=>{const sub=AppState.addEventListener('change',s=>{if(s!=='active'&&rec.current)void stopRecord();});return()=>{sub.remove();running.current?.abort();if(timer.current)clearTimeout(timer.current);stream.stop();};},[stream]);
 const record=async()=>{if(locked.current)return;locked.current=true;try{
  if(!(await requestRecordingPermissionsAsync()).granted)throw Error('Microphone access denied.');
  await setAudioModeAsync({allowsRecording:true,playsInSilentMode:true});await stream.start();
  await stream.startFileRecordingAsync({format:'wav',directory:'cache'});rec.current=true;setRecording(true);setStatus('Recording locally…');
  timer.current=setTimeout(()=>void stopRecord(),1200_000);
 }catch(e){stream.stop();locked.current=false;setStatus(String(e));}};
 const pick=async()=>{if(locked.current)return;locked.current=true;try{
  const result=await Picker.getDocumentAsync({type:['audio/wav','audio/x-wav','audio/wave','audio/vnd.wave'],copyToCacheDirectory:true});
  if(!result.canceled&&result.assets[0])replace(result.assets[0].uri,result.assets[0].name);
 }catch(e){setStatus(String(e));}finally{locked.current=false;}};
 const run=async(work:(signal:AbortSignal)=>Promise<void>)=>{
  if(locked.current)return;locked.current=true;const c=new AbortController();running.current=c;setBusy(true);setPct(0);
  try{await work(c.signal);}catch(e){setStatus(c.signal.aborted?'Cancelled. Existing data remains available.':String(e));}finally{running.current=null;setBusy(false);locked.current=false;bump(x=>x+1);}
 };
 const install=(m:Model)=>Alert.alert('Download '+m.label,'Download about '+m.mb+' MB of model weights? Your audio is not sent.',[{text:'Cancel',style:'cancel'},{text:'Download',onPress:()=>void run(async signal=>{setStatus('Downloading and verifying model…');await downloadModel(m,setPct,signal);if(!signal.aborted){choose(m.id);setStatus('Model installed and selected.');}})}]);
 const start=()=>{if(!source)return;void run(async signal=>{
  player.pause();setText('');setOriginal('');setSegments([]);setReviewed(false);setComplete(false);setStatus('Transcribing with '+current.label+' • on device');
  const result=await transcribe(source.uri,current,lang,signal,setPct,setText);
  if(signal.aborted)return;setText(result.text);setOriginal(result.text);setSegments(result.segments);setComplete(true);setStatus(result.text?'Complete. Review against the recording before export.':'No speech recognized.');
 });};
 const share=async(timed:boolean)=>{try{
  if(!reviewed||!complete||!text.trim()||(timed&&(text!==original||!segments.length)))return;
  const f=new File(Paths.cache,'voice-transcript-'+Date.now()+(timed?'.srt':'.txt'));f.create();f.write(timed?srt(segments):text);
  await Sharing.shareAsync(f.uri,{mimeType:'text/plain'});
 }catch(e){setStatus(String(e));}};
 const button=(label:string,onPress:()=>void,disabled=false,primary=false)=><Pressable accessibilityRole="button" accessibilityState={{disabled}} disabled={disabled} onPress={onPress} style={{minHeight:48,padding:12,justifyContent:'center',borderRadius:12,backgroundColor:primary?accent:panel,opacity:disabled?0.45:1,borderWidth:primary?0:1,borderColor:muted}}><Text style={{fontSize:16,fontWeight:'600',color:primary?(dark?'#10271F':'#FFFFFF'):ink}}>{label}</Text></Pressable>;
 const label=(s:string)=><Text style={{fontSize:15,color:muted}}>{s}</Text>;
 const blocked=busy||recording;
 return <SafeAreaView style={{flex:1,backgroundColor:bg}}><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{padding:20,gap:14,maxWidth:760,width:'100%',alignSelf:'center'}}>
 <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:12}}><Text style={{color:accent,fontWeight:'700',letterSpacing:1}}>ON DEVICE • AUDIO STAYS HERE</Text>{button('Settings',()=>router.push('/settings'),blocked)}</View>
 <Text accessibilityRole="header" style={{fontSize:32,fontWeight:'700',color:ink}}>Offline Voice Transcriber</Text>
 {label('Record or choose a WAV you have permission to transcribe. Your recording stays on this device.')}
 <View style={{flexDirection:'row',flexWrap:'wrap',gap:10}}>{button(recording?'Stop recording':'Record voice',()=>recording?void stopRecord():void record(),busy,true)}{button('Import WAV',()=>void pick(),blocked)}{button('Clear',()=>{clear();setStatus('Ready');},blocked)}</View>
 {source&&<View style={{gap:8}}><Text style={{fontSize:17,color:ink}}>{source.name}</Text>{button('Play / restart source',()=>{void player.seekTo(0).then(()=>player.play());},blocked)}{button('Pause playback',()=>player.pause(),blocked)}</View>}
 {button('Model: '+current.label+' · '+(current.bundled?'Built in':'Downloaded'),()=>setShow(!show),blocked)}
 {show&&<View style={{gap:8}}>{button('Automatic · '+recommended(memory),()=>choose('auto'),blocked)}
 {models.map(m=><View key={m.id} style={{gap:5}}>{label(m.label+' · '+m.mb+' MB · '+(m.bundled?'Built in':available(m)?'Downloaded':'Optional download')+(!compatible(m.minGiB,memory)?' · Device not recommended':''))}
 {button(available(m)?'Use '+m.label:'Download '+m.label,()=>available(m)?choose(m.id):install(m),blocked||!compatible(m.minGiB,memory))}
 {!m.bundled&&available(m)&&button('Remove '+m.label,()=>{removeModel(m);if(selected===m.id)choose('auto');bump(x=>x+1);},blocked)}</View>)}</View>}
 <Text style={{color:ink,fontWeight:'600'}}>Spoken language</Text><View style={{flexDirection:'row',flexWrap:'wrap',gap:7}}>{langs.map(([id,name])=><View key={id}>{button(name,()=>setLang(id),blocked,lang===id)}</View>)}</View>
 {button('Transcribe offline',start,blocked||!source,true)}
 {busy&&button('Cancel '+Math.round(pct)+'%',()=>running.current?.abort())}
 <Text accessibilityLiveRegion="polite" style={{color:muted,fontSize:15}}>{status}</Text>
 <Text accessibilityRole="header" style={{fontSize:20,fontWeight:'600',color:ink}}>Transcript</Text>
 <TextInput accessibilityLabel="Transcript editor" multiline editable={!blocked} value={text} onChangeText={v=>{setText(v);setReviewed(false);}} placeholder="Your words appear here." placeholderTextColor={muted} style={{minHeight:240,textAlignVertical:'top',backgroundColor:panel,color:ink,padding:15,borderRadius:12,fontSize:18,lineHeight:27}}/>
 {button(reviewed?'Reviewed ✓':'Mark as reviewed',()=>setReviewed(!reviewed),!complete||blocked||!text.trim())}
 <View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>{button('Export text',()=>void share(false),!reviewed||blocked)}{button('Export SRT',()=>void share(true),!reviewed||blocked||text!==original||!segments.length)}</View>
 {label('Timed subtitles use original recognition only; editing disables SRT. Working text is not saved after closing; export to keep it.')}
 </ScrollView></SafeAreaView>;
}
