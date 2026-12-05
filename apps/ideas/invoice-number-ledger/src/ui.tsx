import type { ReactNode } from 'react';
import { Platform, Pressable, Text, TextInput, View } from 'react-native';
import { Icon, type IconName } from '@foundry/icons';
import type { Reference, ReferenceStatus } from './domain.ts';
export interface Palette{
  bg:string;card:string;sheet:string;ink:string;sub:string;rule:string;
  accent:string;onAccent:string;soft:string;onSoft:string;danger:string;
}
export const LIGHT:Palette={
  bg:'#FAF6EF',card:'#FFFFFF',sheet:'#FFFDF9',ink:'#272522',sub:'#63594E',
  rule:'#D9CEC2',accent:'#973C28',onAccent:'#FFFFFF',soft:'#F6E6CC',
  onSoft:'#50351E',danger:'#91382D',
};
export const DARK:Palette={
  bg:'#181713',card:'#28241E',sheet:'#2D2921',ink:'#FFF7ED',sub:'#D2C4B5',
  rule:'#645548',accent:'#F3BA8A',onAccent:'#302019',soft:'#45372B',
  onSoft:'#FFEDD9',danger:'#FFB9AC',
};
export const mono=Platform.OS==='ios'?'Menlo':'monospace';
export const row={flexDirection:'row' as const,alignItems:'center' as const};
export function Eyebrow({children,p}:{children:string;p:Palette}){
  return <Text style={{color:p.sub,fontSize:11,letterSpacing:1.3,fontWeight:'900'}}>
    {children.toUpperCase()}
  </Text>;
}
export function Panel({children,p,receipt=false}:{
  children:ReactNode;p:Palette;receipt?:boolean;
}){
  return <View style={{
    backgroundColor:receipt?p.sheet:p.card,borderColor:p.rule,borderWidth:1,
    borderRadius:receipt?4:16,padding:19,gap:14,
  }}>{children}</View>;
}
export interface ButtonProps {
  p:Palette;label:string;onPress:()=>void;kind?:'primary'|'outline'|'danger';
  disabled?:boolean;
  /** Leading platform symbol. Every action carries one. */
  icon?:IconName;
  /** Full spoken meaning when the visible label is a short verb. */
  accessibilityLabel?:string;
  accessibilityHint?:string;
}
export function Button({p,label,onPress,kind='primary',disabled=false,icon,accessibilityLabel,accessibilityHint}:ButtonProps){
  const main=kind==='primary',fg=main?p.onAccent:kind==='danger'?p.danger:p.ink;
  return <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel??label}
    accessibilityHint={accessibilityHint}
    accessibilityState={{disabled}} disabled={disabled} onPress={onPress}
    style={({pressed})=>({
      backgroundColor:main?p.accent:p.card,borderColor:main?p.accent:kind==='danger'?p.danger:p.rule,
      borderWidth:1,borderRadius:11,minHeight:53,paddingHorizontal:15,
      paddingVertical:13,justifyContent:'center',alignItems:'center',flexDirection:'row',gap:8,
      opacity:disabled?0.4:pressed?0.76:1,
    })}>
    {icon?<Icon name={icon} size={19} weight="semibold" color={fg}/>:null}
    <Text style={{color:fg,fontWeight:'900',fontSize:15,textAlign:'center'}}>{label}</Text>
  </Pressable>;
}
/** Symbol in a tinted circle: heading anchor and empty-state mark. */
export function Mark({p,icon,size=48}:{p:Palette;icon:IconName;size?:number}){
  return <View style={{width:size,height:size,borderRadius:size/2,backgroundColor:p.soft,
    alignItems:'center',justifyContent:'center'}}>
    <Icon name={icon} size={Math.round(size*0.48)} color={p.onSoft}/>
  </View>;
}
export function Field({p,label,value,onChange,placeholder='',keyboard='default',
  multiline=false,maxLength=96,icon,hideLabel=false}:{
  p:Palette;label:string;value:string;onChange:(s:string)=>void;
  placeholder?:string;keyboard?:'number-pad'|'default';multiline?:boolean;maxLength?:number;
  icon?:IconName;hideLabel?:boolean;
}){
  return <View style={{gap:8}}>
    {hideLabel?null:<Text style={{color:p.ink,fontWeight:'700',fontSize:15}}>{label}</Text>}
    <View style={{flexDirection:'row',alignItems:multiline?'flex-start':'center',gap:9,
      borderColor:p.rule,borderWidth:1,borderRadius:9,paddingHorizontal:13,backgroundColor:p.card}}>
      {icon?<Icon name={icon} size={19} color={p.sub} style={multiline?{marginTop:15}:undefined}/>:null}
      <TextInput accessibilityLabel={label} value={value} onChangeText={onChange}
        placeholder={placeholder} placeholderTextColor={p.sub}
        keyboardType={keyboard} multiline={multiline} maxLength={maxLength}
        textAlignVertical={multiline?'top':'center'}
        style={{flex:1,paddingVertical:12,minHeight:multiline?95:53,color:p.ink,fontSize:17}}/>
    </View>
  </View>;
}
export function Rule({p}:{p:Palette}){
  return <View style={{borderTopWidth:1,borderColor:p.rule,borderStyle:'dashed'}}/>;
}
export function Pair({p,label,value,emphasis=false}:{
  p:Palette;label:string;value:string;emphasis?:boolean;
}){
  return <View style={{...row,justifyContent:'space-between',gap:12}}>
    <Text style={{color:p.sub,fontSize:14,flex:1,fontWeight:'700'}}>{label}</Text>
    <Text style={{color:p.ink,fontFamily:mono,fontWeight:'900',fontSize:emphasis?20:15}}>{value}</Text>
  </View>;
}
export const STATUS_ICON:Record<ReferenceStatus,IconName>={reserved:'pin',issued:'done',void:'void'};
export function Status({p,status}:{p:Palette;status:ReferenceStatus}){
  const color=status==='void'?p.danger:status==='reserved'?p.onSoft:p.ink;
  return <View style={{
    paddingHorizontal:10,paddingVertical:7,flexDirection:'row',alignItems:'center',gap:5,alignSelf:'flex-start',
    borderWidth:1,borderColor:status==='void'?p.danger:p.rule,
    backgroundColor:status==='reserved'?p.soft:p.card,borderRadius:6,
  }}>
    <Icon name={STATUS_ICON[status]} size={14} weight="semibold" color={color}/>
    <Text style={{fontSize:11,fontWeight:'900',letterSpacing:0.8,color}}>
      {status.toUpperCase()}
    </Text>
  </View>;
}
export function ReferenceRow({p,ref,onPress}:{
  p:Palette;ref:Reference;onPress:()=>void;
}){
  return <Pressable accessibilityRole="button"
    accessibilityLabel={'Open invoice reference '+ref.formatted+' '+ref.status}
    onPress={onPress} style={({pressed})=>({opacity:pressed?0.7:1})}>
    <Panel p={p}>
      <View style={{...row,justifyContent:'space-between',gap:9}}>
        <Text style={{color:p.ink,fontSize:22,fontWeight:'900',
          fontFamily:mono,flex:1}} numberOfLines={1} adjustsFontSizeToFit>
          {ref.formatted}
        </Text>
        <Status p={p} status={ref.status}/>
      </View>
      <Text style={{color:p.sub,fontSize:13}}>
        {ref.client||'No client label'} · {ref.lastDay}
      </Text>
      <View style={{...row,gap:6}}>
        <Icon name="history" size={16} color={p.accent}/>
        <Text style={{flex:1,color:p.accent,fontWeight:'800',fontSize:13}}>
          {ref.events.length} recorded event{ref.events.length===1?'':'s'}
        </Text>
        <Icon name="chevronRight" size={17} weight="semibold" color={p.accent}/>
      </View>
    </Panel>
  </Pressable>;
}
export function ErrorBanner({p,text}:{p:Palette;text:string}){
  return <View style={{borderColor:p.danger,borderWidth:1,borderRadius:10,
    padding:15,backgroundColor:p.card,flexDirection:'row',gap:10,alignItems:'flex-start'}}>
    <Icon name="warning" size={19} color={p.danger}/>
    <Text accessibilityRole="alert" style={{flex:1,color:p.ink,fontSize:14,lineHeight:22}}>{text}</Text>
  </View>;
}
