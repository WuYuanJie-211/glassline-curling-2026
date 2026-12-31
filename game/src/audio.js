let context;
function audioContext(){
  try{
    if(!globalThis.AudioContext)return null;
    context??=new AudioContext();
    if(context.state==='suspended')void context.resume();
    return context;
  }catch{return null;}
}
function tone(audio,frequency,duration,gain=.025,type='sine'){
  const oscillator=audio.createOscillator(),volume=audio.createGain();
  oscillator.type=type;oscillator.frequency.setValueAtTime(frequency,audio.currentTime);
  volume.gain.setValueAtTime(gain,audio.currentTime);volume.gain.exponentialRampToValueAtTime(.0001,audio.currentTime+duration);
  oscillator.connect(volume).connect(audio.destination);oscillator.start();oscillator.stop(audio.currentTime+duration);
}
function noise(audio,duration,gain=.018,filterFrequency=700){
  const frames=Math.max(1,Math.floor(audio.sampleRate*duration)),buffer=audio.createBuffer(1,frames,audio.sampleRate),data=buffer.getChannelData(0);
  for(let i=0;i<frames;i++)data[i]=(Math.sin(i*12.9898)*43758.5453%1)*(1-i/frames);
  const source=audio.createBufferSource(),filter=audio.createBiquadFilter(),volume=audio.createGain();
  filter.type='lowpass';filter.frequency.value=filterFrequency;volume.gain.value=gain;
  source.buffer=buffer;source.connect(filter).connect(volume).connect(audio.destination);source.start();
}
export function ping(kind='stone',impulse=1){
  const audio=audioContext();if(!audio)return;
  try{
    if(kind==='sweep'){noise(audio,.12,.012,1200);return;}
    if(kind==='impact'){tone(audio,Math.max(74,150-impulse*12),.19,Math.min(.05,.018+impulse*.003),'triangle');noise(audio,.055,.022,950);return;}
    if(kind==='score'){tone(audio,660,.2,.025);tone(audio,880,.3,.02);return;}
    tone(audio,kind==='slide'?180:440,.1,.018,'sine');
  }catch{/* Audio is an optional enhancement and remains silent in headless contexts. */}
}
