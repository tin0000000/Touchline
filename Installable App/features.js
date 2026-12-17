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
  const columns=['Player','Jersey number','Positions','Availability','Appearances','Goals','Assists','Average rating'];
  const safe=value=>{let text=String(value??'');if(/^[\s]*[=+@-]/.test(text))text="'"+text;return `"${text.replace(/"/g,'""')}"`};
  const rows=[columns,...state.players.map(p=>[p.name,p.number,positionText(p),p.avail==='yes'?'Available':p.avail==='no'?'Unavailable':'Not responded',p.apps,p.goals,p.assists,Number(p.rating||0).toFixed(1)])];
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
