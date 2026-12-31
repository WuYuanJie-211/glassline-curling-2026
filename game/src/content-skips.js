const names = [
  ['Mara Kerr','MK','Guard builder'],['Soren Vik','SV','Power hitter'],['Aya Mori','AM','Glaze rider'],
  ['Liv Nystad','LN','Freeze specialist'],['Ivo Senn','IS','Double hunter'],['Nia Roy','NR','Last-rock draw'],
  ['Edda Holm','EH','Raise artist'],['Ren Ito','RI','Roll and hide'],
  ['Tomas Vale','TV','Precision draw'],['Freya Lund','FL','Clutch hammer'],['Jun Park','JP','Rail tactician'],
  ['Elise Grant','EG','Guard pressure'],['Mika Saar','MS','Angle hitter'],['Oscar Bell','OB','Quiet freeze'],
  ['Rina Kato','RK','Glaze thief'],['Theo March','TM','Runback artist'],['Amara Singh','AS','Late-end focus'],
  ['Nils Berg','NB','Wide guard'],['Sofia Weiss','SW','Double takeout'],['Kai Tanaka','KT','Button control'],
  ['Luca Conti','LC','Fast ice reader'],['Inga Sol','IS2','Stone counter'],['Noah Fraser','NF','Hammer saver'],
  ['Clara Wood','CW','Adaptive skip'],
];
const colors = ['#e87367','#df9e55','#56a8ad','#a37ac3','#c17b56','#839a5a','#668db8','#c16887','#4c9e87','#b28c50','#6f7cc2','#bb685b','#547fbd','#d08d37','#519780','#9c6392','#df6f57','#708e49','#6289a5','#ad7854','#4d9cab','#bc9250','#7d70b5','#a75d73'];
export const SKIPS = names.map(([name,code,style], index) => ({
  name, code, style, division: `Div ${['I','II','III','IV'][Math.floor(index / 6)]}`,
  color: colors[index % colors.length],
  guard: .38 + ((index * 7) % 55) / 100, hit: .36 + ((index * 11) % 58) / 100,
  freeze: .40 + ((index * 13) % 52) / 100, glazeSteal: .35 + ((index * 17) % 60) / 100,
  clutch: .42 + ((index * 19) % 54) / 100,
  sweep: [1,0,4,2][index % 4],
  order: [1,2,3,4,5,6,7,8].map((_, rank) => ((rank + index) % 8) + 1),
  bias: .42 + (index % 7) * .055,
}));
export const CUP = { rounds: ['Round of 16','Quarterfinal','Semifinal','Final'], teams: SKIPS.slice(0,16).map((skip,index) => ({ seed:index+1, skip:skip.code, opponent:SKIPS[15-index].code, winner:null })) };
