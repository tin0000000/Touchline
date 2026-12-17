function pageTraining(){
  state.trainingSessions=Array.isArray(state.trainingSessions)?state.trainingSessions:[];
  const now=Date.now();
  const sessions=[...state.trainingSessions].sort((a,b)=>{
    const aUpcoming=Date.parse(`${a.date}T${a.time||'00:00'}`)>=now;
    const bUpcoming=Date.parse(`${b.date}T${b.time||'00:00'}`)>=now;
    if(aUpcoming!==bUpcoming)return aUpcoming?-1:1;
    return aUpcoming?`${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`):`${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`);
  });
  const entries=sessions.map(session=>{
    const attendance=session.attendance||{};
    const attending=state.players.filter(p=>attendance[p.id]==='yes').length;
    const unavailable=state.players.filter(p=>attendance[p.id]==='no').length;
    const awaiting=state.players.length-attending-unavailable;
    const eventDate=new Date(`${session.date}T${session.time||'09:00'}`);
    const upcoming=eventDate.getTime()>=now;
    const dateLabel=Number.isNaN(eventDate.getTime())?session.date:eventDate.toLocaleDateString(undefined,{weekday:'short',day:'numeric',month:'short',year:'numeric'});
    return `<article class="training-session">
      <div class="training-session-top"><span class="eyebrow">${upcoming?'UP NEXT':'SESSION LOG'} · ${esc(dateLabel)} · ${esc(session.time||'')}</span><span class="training-duration">${esc(session.duration||75)} min</span></div>
      <h3>${esc(session.focus)}</h3>
      <p class="training-location">${esc(session.venue||'Location to be confirmed')}</p>
      ${session.notes?`<p class="training-notes">${esc(session.notes)}</p>`:''}
      <details class="training-attendance"><summary><span>Attendance</span><b id="training-count-${esc(session.id)}">${attending} attending · ${unavailable} unavailable · ${awaiting} awaiting</b></summary>
        <div class="training-roster">${state.players.map(p=>`<label class="training-player">${face(p)}<span><strong>${esc(p.name)}</strong><small>#${p.number} · ${esc(positionText(p))}</small></span><select aria-label="${esc(p.name)} training attendance" onchange="setTrainingAttendance('${esc(session.id)}',${p.id},this.value)"><option value="pending" ${(attendance[p.id]||'pending')==='pending'?'selected':''}>Awaiting</option><option value="yes" ${attendance[p.id]==='yes'?'selected':''}>Attending</option><option value="no" ${attendance[p.id]==='no'?'selected':''}>Unavailable</option></select></label>`).join('')}</div>
      </details>
      <div class="training-actions"><button class="btn btn-light btn-sm" onclick="editTrainingSession('${esc(session.id)}')">Edit details</button><button class="btn btn-light btn-sm" onclick="copyTrainingReminder('${esc(session.id)}')">↗ Copy reminder</button><button class="text-link remove-player-btn" onclick="removeTrainingSession('${esc(session.id)}')">Remove</button></div>
    </article>`;
  }).join('');
  const actions='<button class="btn btn-light" onclick="setPage(\'fixtures\')">▦ &nbsp; Fixtures</button><button class="btn btn-light" onclick="downloadClubCalendar()">↓ &nbsp; Calendar file</button>';
  return `${title('SQUAD DEVELOPMENT','Training planner','Plan sessions, share the details, and keep attendance with your team record.',actions)}
    <div class="grid section-grid training-layout">
      <section class="panel form-card"><div class="eyebrow">NEW SESSION</div><h2>Schedule training</h2><p>Add a session for your squad. Attendance is saved with this team.</p>
        <div class="field"><label for="trainingFocus">SESSION FOCUS</label><select id="trainingFocus"><option>Technical training</option><option>Tactical session</option><option>Fitness</option><option>Set pieces</option><option>Recovery</option><option>Friendly match</option><option>Team meeting</option></select></div>
        <div class="two-fields"><div class="field"><label for="trainingDate">DATE</label><input id="trainingDate" type="date"></div><div class="field"><label for="trainingTime">START TIME</label><input id="trainingTime" type="time" value="18:00"></div></div>
        <div class="two-fields"><div class="field"><label for="trainingDuration">DURATION</label><select id="trainingDuration"><option value="60">60 minutes</option><option value="75" selected>75 minutes</option><option value="90">90 minutes</option><option value="120">2 hours</option></select></div><div class="field"><label for="trainingVenue">LOCATION</label><input id="trainingVenue" maxlength="80" placeholder="Training ground"></div></div>
        <div class="field"><label for="trainingNotes">NOTES FOR THE SQUAD</label><textarea id="trainingNotes" rows="3" maxlength="300" placeholder="What to bring, meeting point, or session plan"></textarea></div>
        <button class="btn btn-dark" onclick="addTrainingSession()">＋ Add training session</button>
      </section>
      <section class="panel training-list-panel"><div class="panel-head"><div><h2>Team sessions</h2><p class="muted">Attendance and reminders are managed per session.</p></div><span class="eyebrow">${sessions.length} TOTAL</span></div>
        ${entries||'<div class="training-empty"><span>⚽</span><strong>No training sessions yet</strong><p>Schedule your first session to start tracking attendance.</p></div>'}
      </section>
    </div>`;
}

function addTrainingSession(){
  const focus=$('#trainingFocus')?.value||'Training session';
  const date=$('#trainingDate')?.value||'';
  const time=$('#trainingTime')?.value||'';
  if(!date||!time){toast('Choose a session date and start time');return}
  state.trainingSessions=Array.isArray(state.trainingSessions)?state.trainingSessions:[];
  state.trainingSessions.push({id:`training-${Date.now()}-${Math.random().toString(36).slice(2,7)}`,focus,date,time,duration:+($('#trainingDuration')?.value||75),venue:$('#trainingVenue')?.value.trim()||'',notes:$('#trainingNotes')?.value.trim()||'',attendance:{}});
  save();render();toast('Training session added');
}

function editTrainingSession(id){
  const session=(state.trainingSessions||[]).find(item=>item.id===id);if(!session)return;
  const focuses=['Technical training','Tactical session','Fitness','Set pieces','Recovery','Friendly match','Team meeting'];
  const modal=$('#modal');
  modal.innerHTML=`<section class="substitution-modal training-edit-modal" role="dialog" aria-modal="true" aria-labelledby="trainingEditTitle"><button class="image-preview-close" onclick="closePreview()" aria-label="Close">×</button><div class="eyebrow">TEAM SESSION</div><h2 id="trainingEditTitle">Edit training details</h2><div class="field"><label for="trainingEditFocus">SESSION FOCUS</label><select id="trainingEditFocus">${focuses.map(f=>`<option ${session.focus===f?'selected':''}>${esc(f)}</option>`).join('')}</select></div><div class="two-fields"><div class="field"><label for="trainingEditDate">DATE</label><input id="trainingEditDate" type="date" value="${esc(session.date)}"></div><div class="field"><label for="trainingEditTime">START TIME</label><input id="trainingEditTime" type="time" value="${esc(session.time)}"></div></div><div class="two-fields"><div class="field"><label for="trainingEditDuration">DURATION</label><select id="trainingEditDuration">${[60,75,90,120].map(n=>`<option value="${n}" ${+session.duration===n?'selected':''}>${n===120?'2 hours':`${n} minutes`}</option>`).join('')}</select></div><div class="field"><label for="trainingEditVenue">LOCATION</label><input id="trainingEditVenue" maxlength="80" value="${esc(session.venue||'')}"></div></div><div class="field"><label for="trainingEditNotes">NOTES FOR THE SQUAD</label><textarea id="trainingEditNotes" rows="3" maxlength="300">${esc(session.notes||'')}</textarea></div><div class="modal-actions"><button class="btn btn-light" onclick="closePreview()">Cancel</button><button class="btn btn-dark" onclick="saveTrainingEdit('${esc(session.id)}')">Save session</button></div></section>`;
  modal.classList.add('open');
}

function saveTrainingEdit(id){
  const session=(state.trainingSessions||[]).find(item=>item.id===id);if(!session)return;
  const date=$('#trainingEditDate')?.value||'',time=$('#trainingEditTime')?.value||'';
  if(!date||!time){toast('Choose a session date and start time');return}
  session.focus=$('#trainingEditFocus')?.value||session.focus;session.date=date;session.time=time;session.duration=+($('#trainingEditDuration')?.value||75);session.venue=$('#trainingEditVenue')?.value.trim()||'';session.notes=$('#trainingEditNotes')?.value.trim()||'';
  save();closePreview();render();toast('Training session updated');
}

function removeTrainingSession(id){
  const session=(state.trainingSessions||[]).find(item=>item.id===id);
  if(!session||!confirm(`Remove the ${session.focus} session? Its attendance record will also be removed.`))return;
  state.trainingSessions=state.trainingSessions.filter(item=>item.id!==id);save();render();toast('Training session removed');
}

function setTrainingAttendance(sessionId,playerId,value){
  const session=(state.trainingSessions||[]).find(item=>item.id===sessionId);
  if(!session)return;
  session.attendance=session.attendance||{};
  session.attendance[playerId]=['yes','no'].includes(value)?value:'pending';
  save();
  const counts={yes:0,no:0,pending:0};
  state.players.forEach(p=>counts[session.attendance[p.id]||'pending']++);
  const label=document.getElementById(`training-count-${String(sessionId)}`);
  if(label)label.textContent=`${counts.yes} attending · ${counts.no} unavailable · ${counts.pending} awaiting`;
}

function copyTrainingReminder(id){
  const session=(state.trainingSessions||[]).find(item=>item.id===id);
  if(!session)return;
  const message=`Hi ${state.club} squad — ${session.focus} is on ${session.date} at ${session.time}${session.venue?' at '+session.venue:''}. ${session.notes?session.notes+' ':''}Please update your attendance in Touchline.`;
  try{navigator.clipboard.writeText(message).then(()=>toast('Training reminder copied for your squad chat')).catch(()=>prompt('Copy this training reminder',message))}catch(e){prompt('Copy this training reminder',message)}
}

function exportSquadCsv(){
  const columns=['Player','Jersey number','Positions','Availability','Fitness status','Expected return','Fitness notes','Appearances','Goals','Assists','Average rating'];
  const safe=value=>{let text=String(value??'');if(/^[\s]*[=+@-]/.test(text))text="'"+text;return `"${text.replace(/"/g,'""')}"`};
  const rows=[columns,...state.players.map(p=>[p.name,p.number,positionText(p),p.avail==='yes'?'Available':p.avail==='no'?'Unavailable':'Not responded',fitnessStatusText(p),p.fitness?.returnDate||'',p.fitness?.notes||'',p.apps,p.goals,p.assists,Number(p.rating||0).toFixed(1)])];
  const csv='\ufeff'+rows.map(row=>row.map(safe).join(',')).join('\r\n');
  const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
  const link=document.createElement('a');link.href=url;link.download=`${(state.club||'touchline').toLowerCase().replace(/[^a-z0-9]+/g,'-')}-squad.csv`;document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('Squad report downloaded');
}

function calendarEscape(value){return String(value||'').replace(/\\/g,'\\\\').replace(/\r?\n/g,'\\n').replace(/,/g,'\\,').replace(/;/g,'\\;')}
function calendarDateTime(date,time){return `${String(date||'').replace(/-/g,'')}T${String(time||'09:00').replace(':','')}00`}
function calendarEnd(date,time,duration){const start=new Date(`${date}T${time||'09:00'}:00`);if(Number.isNaN(start.getTime()))return calendarDateTime(date,time);start.setMinutes(start.getMinutes()+duration);const pad=n=>String(n).padStart(2,'0');return `${start.getFullYear()}${pad(start.getMonth()+1)}${pad(start.getDate())}T${pad(start.getHours())}${pad(start.getMinutes())}00`}
function downloadClubCalendar(){
  const events=[...(state.fixtures||[]).map(f=>({id:f.id,summary:`${state.club} vs ${f.opponent}`,date:f.date,time:f.time,duration:120,venue:f.venue,description:`${f.format||''}${f.bring?` · Bring: ${f.bring}`:''}`})),...(state.trainingSessions||[]).map(s=>({id:s.id,summary:`${state.club} training · ${s.focus}`,date:s.date,time:s.time,duration:+s.duration||75,venue:s.venue,description:s.notes||'Touchline team training session'}))].filter(e=>e.date&&e.time);
  if(!events.length){toast('Add a fixture or training session before exporting the calendar');return}
  const stamp=new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d{3}Z$/,'Z');
  const items=events.map(e=>['BEGIN:VEVENT',`UID:${calendarEscape(e.id||`${Date.now()}@touchline`)}`,`DTSTAMP:${stamp}`,`DTSTART:${calendarDateTime(e.date,e.time)}`,`DTEND:${calendarEnd(e.date,e.time,e.duration)}`,`SUMMARY:${calendarEscape(e.summary)}`,`DESCRIPTION:${calendarEscape(e.description)}`,`LOCATION:${calendarEscape(e.venue)}`,'END:VEVENT'].join('\r\n'));
  const content=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Touchline//Club Calendar//EN','CALSCALE:GREGORIAN',`X-WR-CALNAME:${calendarEscape(state.club)} fixtures and training`,...items,'END:VCALENDAR'].join('\r\n');
  const url=URL.createObjectURL(new Blob([content],{type:'text/calendar;charset=utf-8'}));const link=document.createElement('a');link.href=url;link.download=`${(state.club||'touchline').toLowerCase().replace(/[^a-z0-9]+/g,'-')}-club-calendar.ics`;document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('Club calendar downloaded');
}

function saveLineupPreset(){
  const starters=lineupStarters();if(!starters.length){toast('Choose a starting XI before saving a setup');return}
  const name=prompt('Name this lineup setup');if(!name||!name.trim())return;
  state.lineupPresets=Array.isArray(state.lineupPresets)?state.lineupPresets:[];
  state.lineupPresets.unshift({id:`preset-${Date.now()}`,name:name.trim().slice(0,32),format:state.format,formation:state.formation,ids:starters.map(p=>p.id),assignments:structuredClone(state.lineupAssignments||{}),positions:structuredClone(state.lineupPositions||{}),kit:state.lineupKit||'home'});
  state.lineupPresets=state.lineupPresets.slice(0,20);save();render();toast(`Saved lineup: ${name.trim()}`);
}

function applyLineupPreset(id){
  if(!id)return;
  const preset=(state.lineupPresets||[]).find(item=>String(item.id)===String(id));if(!preset)return;
  if(preset.format)state.format=preset.format;
  const count=formatCount();
  const ids=[...new Set((preset.ids||[]).map(Number))].filter(playerId=>player(playerId)&&!isUnavailableFromLineup(player(playerId))).slice(0,count);
  if(!ids.length){toast('No available players from that saved lineup');return}
  state.lineupIds=ids;
  state.formation=formationsForCount(count).includes(preset.formation)?preset.formation:recommendedFormation(count);
  state.lineupAssignments={};
  for(const [slot,playerId] of Object.entries(preset.assignments||{}))if(ids.includes(+playerId))state.lineupAssignments[slot]=+playerId;
  state.lineupPositions=structuredClone(preset.positions||{});state.lineupKit=preset.kit==='away'?'away':'home';
  save();render();toast(`Loaded lineup: ${preset.name}`);
}

function fitnessStatusText(p){
  const status=p?.fitness?.status||'fit';
  return status==='injured'?'INJURED':status==='suspended'?'SUSPENDED':'FIT';
}

function matchChronology(a,b){
  const dateA=Date.parse(a?.date||''),dateB=Date.parse(b?.date||'');
  if(Number.isFinite(dateA)&&Number.isFinite(dateB)&&dateA!==dateB)return dateA-dateB;
  const idA=parseInt(String(a?.id||'').replace(/\D/g,''),10)||0,idB=parseInt(String(b?.id||'').replace(/\D/g,''),10)||0;
  return idA-idB;
}

function editPlayerFitness(id){
  const p=player(id);if(!p)return;
  const fitness=p.fitness||{status:'fit',returnDate:'',notes:''};
  const modal=$('#modal');
  modal.innerHTML=`<section class="substitution-modal fitness-modal" role="dialog" aria-modal="true" aria-labelledby="fitnessTitle"><button class="image-preview-close" onclick="closePreview()" aria-label="Close">×</button><div class="eyebrow">PLAYER WELFARE</div><h2 id="fitnessTitle">${esc(p.name)}</h2><p>Fitness status controls whether this player can be selected for the lineup.</p><div class="field"><label for="fitnessStatus">MATCH STATUS</label><select id="fitnessStatus"><option value="fit" ${fitness.status==='fit'||!fitness.status?'selected':''}>Fit and available for selection</option><option value="injured" ${fitness.status==='injured'?'selected':''}>Injured</option><option value="suspended" ${fitness.status==='suspended'?'selected':''}>Suspended</option></select></div><div class="field"><label for="fitnessReturnDate">EXPECTED RETURN DATE</label><input id="fitnessReturnDate" type="date" value="${esc(fitness.returnDate||'')}"></div><div class="field"><label for="fitnessNotes">WELFARE NOTES</label><textarea id="fitnessNotes" rows="3" maxlength="240" placeholder="Add a short team note">${esc(fitness.notes||'')}</textarea></div><div class="modal-actions"><button class="btn btn-light" onclick="closePreview()">Cancel</button><button class="btn btn-dark" onclick="savePlayerFitness(${p.id})">Save player status</button></div></section>`;
  modal.classList.add('open');
}

function savePlayerFitness(id){
  const p=player(id);if(!p)return;
  p.fitness={status:['injured','suspended'].includes($('#fitnessStatus')?.value)?$('#fitnessStatus').value:'fit',returnDate:$('#fitnessReturnDate')?.value||'',notes:$('#fitnessNotes')?.value.trim()||''};
  save();closePreview();render();toast(`${p.name}: ${fitnessStatusText(p).toLowerCase()}`);
}

function bestFitScore(p,slot){
  const role=String(slot.label||'').toUpperCase();
  const aliases={GK:['GOALKEEPER','GK'],LB:['LEFT BACK','LB'],LWB:['LEFT WING-BACK','LEFT WING BACK','LWB'],CB:['CENTRE BACK','CENTER BACK','CB'],LCB:['CENTRE BACK','CENTER BACK','CB'],RCB:['CENTRE BACK','CENTER BACK','CB'],RB:['RIGHT BACK','RB'],RWB:['RIGHT WING-BACK','RIGHT WING BACK','RWB'],DM:['DEFENSIVE MIDFIELDER','HOLDING MIDFIELDER','CDM','DM'],CDM:['DEFENSIVE MIDFIELDER','HOLDING MIDFIELDER','CDM','DM'],CM:['CENTRAL MIDFIELDER','CENTRAL MID','CM'],LCM:['CENTRAL MIDFIELDER','CENTRAL MID','CM'],RCM:['CENTRAL MIDFIELDER','CENTRAL MID','CM'],AM:['ATTACKING MIDFIELDER','ATTACKING MID','CAM','AM'],CAM:['ATTACKING MIDFIELDER','ATTACKING MID','CAM','AM'],LM:['LEFT MIDFIELDER','LEFT MID','LEFT WINGER','WINGER','LM'],RM:['RIGHT MIDFIELDER','RIGHT MID','RIGHT WINGER','WINGER','RM'],LW:['LEFT WINGER','LEFT WING','WINGER','FORWARD'],RW:['RIGHT WINGER','RIGHT WING','WINGER','FORWARD'],ST:['STRIKER','CENTRE FORWARD','CENTER FORWARD','FORWARD','ST'],CF:['CENTRE FORWARD','CENTER FORWARD','FORWARD','STRIKER'],FW:['FORWARD','STRIKER','CENTRE FORWARD','CENTER FORWARD']};
  const wanted=aliases[role]||[role];
  const positions=(Array.isArray(p.positions)&&p.positions.length?p.positions:[p.pos||'']).map(value=>String(value).toUpperCase());
  for(let index=0;index<positions.length;index++)if(wanted.some(term=>positions[index]===term||positions[index].includes(term)||term.includes(positions[index])))return index===0?4:3;
  if(wanted.some(term=>positions.some(position=>position.includes('MIDFIELDER')&&term.includes('MID'))))return 1;
  return 0;
}

function autoBuildBestFitXI(){
  const count=formatCount();
  if(!formationsForCount(count).includes(state.formation))state.formation=recommendedFormation(count);
  state.lineupPositions={};
  const slots=formationSlots();
  let available=state.players.filter(p=>!isUnavailableFromLineup(p));
  const orderedSlots=slots.slice().sort((a,b)=>{
    const optionsA=available.filter(p=>bestFitScore(p,a)>0).length;
    const optionsB=available.filter(p=>bestFitScore(p,b)>0).length;
    return optionsA-optionsB||(a.label==='GK'?-1:b.label==='GK'?1:0);
  });
  const assignments={};
  for(const slot of orderedSlots){
    if(!available.length)break;
    available.sort((a,b)=>{
      const score=p=>bestFitScore(p,slot)*20+(Number(p.rating)||7)+Math.min(12,Number(p.apps)||0)*.03;
      return score(b)-score(a)||a.name.localeCompare(b.name);
    });
    const selected=available.shift();assignments[slot.id]=selected.id;
  }
  state.lineupAssignments=assignments;
  state.lineupIds=slots.map(slot=>assignments[slot.id]).filter(Boolean);
  if(!state.lineupIds.length){toast('No match-ready players are available');return}
  save();render();
  const short=state.lineupIds.length<count?` · ${state.lineupIds.length} of ${count} positions filled`:'';
  toast(`Best-fit lineup built${short}`);
}

function renderSeasonAnalytics(matches){
  const ordered=[...(matches||[])].sort(matchChronology);
  const played=ordered.length;
  const wins=ordered.filter(m=>m.result==='W').length;
  const draws=ordered.filter(m=>m.result==='D').length;
  const goalsFor=ordered.reduce((sum,m)=>sum+(Number(m.home)||0),0);
  const goalsAgainst=ordered.reduce((sum,m)=>sum+(Number(m.away)||0),0);
  const cleanSheets=ordered.filter(m=>Number(m.away)===0).length;
  const lastFive=ordered.slice(-5);
  const form=lastFive.map(m=>`<span class="form-chip ${m.result==='W'?'win':m.result==='D'?'draw':'loss'}" title="${esc(m.opponent)} · ${esc(m.home)}-${esc(m.away)}">${m.result==='W'?'W':m.result==='D'?'D':'L'}</span>`).join('')||'<span class="muted">No results yet</span>';
  const cumulative=[];let points=0;for(const match of ordered){points+=match.result==='W'?3:match.result==='D'?1:0;cumulative.push(points)}
  const recent=cumulative.slice(-10),maxPoints=Math.max(3,...recent),coords=recent.map((value,index)=>({x:recent.length===1?320:36+index*(568/(recent.length-1)),y:146-value/maxPoints*110,value}));
  const path=coords.map((point,index)=>`${index?'L':'M'} ${point.x} ${point.y}`).join(' ');
  const chart=played?`<svg class="season-chart" viewBox="0 0 640 190" role="img" aria-label="Cumulative league points over the season"><path class="chart-gridline" d="M36 36H604 M36 91H604 M36 146H604"/><path class="chart-line" d="${path}"/>${coords.map((point,index)=>`<circle class="chart-dot" cx="${point.x}" cy="${point.y}" r="4"><title>Match ${Math.max(1,played-coords.length+index+1)}: ${point.value} points</title></circle>`).join('')}<text x="36" y="176">MATCH ${Math.max(1,played-coords.length+1)}</text><text x="604" y="176" text-anchor="end">MATCH ${played}</text><text x="36" y="26">${points} SEASON POINTS</text></svg>`:'<div class="analytics-empty">Finish matches to build your season trend.</div>';
  const rate=played?Math.round(wins/played*100):0;
  const average=played?(goalsFor/played).toFixed(1):'0.0';
  return `<section class="panel season-analytics"><div class="analytics-heading"><div><span class="eyebrow">SEASON INTELLIGENCE</span><h2>Performance at a glance</h2><p class="muted">A rolling view of results and team output across ${played} matches.</p></div><div class="form-run"><span class="eyebrow">LAST FIVE</span><div>${form}</div></div></div><div class="analytics-metrics"><article><span>WIN RATE</span><strong>${rate}<small>%</small></strong><small>${wins} wins · ${draws} draws · ${played-wins-draws} losses</small></article><article><span>GOALS PER MATCH</span><strong>${average}</strong><small>${goalsFor} for · ${goalsAgainst} against</small></article><article><span>CLEAN SHEETS</span><strong>${cleanSheets}</strong><small>${played?Math.round(cleanSheets/played*100):0}% of matches</small></article><article><span>POINTS</span><strong>${points}</strong><small>3 for a win · 1 for a draw</small></article></div><div class="analytics-chart-wrap"><div><strong>Season form</strong><small>Cumulative points · last 10 matches</small></div>${chart}</div></section>`;
}

function exportMatchHistoryCsv(){
  const ordered=[...(state.history||[])].sort(matchChronology);
  if(!ordered.length){toast('There are no finished matches to export yet');return}
  const cell=value=>{let text=String(value??'');if(/^[\s]*[=+@-]/.test(text))text="'"+text;return `"${text.replace(/"/g,'""')}"`};
  const rows=[['Date','Club','Opponent','Competition','Format','Goals for','Goals against','Result','Team rating'],...ordered.map(m=>[m.date,state.club,m.opponent,m.competition,m.format,m.home,m.away,m.result,m.rating??''])];
  const content='\ufeff'+rows.map(row=>row.map(cell).join(',')).join('\r\n');
  const url=URL.createObjectURL(new Blob([content],{type:'text/csv;charset=utf-8'}));const link=document.createElement('a');link.href=url;link.download=`${(state.club||'touchline').toLowerCase().replace(/[^a-z0-9]+/g,'-')}-match-history.csv`;document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('Season match report downloaded');
}
