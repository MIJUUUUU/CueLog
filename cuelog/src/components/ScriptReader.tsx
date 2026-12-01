import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { Annotation, uid } from '../core/model';
import ScriptText from '../platform/ScriptText';
import { Button, Dialog, Field, s } from './ui';
export default function ScriptReader({text,annotations=[],fontSize=22,onChange}: {text:string;annotations?:Annotation[];fontSize?:number;onChange?:(annotations:Annotation[])=>void}) {
  const [range,setRange]=useState<{start:number;end:number}|null>(null); const [selected,setSelected]=useState<Annotation|null>(null); const [memo,setMemo]=useState('');
  function add(color:'yellow'|'blue',withMemo:boolean) { if(!range || !onChange) return; onChange([...annotations,{id:uid(),...range,quote:text.slice(range.start,range.end),color,memo:withMemo?memo.trim():''}]);setRange(null);setMemo(''); }
  return <View style={{gap:16}}>{onChange && <Text style={s.muted}>대본에서 문장을 선택하면 형광펜과 메모를 남길 수 있어요.</Text>}{text ? <ScriptText text={text} annotations={annotations} fontSize={fontSize} onSelect={onChange?r=>{setRange(r);setMemo('');}:undefined} onAnnotation={id=>{const a=annotations.find(a=>a.id===id);if(a){setSelected(a);setMemo(a.memo);}}}/> : <Text style={s.muted}>이 페이지의 대본이 비어 있어요.</Text>}
    <Dialog visible={!!range} title="선택한 문장" onClose={()=>setRange(null)}><Text style={[s.body,{backgroundColor:'#FFF0A6',padding:12,borderRadius:8}]}>{range?text.slice(range.start,range.end):''}</Text><View style={s.actions}><Button onPress={()=>add('yellow',false)}>노랑 형광펜</Button><Button onPress={()=>add('blue',false)}>파랑 형광펜</Button></View><Field label="이 문장에 남길 메모" multiline value={memo} onChangeText={setMemo} placeholder="예: 여기서 잠깐 쉬고 청중 바라보기"/><Button variant="primary" disabled={!memo.trim()} onPress={()=>add('yellow',true)}>메모 저장</Button></Dialog>
    <Dialog visible={!!selected} title="문장 메모" onClose={()=>setSelected(null)}><Text style={s.body}>{selected?.quote}</Text>{onChange?<><Field label="메모" multiline value={memo} onChangeText={setMemo}/><Button variant="primary" onPress={()=>{onChange(annotations.map(a=>a.id===selected?.id?{...a,memo:memo.trim()}:a));setSelected(null);}}>저장</Button><Button variant="danger" onPress={()=>{onChange(annotations.filter(a=>a.id!==selected?.id));setSelected(null);}}>표시와 메모 삭제</Button></>:<Text style={s.muted}>{selected?.memo || '형광펜으로 표시한 문장이에요.'}</Text>}</Dialog>
  </View>;
}
