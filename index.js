require("dotenv").config();
const {Client,GatewayIntentBits,EmbedBuilder}=require("discord.js");
const axios=require("axios"),fs=require("fs");

const client=new Client({intents:[GatewayIntentBits.Guilds]});
const players=JSON.parse(fs.readFileSync("players.json","utf8"));
const seen=new Map();

function isRanked(b){
  const t=(b.battle?.type||"").toLowerCase();
  const m=(b.event?.mode||"").toLowerCase();
  return ["soloranked","teamranked"].includes(t);
}

async function check(tag){
 const {data}=await axios.get(`https://api.brawlstars.com/v1/players/%23${tag}/battlelog`,{
   headers:{Authorization:`Bearer ${process.env.BRAWL_API_KEY}`}
 });
 const b=data.items?.[0];
 if(!b) return;
 if(!seen.has(tag)){ seen.set(tag,b.battleTime); return; }
 if(seen.get(tag)===b.battleTime) return;
 seen.set(tag,b.battleTime);

 console.log(JSON.stringify(b,null,2));

 let me=null;
 if(Array.isArray(b.battle?.players)) me=b.battle.players.find(p=>p.tag===`#${tag}`);
 if(!me&&Array.isArray(b.battle?.teams)){for(const team of b.battle.teams){me=team.find(p=>p.tag===`#${tag}`);if(me)break;}}
 const embed=new EmbedBuilder()
  .setTitle(isRanked(b)?"🏆 Ranked Match Finished":"🎮 Match Finished")
  .addFields(
    {name:"Player",value:me?.name||tag,inline:true},
    {name:"Brawler",value:me?.brawler?.name||"Unknown",inline:true},
    {name:"Mode",value:b.event?.mode||"Unknown",inline:true},
    {name:"Type",value:b.battle?.type||"Unknown",inline:true},
    {name:"Result",value:b.battle?.result||"Unknown",inline:true},
    {name:"Map",value:b.event?.map||"Unknown",inline:true}
  );

 const ch=await client.channels.fetch(process.env.CHANNEL_ID);
 if(isRanked(b)){
   embed.setColor(0xFFD700);
   await ch.send({content:"@everyone",allowedMentions:{parse:["everyone"]},embeds:[embed]});
 }else{
   embed.setColor((b.battle?.result||"").toLowerCase()==="victory"?0x2ECC71:0x3498DB);
   await ch.send({embeds:[embed]});
 }
}
client.once("ready",()=>{
 console.log("Ready");
 setInterval(()=>players.forEach(p=>check(p).catch(console.error)),Number(process.env.POLL_INTERVAL||10000));
});
client.login(process.env.DISCORD_TOKEN);
