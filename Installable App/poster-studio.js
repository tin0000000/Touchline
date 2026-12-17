(() => {
  const W=1080;
  const cream='#f1f0eb';
  const navy='#26324e';

  function fitText(ctx,value,x,y,maxWidth,maxSize,color,family='Impact',weight=900,align='center'){
    const text=String(value??'').toUpperCase();
    let size=maxSize;
    ctx.textAlign=align;
    ctx.textBaseline='alphabetic';
    while(size>12){ctx.font=`${weight} ${size}px "${family}",sans-serif`;if(ctx.measureText(text).width<=maxWidth)break;size-=1}
    ctx.fillStyle=color;
    ctx.fillText(text,x,y,maxWidth);
  }

  function rounded(ctx,x,y,w,h,r,fill,stroke){
    ctx.beginPath();ctx.roundRect(x,y,w,h,r);
    if(fill){ctx.fillStyle=fill;ctx.fill()}
    if(stroke){ctx.strokeStyle=stroke;ctx.stroke()}
  }

  function loadImages(sources){
    return Promise.all(sources.map(src=>new Promise(resolve=>{
      if(!src)return resolve(null);
      const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>resolve(null);img.src=src;
    })));
  }

  function drawCrest(ctx,img,initials,color,x,y,size){
    posterPaintCrest(ctx,img,initials,color,x,y,size);
  }

  function pitchGeometry(ctx,H,top,bottom){
    const leftTop=W*.145,rightTop=W*.855,leftBottom=W*.025,rightBottom=W*.975;
    const edgeAt=y=>{const t=Math.max(0,Math.min(1,(y-top)/(bottom-top)));return{left:leftTop+(leftBottom-leftTop)*t,right:rightTop+(rightBottom-rightTop)*t}};
    ctx.beginPath();ctx.moveTo(leftTop,top);ctx.lineTo(rightTop,top);ctx.lineTo(rightBottom,bottom);ctx.lineTo(leftBottom,bottom);ctx.closePath();
    const turf=ctx.createLinearGradient(0,top,0,bottom);turf.addColorStop(0,'#398360');turf.addColorStop(1,'#2f7254');ctx.fillStyle=turf;ctx.fill();
    ctx.save();ctx.clip();
    const stripe=(bottom-top)/12;
    for(let i=0;i<12;i++){if(i%2===0){ctx.fillStyle='#ffffff08';ctx.fillRect(0,top+i*stripe,W,stripe)}}
    ctx.strokeStyle='#e6f0dfb8';ctx.lineWidth=4;
    ctx.beginPath();ctx.moveTo(leftTop,top);ctx.lineTo(leftBottom,bottom);ctx.lineTo(rightBottom,bottom);ctx.lineTo(rightTop,top);ctx.closePath();ctx.stroke();
    const lineAt=t=>{const y=top+(bottom-top)*t,edge=edgeAt(y);ctx.beginPath();ctx.moveTo(edge.left,y);ctx.lineTo(edge.right,y);ctx.stroke()};
    ctx.lineWidth=3;lineAt(.09);lineAt(.5);lineAt(.91);
    const center=edgeAt(top+(bottom-top)*.5),radiusX=(center.right-center.left)*.17,radiusY=(bottom-top)*.083;
    ctx.beginPath();ctx.ellipse(W/2,top+(bottom-top)*.5,radiusX,radiusY,0,0,Math.PI*2);ctx.stroke();
    ctx.beginPath();ctx.arc(W/2,top+(bottom-top)*.5,5,0,Math.PI*2);ctx.fillStyle='#eef4e6';ctx.fill();
    function box(t1,t2,width){const y1=top+(bottom-top)*t1,y2=top+(bottom-top)*t2,e1=edgeAt(y1),e2=edgeAt(y2),w1=(e1.right-e1.left)*width,w2=(e2.right-e2.left)*width;ctx.beginPath();ctx.moveTo(W/2-w1/2,y1);ctx.lineTo(W/2+w1/2,y1);ctx.lineTo(W/2+w2/2,y2);ctx.lineTo(W/2-w2/2,y2);ctx.closePath();ctx.stroke()}
    box(0,.16,.47);box(.84,1,.5);box(0,.04,.22);box(.96,1,.24);
    ctx.restore();
    return edgeAt;
  }

  function drawGoal(ctx,y){
    const x=W*.405,w=W*.19,h=66;
    ctx.save();ctx.strokeStyle='#fbfcf6';ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(x,y+h);ctx.lineTo(x,y);ctx.lineTo(x+w,y);ctx.lineTo(x+w,y+h);ctx.stroke();
    ctx.strokeStyle='#eef3e7a8';ctx.lineWidth=1.5;
    for(let i=1;i<8;i++){ctx.beginPath();ctx.moveTo(x+w*i/8,y+2);ctx.lineTo(x+w*i/8,y+h);ctx.stroke()}
    for(let i=1;i<5;i++){ctx.beginPath();ctx.moveTo(x+2,y+h*i/5);ctx.lineTo(x+w-2,y+h*i/5);ctx.stroke()}
    ctx.restore();
  }

  function drawOverlays(ctx,loaded,edgeAt,top,bottom){
    if(!loaded?.length)return;
    loaded.forEach(({item,image})=>{
      if(!image?.naturalWidth)return;
      const position=item.position||'right-bottom',isLeft=position.startsWith('left'),boxW=142,boxH=58;
      const y=top+(bottom-top)*.08,edge=edgeAt(y),x=isLeft?edge.left+16:edge.right-boxW-16;
      ctx.save();rounded(ctx,x,y-boxH/2,boxW,boxH,8,'#f7f6f0ed','#ffffffbd');
      const scale=Math.min((boxW-16)/image.width,(boxH-12)/image.height);
      ctx.drawImage(image,x+(boxW-image.width*scale)/2,y-boxH/2+(boxH-image.height*scale)/2,image.width*scale,image.height*scale);ctx.restore();
    });
  }

  function drawLineup(format,images){
    const starters=lineupStarters();
    if(!starters.length){toast('Choose players for the starting XI first');return}
    const story=format==='story',square=format==='square',H=story?1920:square?1080:1350,canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;
    const ctx=canvas.getContext('2d'),primary=state.home||'#bddf55',secondary=state.away||'#ec805e',kit=state.lineupKit==='away'?'away':'home';
    const headerH=story?300:square?196:230,top=headerH,bottom=H-(story?94:square?70:86),fieldH=bottom-top;
    ctx.fillStyle=cream;ctx.fillRect(0,0,W,H);ctx.fillStyle='#e5e4df';ctx.fillRect(0,0,W,headerH);
    ctx.fillStyle=primary;ctx.fillRect(0,0,W,8);drawGoal(ctx,top-61);
    fitText(ctx,state.club||'LOCAL FC',W*.46,headerH*.43,W*.72,story?57:52,navy,'Impact',900);
    posterText(ctx,'VS  '+String(state.opponent||'OPPOSITION').toUpperCase(),W*.46,headerH*.62,story?17:15,'#68726c',800,'center','DM Mono',W*.68);
    posterText(ctx,(state.formation||recommendedFormation(formatCount()))+'  ·  '+String(state.season||'LOCAL FOOTBALL').toUpperCase(),32,headerH*.88,story?13:11,'#68756b',700,'left','DM Mono',W*.3);
    drawCrest(ctx,images.logo,state.crest||String(state.club||'FC').slice(0,2),primary,W-105,26,68);
    const edgeAt=pitchGeometry(ctx,H,top,bottom);
    const entries=posterLineupEntries(),rows=[...new Set(entries.map(e=>Number(e.slot.y)))].sort((a,b)=>a-b),count=rows.length;
    const rowGroups=new Map(rows.map((row,i)=>[row,entries.filter(e=>Number(e.slot.y)===row).map(e=>({...e,rowIndex:i}))]));
    const rowStep=count>1?fieldH*.70/(count-1):fieldH,rowLimit=Math.max(64,rowStep-62),shirtH=Math.max(64,Math.min(132,fieldH*.64/Math.max(2,count),rowLimit)),shirtW=shirtH*.69;
    for(const [row,group] of rowGroups){
      const rowIndex=group[0].rowIndex,centerY=top+fieldH*(count===1?.5:.12+rowIndex*(.70/(count-1))),edge=edgeAt(centerY),labelWidth=Math.min(210,(edge.right-edge.left)/Math.max(1,group.length)*.91);
      for(const {slot,p} of group){
        const x=edge.left+(edge.right-edge.left)*Number(slot.x)/100,isKeeper=/goalkeeper|\bGK\b/i.test(String(p.pos||slot.label)),team=isKeeper?(kit==='home'?'away':'home'):kit;
        posterPaintKit(ctx,x-shirtW/2,centerY-shirtH*.51,shirtW,shirtH,p.number,team,state.crest||String(state.club||'FC').slice(0,2));
        if(Number(p.id)===Number(state.captainId)){ctx.save();ctx.shadowColor='#10150d55';ctx.shadowBlur=8;ctx.beginPath();ctx.arc(x+shirtW*.43,centerY-shirtH*.34,15,0,Math.PI*2);ctx.fillStyle='#f3c84e';ctx.fill();ctx.shadowColor='transparent';ctx.strokeStyle='#58471a';ctx.lineWidth=2;ctx.stroke();posterText(ctx,'C',x+shirtW*.43,centerY-shirtH*.34+6,17,'#30250d',900,'center','Impact');ctx.restore()}
        const name=String(p.first||p.name?.split(' ')[0]||p.name).toUpperCase(),nameY=centerY+shirtH*.51+23;
        ctx.save();ctx.shadowColor='#092015b8';ctx.shadowBlur=4;fitText(ctx,name,x,nameY,labelWidth,Math.min(24,labelWidth*.16),'#fff','Impact',900);ctx.restore();
        posterText(ctx,posterShortPos(slot.label||p.pos),x,nameY+23,Math.min(16,labelWidth*.11),'#f4f6ed',800,'center','Impact',labelWidth);
      }
    }
    drawOverlays(ctx,images.overlays,edgeAt,top,bottom);
    ctx.fillStyle='#f1f0eb';ctx.fillRect(0,bottom,W,H-bottom);
    posterText(ctx,'TOUCHLINE  ·  LOCAL FOOTBALL',30,H-25,10,'#68756b',800,'left','DM Mono');
    posterText(ctx,'#LINEUP',W-183,H-23,27,navy,900,'left','Impact');
    posterText(ctx,String(formatCount()),W-38,H-23,30,secondary,900,'right','Impact');
    const filename=`${String(state.club||'club').replace(/[^a-z0-9]+/gi,'-').toLowerCase()}-starting-xi-${story?'story':square?'square':'post'}.png`;
    showPngPreview(canvas,filename,`${state.club} · Starting XI · ${story?'Instagram story':square?'Square lineup':'Instagram post'}`);
  }

  function drawCover(ctx,image,x,y,w,h){
    if(!image?.naturalWidth)return;
    const scale=Math.max(w/image.width,h/image.height),dw=image.width*scale,dh=image.height*scale;
    ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();ctx.drawImage(image,x+(w-dw)/2,y+(h-dh)/2,dw,dh);ctx.restore();
  }

  function drawMatchday(format,images){
    const starters=lineupStarters();
    if(!starters.length){toast('Choose a starting XI before creating the matchday poster');return}
    const story=format==='story',H=story?1920:1350,canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;
    const ctx=canvas.getContext('2d'),primary=state.home||'#bddf55',secondary=state.away||'#ec805e',feature=starters.find(p=>Number(p.id)===Number(state.lineupFeaturePlayerId))||starters[0];
    ctx.fillStyle=cream;ctx.fillRect(0,0,W,H);ctx.fillStyle=primary;ctx.fillRect(0,0,W,9);
    const header=H*.17,heroTop=header,heroBottom=H*.53,listTop=H*.585,listBottom=H*.94;
    posterText(ctx,'MATCHDAY  /  '+String(state.format||'FOOTBALL').toUpperCase(),52,55,13,'#66736a',800,'left','DM Mono');
    fitText(ctx,state.club||'LOCAL FC',52,header*.72,W*.68,story?51:46,navy,'Impact',900,'left');
    drawCrest(ctx,images.logo,state.crest||String(state.club||'FC').slice(0,2),primary,W-113,36,70);
    const hero=ctx.createLinearGradient(0,heroTop, W,heroBottom);hero.addColorStop(0,'#183e30');hero.addColorStop(.56,'#10261d');hero.addColorStop(1,'#0a1912');
    ctx.fillStyle=hero;ctx.fillRect(0,heroTop,W,heroBottom-heroTop);ctx.fillStyle=primary;ctx.fillRect(0,heroTop,W,8);ctx.fillStyle=secondary;ctx.fillRect(W*.78,heroTop,W*.22,5);
    ctx.save();ctx.globalAlpha=.08;ctx.strokeStyle='#fff';ctx.lineWidth=2;for(let x=-heroBottom;x<W;x+=50){ctx.beginPath();ctx.moveTo(x,heroTop);ctx.lineTo(x+heroBottom-heroTop,heroBottom);ctx.stroke()}ctx.restore();
    const photoW=W*.44;
    if(images.portrait){drawCover(ctx,images.portrait,0,heroTop,photoW,heroBottom-heroTop);const fade=ctx.createLinearGradient(photoW*.48,0,photoW+110,0);fade.addColorStop(0,'#10261d00');fade.addColorStop(1,'#10261d');ctx.fillStyle=fade;ctx.fillRect(0,heroTop,photoW+112,heroBottom-heroTop)}
    else{ctx.save();ctx.globalAlpha=.1;posterText(ctx,String(feature.number),photoW*.49,heroTop+(heroBottom-heroTop)*.79,280,'#fff',900,'center','Manrope');ctx.restore();const h=Math.min((heroBottom-heroTop)*.68,430),w=h*.69;posterPaintKit(ctx,photoW*.18,heroTop+(heroBottom-heroTop-h)*.28,w,h,feature.number,state.lineupKit==='away'?'away':'home',state.crest||'FC')}
    posterText(ctx,'FEATURED PLAYER',52,heroBottom-78,11,'#b7c7b9',800,'left','DM Mono');fitText(ctx,feature.name,52,heroBottom-38,photoW-60,25,'#fff','Impact',900,'left');
    const infoX=W*.52,infoW=W*.42;
    posterText(ctx,'NEXT FIXTURE',infoX,heroTop+62,12,primary,900,'left','DM Mono');
    posterText(ctx,'VS',infoX,heroTop+124,24,'#9eafa3',800,'left','Impact');
    fitText(ctx,state.opponent||'OPPOSITION',infoX,heroTop+190,infoW,story?55:48,'#fff','Impact',900,'left');
    const fixture=state.fixtures?.find(f=>String(f.id)===String(state.matchFixtureId));
    const matchDate=fixture?.date||'';const matchTime=fixture?.time||'';const venue=state.matchVenue||fixture?.venue||'LOCAL GROUND';
    posterRound(ctx,infoX,heroTop+225,infoW,86,12,'#ffffff0b','#ffffff28');
    posterText(ctx,matchDate?String(matchDate).toUpperCase():'DATE TO BE CONFIRMED',infoX+18,heroTop+260,story?19:16,'#f4f6ed',900,'left','Manrope',infoW-36);
    posterText(ctx,matchTime?`KICK-OFF  ·  ${matchTime}`:'KICK-OFF TO BE CONFIRMED',infoX+18,heroTop+291,11,'#aab9ad',700,'left','DM Mono',infoW-36);
    posterText(ctx,'VENUE',infoX,heroTop+365,10,'#9eafa3',800,'left','DM Mono');
    fitText(ctx,venue,infoX,heroTop+403,infoW,20,'#fff','Manrope',800,'left');
    posterText(ctx,String(state.formation||'').toUpperCase()+'  ·  '+String(state.format||'').toUpperCase(),infoX,heroBottom-24,11,'#c8d3ca',800,'left','DM Mono',infoW);
    ctx.fillStyle='#f8f7f3';ctx.fillRect(0,heroBottom,W,H-heroBottom);
    posterText(ctx,'STARTING XI',50,listTop+31,15,navy,900,'left','Impact');
    posterText(ctx,String(starters.length)+' PLAYERS  ·  '+String(state.formation||'').toUpperCase(),W-50,listTop+31,10,'#718077',800,'right','DM Mono');
    const cols=2,rows=Math.ceil(starters.length/cols),rowHeight=Math.min(story?92:60,(listBottom-listTop-72)/Math.max(1,rows));
    starters.forEach((p,index)=>{
      const col=index<rows?0:1,row=index<rows?index:index-rows,x=50+col*(W*.48),y=listTop+55+row*rowHeight;
      posterRound(ctx,x,y,W*.435,rowHeight-7,9,'#fff','#e5e8e1');
      posterRound(ctx,x+9,y+8,39,rowHeight-23,8,primary,null);
      posterText(ctx,String(p.number),x+28.5,y+rowHeight*.59,story?17:15,posterInk(primary),900,'center',((state.lineupKit==='away'?state.awayKit:state.homeKit)||{}).font||'Manrope');
      fitText(ctx,p.name,x+59,y+rowHeight*.42,W*.32,story?16:13,'#26352b','Manrope',900,'left');
      posterText(ctx,posterShortPos(positionText(p)),x+59,y+rowHeight*.72,story?11:9,'#7d8981',700,'left','DM Mono');
    });
    if(images.overlays?.length){
      images.overlays.slice(0,5).forEach(({image},index)=>{if(!image?.naturalWidth)return;const box=58,x=50+index*70,y=H-104,scale=Math.min((box-12)/image.width,(box-12)/image.height);ctx.save();rounded(ctx,x,y,box,box,8,'#ffffff','#e1e6df');ctx.drawImage(image,x+(box-image.width*scale)/2,y+(box-image.height*scale)/2,image.width*scale,image.height*scale);ctx.restore()});
    }
    posterText(ctx,'TOUCHLINE  ·  LOCAL FOOTBALL, CLOSER',50,H-24,10,'#748078',800,'left','DM Mono');
    posterText(ctx,'MATCHDAY',W-50,H-24,15,navy,900,'right','Impact');
    showPngPreview(canvas,`${String(state.club||'club').replace(/[^a-z0-9]+/gi,'-').toLowerCase()}-matchday-${story?'story':'post'}.png`,`${state.club} vs ${state.opponent} · Matchday poster · ${story?'Instagram story':'Instagram post'}`);
  }

  async function exportGraphic(kind,format){
    try{
      const feature=lineupStarters().find(p=>Number(p.id)===Number(state.lineupFeaturePlayerId))||lineupStarters()[0];
      const sources=[state.clubLogoData||'',kind==='poster'&&state.lineupFeaturePhotoData&&Number(state.lineupFeaturePhotoPlayerId)===Number(feature?.id)?state.lineupFeaturePhotoData:'',...(Array.isArray(state.posterOverlays)?state.posterOverlays.map(item=>item.data):[])];
      const images=await loadImages(sources),overlayItems=(state.posterOverlays||[]).map((item,index)=>images[index+2]?{item,image:images[index+2]}:null).filter(Boolean);
      if(kind==='starting')drawLineup(format,{logo:images[0],overlays:overlayItems});else drawMatchday(format,{logo:images[0],portrait:images[1],overlays:overlayItems});
    }catch(error){console.error('Poster export failed',error);toast('Could not create that graphic. Please try again.')}
  }

  window.downloadStartingLineup=format=>exportGraphic('starting',format||'post');
  window.downloadLineup=format=>exportGraphic('poster',format||'post');
  window.selectSocialExport=(kind,format)=>{closePreview();toast('Building your poster preview…');exportGraphic(kind,format)};
  window.openLineupExportMenu=()=>{
    const modal=$('#modal');
    modal.innerHTML=`<section class="substitution-modal social-export-modal poster-studio-modal" role="dialog" aria-modal="true" aria-labelledby="posterStudioTitle"><button class="image-preview-close" onclick="closePreview()" aria-label="Close">×</button><div class="eyebrow">TOUCHLINE POSTER STUDIO</div><h2 id="posterStudioTitle">Create a club graphic</h2><p>Choose a design and size. Preview it first, then save the full-resolution PNG.</p><div class="poster-studio-section"><div><strong>Starting XI</strong><small>Formation-led matchday board with shirt numbers and player roles.</small></div><div class="social-export-options"><button class="social-export-option" onclick="selectSocialExport('starting','post')"><strong>Feed post</strong><small>4:5 portrait · 1080 × 1350</small></button><button class="social-export-option" onclick="selectSocialExport('starting','square')"><strong>Square board</strong><small>1:1 · 1080 × 1080</small></button><button class="social-export-option" onclick="selectSocialExport('starting','story')"><strong>Story</strong><small>9:16 · 1080 × 1920</small></button></div></div><div class="poster-studio-section"><div><strong>Matchday poster</strong><small>Featured player, opponent, venue, kick-off, and starting XI.</small></div><div class="social-export-options"><button class="social-export-option" onclick="selectSocialExport('poster','post')"><strong>Feed poster</strong><small>4:5 portrait · 1080 × 1350</small></button><button class="social-export-option" onclick="selectSocialExport('poster','story')"><strong>Story poster</strong><small>9:16 · 1080 × 1920</small></button></div></div></section>`;
    modal.classList.add('open');modal.setAttribute('role','dialog');modal.setAttribute('aria-modal','true');
  };
  window.posterAssetsHTML=()=>{
    const items=state.posterOverlays||[];
    return `<section class="poster-assets panel"><div class="poster-assets-head"><div><span class="eyebrow">SPONSOR & CLUB ARTWORK</span><strong>Poster overlays</strong><small>Add transparent sponsor marks, club logos, or cutouts. Choose a corner for social graphics.</small></div><label class="btn btn-light overlay-upload">＋ Add artwork<input type="file" accept="image/png,image/webp,image/svg+xml" multiple onchange="addPosterOverlays(this)"></label></div>${items.length?`<div class="poster-overlay-list">${items.map(item=>`<div class="poster-overlay-item"><img src="${item.data}" alt="${esc(item.name)}"><span title="${esc(item.name)}">${esc(item.name)}</span><select aria-label="${esc(item.name)} position" onchange="setPosterOverlayPosition(${item.id},this.value)"><option value="left-top" ${item.position==='left-top'?'selected':''}>Left · top</option><option value="left-bottom" ${item.position==='left-bottom'?'selected':''}>Left · bottom</option><option value="right-top" ${item.position==='right-top'?'selected':''}>Right · top</option><option value="right-bottom" ${item.position==='right-bottom'?'selected':''}>Right · bottom</option></select><button class="overlay-remove" aria-label="Remove ${esc(item.name)}" onclick="removePosterOverlay(${item.id})">×</button></div>`).join('')}</div>`:'<div class="poster-assets-empty">No artwork added. Add sponsor or club marks to place them on exports.</div>'}</section>`;
  };
  if(state.page==='lineup')render();
})();
