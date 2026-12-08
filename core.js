(function(root){'use strict';
const DEFAULT={title:'待录入的五行书号（虚构示例）',text:'0306406152\n9780306406157\n9780306406158\n978030640615?\n9791090636071'};
function digit10(s){if(!/^\d{9}$/.test(s))throw Error('需要九位数字');const v=(11-[...s].reduce((a,c,i)=>a+Number(c)*(10-i),0)%11)%11;return v===10?'X':String(v)}
function digit13(s){if(!/^\d{12}$/.test(s))throw Error('需要十二位数字');return String((10-[...s].reduce((a,c,i)=>a+Number(c)*(i%2?3:1),0)%10)%10)}
function valid(s){return /^\d{9}[\dX]$/.test(s)?digit10(s.slice(0,9))===s[9]:/^97[89]\d{10}$/.test(s)&&digit13(s.slice(0,12))===s[12]}
function canonical(s){return s.length===10?'978'+s.slice(0,9)+digit13('978'+s.slice(0,9)):s}
function analyze(raw,line){let s=raw.trim().replace(/[０-９]/g,c=>String(c.charCodeAt(0)-65296)).replace(/x/g,'X'),declared=null;const m=s.match(/^ISBN(?:-(10|13))?[ \t]*:?[ \t]*/i);if(m){declared=m[1]?Number(m[1]):null;s=s.slice(m[0].length)}s=s.replace(/[ \t-]/g,'');const row={line,raw,normalized:s,status:'invalid',message:'',candidates:[],canonical:null,converted:null,duplicateOf:null};
 if(raw.length>100){row.message='单行超过100字符';return row}if(![10,13].includes(s.length)){row.message='去掉允许的分隔符后须为10或13位';return row}if(declared&&declared!==s.length){row.message='ISBN位数标记与实际位数不符';return row}
 const structural=s.length===10?/^[\d?]{9}[\dX?]$/.test(s):/^[\d?]{13}$/.test(s);if(!structural){row.message='有不支持的字符；X只允许在十位末位';return row}
 const missing=[...s].filter(c=>c==='?').length;if(missing>1){row.message='每行最多一个?';return row}
 if(missing){const pos=s.indexOf('?'),chars=s.length===10&&pos===9?'0123456789X':'0123456789';row.candidates=[...chars].map(c=>s.slice(0,pos)+c+s.slice(pos+1)).filter(valid);row.status='missing';row.message=row.candidates.length?'补位仅满足算术，请对照原书后采用':'没有同时满足前缀和校验的补位';return row}
 if(s.length===13&&!/^97[89]/.test(s)){row.message='十三位须以978或979开头（不检查注册组）';return row}
 row.sum=[...s].reduce((a,c,i)=>a+(c==='X'?10:Number(c))*(s.length===10?10-i:(i%2?3:1)),0);row.modulus=s.length===10?11:10;row.expected=s.length===10?digit10(s.slice(0,9)):digit13(s.slice(0,12));
 if(!valid(s)){row.status='checksum';row.message='末位算术不符；试算假设前面每位都抄对';row.candidates=[s.slice(0,-1)+row.expected];return row}
 row.status='pass';row.message='算术通过 · 不证明真实获配';row.canonical=canonical(s);row.converted=s.length===10?row.canonical:(s.startsWith('978')?s.slice(3,12)+digit10(s.slice(3,12)):null);return row}
function compute(state){if(!state||typeof state.title!=='string'||state.title.length>60||typeof state.text!=='string'||state.text.length>20000)return {ok:false,error:'标题最多60字符，正文最多20000字符，且均须为文本',rows:[]};const lines=state.text.split(/\r\n|\r|\n/),pairs=lines.map((raw,i)=>({raw,line:i+1})).filter(x=>x.raw.trim());if(!pairs.length||pairs.length>200)return {ok:false,error:'请输入1–200个非空行，每行一个号码',rows:[]};const rows=pairs.map(x=>analyze(x.raw,x.line)),seen=new Map();for(const r of rows)if(r.canonical){if(seen.has(r.canonical))r.duplicateOf=seen.get(r.canonical);else seen.set(r.canonical,r.line)}return {ok:true,rows,total:rows.length,passed:rows.filter(r=>r.status==='pass').length,missing:rows.filter(r=>r.status==='missing').length,errors:rows.filter(r=>['invalid','checksum'].includes(r.status)).length,duplicates:rows.filter(r=>r.duplicateOf!==null).length}}
const api={DEFAULT,digit10,digit13,valid,canonical,analyze,compute};if(typeof module==='object')module.exports=api;root.AppCore=api;
})(typeof window!=='undefined'?window:globalThis);
