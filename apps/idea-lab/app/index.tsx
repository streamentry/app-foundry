import { useMemo, useState } from 'react';
import { router } from 'expo-router';
import { FlatList, Pressable, Text, TextInput, View, useColorScheme } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Icon } from '@foundry/icons';
import { categoryIcon, iconForCategory, ideaSpecs } from '@foundry/idea-engine';
import type { IdeaSpec } from '@foundry/idea-engine';

const categories=['All categories',...new Set(ideaSpecs.map(x=>x.category))];
export default function IdeaLabHome() {
  const [query,setQuery]=useState('');
  const [category,setCategory]=useState('All categories');
  const dark=useColorScheme()==='dark';
  const p=dark?
    {canvas:'#111B24',surface:'#1D2B37',text:'#F5F8FC',muted:'#C9D3DA',accent:'#A8C9FF',line:'#3E5261',tint:'#2A3B48'}:
    {canvas:'#F3F6FB',surface:'#FFFFFF',text:'#16273E',muted:'#425A71',accent:'#1A4C7B',line:'#CAD7E4',tint:'#E6EDF8'};
  const filtered=useMemo(()=>{
    const term=query.trim().toLocaleLowerCase();
    return ideaSpecs.filter(idea=>(category==='All categories'||idea.category===category)&&(
      !term||[idea.name,idea.job,idea.slug,idea.icp,idea.query].some(value=>value.toLocaleLowerCase().includes(term))
    )).sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id));
  },[query,category]);

  function render({item}:{item:IdeaSpec}){
    return <Pressable accessibilityRole="button" accessibilityLabel={'Open prototype '+item.id+', '+item.name}
      onPress={()=>router.push({pathname:'/idea/[slug]',params:{slug:item.slug}})}
      style={({pressed})=>({padding:16,backgroundColor:p.surface,borderColor:p.line,borderWidth:1,borderRadius:16,
        flexDirection:'row',gap:14,alignItems:'center',opacity:pressed?0.7:1,transform:[{scale:pressed?0.99:1}]})}>
      <View style={{width:48,height:48,borderRadius:14,backgroundColor:p.tint,alignItems:'center',justifyContent:'center'}}>
        <Icon name={categoryIcon(item)} size={24} weight="medium" color={p.accent}/>
      </View>
      <View style={{flex:1,gap:4}}>
        <Text style={{fontSize:17,lineHeight:23,fontWeight:'800',color:p.text}}>{item.name}</Text>
        <Text style={{color:p.muted,fontSize:14,lineHeight:20}} numberOfLines={2}>{item.job}</Text>
        <Text style={{color:p.muted,fontSize:12}}>#{item.id} · {item.icp}</Text>
      </View>
      <Icon name="chevronRight" size={18} weight="semibold" color={p.muted}/>
    </Pressable>;
  }

  return <SafeAreaView edges={['bottom']} style={{flex:1,backgroundColor:p.canvas}}>
    <FlatList
      data={filtered} keyExtractor={item=>item.slug}
      renderItem={render}
      keyboardShouldPersistTaps="handled"
      ItemSeparatorComponent={()=> <View style={{height:12}}/>}
      ListHeaderComponent={<View style={{paddingBottom:16,gap:16}}>
        <Text style={{fontSize:12,fontWeight:'800',color:p.accent,letterSpacing:1.3}}>PRIVATE PRODUCT EXPERIMENTS</Text>
        <Text accessibilityRole="header" style={{fontSize:33,lineHeight:42,fontWeight:'800',color:p.text}}>{ideaSpecs.length} jobs. {ideaSpecs.length} prototypes.</Text>
        <Text style={{fontSize:16,lineHeight:25,color:p.muted}}>Try each workflow before it gets a brand. Data stays on this device.</Text>
        <View style={{flexDirection:'row',alignItems:'center',gap:10,paddingHorizontal:15,minHeight:52,backgroundColor:p.surface,
          borderColor:p.line,borderWidth:1,borderRadius:12}}>
          <Icon name="search" size={19} color={p.muted}/>
          <TextInput
            accessibilityLabel="Search app ideas"
            value={query} onChangeText={setQuery} placeholder="Search"
            placeholderTextColor={p.muted}
            style={{flex:1,paddingVertical:14,color:p.text,fontSize:16}}
          />
        </View>
        <FlatList horizontal data={categories} keyExtractor={value=>value}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{gap:8,paddingVertical:6}}
          renderItem={({item})=><Pressable accessibilityRole="radio" accessibilityState={{selected:category===item}}
            onPress={()=>setCategory(item)}
            style={{minHeight:46,flexDirection:'row',alignItems:'center',gap:7,paddingHorizontal:14,borderRadius:30,
              backgroundColor:category===item?p.accent:p.surface,borderColor:p.line,borderWidth:1}}>
            <Icon name={item==='All categories'?'specialist':iconForCategory(item)} size={16} weight="semibold"
              color={category===item?(dark?'#111B24':'#FFFFFF'):p.accent}/>
            <Text style={{color:category===item?(dark?'#111B24':'#FFFFFF'):p.text,fontWeight:'700',fontSize:13}}>{item}</Text>
          </Pressable>}
        />
        <Text style={{fontSize:13,fontWeight:'700',color:p.muted}}>{filtered.length} concepts · scores are unverified guesses</Text>
      </View>}
      ListEmptyComponent={<Text style={{fontSize:16,color:p.muted}}>No matches.</Text>}
      contentContainerStyle={{padding:20,paddingBottom:60,width:'100%',maxWidth:740,alignSelf:'center'}}
    />
  </SafeAreaView>;
}
