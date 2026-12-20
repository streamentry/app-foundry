import {Pressable, SafeAreaView, ScrollView, Text, View, useColorScheme} from 'react-native';
import {useRouter} from 'expo-router';
import {TelemetryConsentToggle, useTelemetryConsent} from '@foundry/telemetry';

export default function Settings(){
  const router=useRouter();
  const dark=useColorScheme()==='dark';
  const bg=dark?'#111918':'#F8F6F0';
  const ink=dark?'#EAF3EE':'#18352D';
  const muted=dark?'#A6C3B8':'#456359';
  const panel=dark?'#21342F':'#FFFFFF';
  const accent=dark?'#79D5B5':'#176B55';
  const border=dark?'#456359':'#C6D3CE';
  const {available}=useTelemetryConsent();

  return <SafeAreaView style={{flex:1,backgroundColor:bg}}><ScrollView contentContainerStyle={{padding:20,gap:18,maxWidth:760,width:'100%',alignSelf:'center'}}>
    <Pressable accessibilityRole="button" onPress={()=>router.back()} style={{minHeight:48,justifyContent:'center'}}><Text style={{color:accent,fontSize:16,fontWeight:'700'}}>Back</Text></Pressable>
    <Text accessibilityRole="header" style={{fontSize:30,fontWeight:'700',color:ink}}>Settings</Text>
    <View style={{gap:8,backgroundColor:panel,padding:16,borderRadius:12}}>
      <Text style={{fontSize:18,fontWeight:'700',color:ink}}>Privacy</Text>
      <Text style={{fontSize:15,lineHeight:22,color:muted}}>{available?'Configured builds send anonymous first-party usage statistics to count monthly active users, such as app opens and session length. Audio and transcripts are never sent.':'This build does not send usage statistics.'}</Text>
      <TelemetryConsentToggle p={{ink,muted,accent,border,surface:panel}} />
    </View>
  </ScrollView></SafeAreaView>;
}
