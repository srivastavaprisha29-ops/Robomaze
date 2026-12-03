export function createMatch(bestOf=3){
 if(![3,5].includes(bestOf))throw new RangeError('Unsupported match length');
 let scores=[0,0],roundWinner=null,history=[];
 const snapshot=()=>({scores:[...scores],history:history.map(r=>({...r})),round:scores[0]+scores[1]+(roundWinner===null?1:0),roundWinner,winner:scores.findIndex(s=>s>bestOf/2)===-1?null:scores.findIndex(s=>s>bestOf/2),bestOf});
 return {snapshot,award(player,source='unknown',durationMs=null){
  if(![0,1].includes(player)||roundWinner!==null||snapshot().winner!==null)return snapshot();
  scores[player]++;roundWinner=player;history.push({round:history.length+1,player,source:['camera','local','manual'].includes(source)?source:'unknown',durationMs:Number.isFinite(durationMs)&&durationMs>=0?durationMs:null});return snapshot();
 },next(){if(snapshot().winner===null)roundWinner=null;return snapshot();},reset(){scores=[0,0];roundWinner=null;history=[];return snapshot();}};
}
