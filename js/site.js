/* Carrier Companion — site behavior. Built by hand at Champion Digital Media. */
(function(){
  const nav=document.querySelector('.nav');
  const toggle=document.querySelector('.nav-toggle');
  if(toggle){toggle.addEventListener('click',()=>{nav.classList.toggle('open');toggle.setAttribute('aria-expanded',nav.classList.contains('open'));});}
  const onScroll=()=>{if(!nav)return;nav.classList.toggle('is-scrolled',window.scrollY>8);};
  onScroll();window.addEventListener('scroll',onScroll,{passive:true});


  const reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Product moments: each plays its moment from the film once, as it scrolls into view, then rests on the finished frame
  const moments=document.querySelectorAll('video.moment');
  if(!reduce&&'IntersectionObserver' in window){
    const mo=new IntersectionObserver(es=>es.forEach(e=>{if(!e.isIntersecting)return;const v=e.target;mo.unobserve(v);const p=v.play();if(p)p.catch(()=>{}); /* if playback is blocked the finished-frame poster stays */}),{threshold:.6});
    moments.forEach(v=>mo.observe(v));
  }

  // Call-to-action loop: only runs while on screen, never for reduced motion
  document.querySelectorAll('.cta-bg').forEach(v=>{
    if(reduce){v.removeAttribute('autoplay');v.pause();return;}
    if('IntersectionObserver' in window){new IntersectionObserver(([e])=>{if(e.isIntersecting){const p=v.play();if(p)p.catch(()=>{});}else v.pause();}).observe(v);}
  });

  // Film theater: custom play, native controls once playing
  document.querySelectorAll('[data-theater]').forEach(t=>{
    const v=t.querySelector('video'),b=t.querySelector('.theater-play');
    const start=()=>{v.controls=true;t.classList.add('playing');const p=v.play();if(p)p.catch(()=>{});};
    b.addEventListener('click',start);
    v.addEventListener('ended',()=>{t.classList.remove('playing');v.controls=false;v.load();});
    // Jumping to a moment needs a host that answers byte ranges. Production does; some preview hosts send the whole
    // file instead, and then the browser can't seek. A theater marked data-seekable asks the host first; where it
    // can't seek, the film is taken into memory once, in the background, keeping its place if it is already playing.
    let film=Promise.resolve();
    const src=v.querySelector('source');
    if('seekable' in t.dataset&&src&&window.fetch&&window.URL){
      const metadata=()=>{if(v.paused&&v.readyState===0){v.preload='metadata';v.load();}};
      film=fetch(src.src,{headers:{Range:'bytes=0-1'},cache:'no-store'}).then(r=>{
        if(r.status===206){if(r.body)r.body.cancel();metadata();return;}
        if(!r.ok)throw new Error(r.status);
        return r.blob().then(bl=>new Promise(done=>{
          const at=v.currentTime,was=!v.paused;
          v.addEventListener('loadedmetadata',()=>{if(at)v.currentTime=at;if(was){const p=v.play();if(p)p.catch(()=>{});}done();},{once:true});
          v.preload='auto';v.src=URL.createObjectURL(bl);}));
      }).catch(metadata);
    }
    t.playFrom=s=>{t.classList.add('is-loading');return film.then(()=>{t.classList.remove('is-loading');
      if(v.readyState>0)v.currentTime=s;else v.addEventListener('loadedmetadata',()=>{v.currentTime=s;},{once:true});start();});};
  });

  // Film chapters: each one starts the film at its moment and brings the film into view; the one playing is marked
  document.querySelectorAll('[data-chapters]').forEach(list=>{
    const t=document.querySelector(list.dataset.chapters);if(!t||!t.playFrom)return;
    const v=t.querySelector('video'),cs=[...list.querySelectorAll('[data-seek]')];
    cs.forEach(c=>c.addEventListener('click',()=>{c.classList.add('is-pending');t.playFrom(+c.dataset.seek).then(()=>c.classList.remove('is-pending'));t.scrollIntoView({behavior:reduce?'auto':'smooth',block:'center'});}));
    const mark=()=>{let cur=null;if(t.classList.contains('playing'))cs.forEach(c=>{if(v.currentTime>=c.dataset.seek-.05)cur=c;});
      cs.forEach(c=>{c.classList.toggle('is-current',c===cur);if(c===cur)c.setAttribute('aria-current','true');else c.removeAttribute('aria-current');});};
    ['play','timeupdate','seeked','ended'].forEach(e=>v.addEventListener(e,mark));
  });

  // No widows: keep the last two words of headings and paragraphs together
  const glue=el=>{const tw=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);const ns=[];let n;while((n=tw.nextNode()))ns.push(n);
    for(let i=ns.length-1;i>=0;i--){const t=ns[i].nodeValue;if(!/\S/.test(t))continue;const m=t.match(/^([\s\S]*\S)\s+(\S+\s*)$/);
      if(m){ns[i].nodeValue=m[1]+'\u00a0'+m[2];return;}
      for(let j=i-1;j>=0;j--){if(/\s$/.test(ns[j].nodeValue)){ns[j].nodeValue=ns[j].nodeValue.replace(/\s+$/,'\u00a0');return;}if(/\S/.test(ns[j].nodeValue))return;}
      return;}};
  document.querySelectorAll('h1,h2,h3,p,.faq .a,.person figcaption span,.chapter .line').forEach(glue);

  // Reveal on scroll
  const els=document.querySelectorAll('.reveal');
  if('IntersectionObserver' in window){
    const io=new IntersectionObserver((entries)=>{entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);}});},{rootMargin:'0px 0px -10% 0px',threshold:.1});
    els.forEach(el=>io.observe(el));
  }else{els.forEach(el=>el.classList.add('in'));}

  // FAQ: only one open at a time
  const faqs=document.querySelectorAll('.faq details');
  faqs.forEach(d=>d.addEventListener('toggle',()=>{if(d.open)faqs.forEach(o=>{if(o!==d)o.open=false;});}));

  // Demo form: posts to the Apps Script web app in apps-script/Code.gs, which appends a row to the Google Sheet.
  const DEMO_ENDPOINT='https://script.google.com/macros/s/AKfycbznA8wKOBDLbvBivKrHePs2FZXgk_Td4IWDMkSDfTb3cETZ-nmgoMwTafND3hq3ihMg_Q/exec';
  const form=document.querySelector('#demo-form');
  if(form){
    const note=document.querySelector('#form-note'),btn=form.querySelector('button[type=submit]'),label=btn.innerHTML;
    form.addEventListener('submit',async(e)=>{
      e.preventDefault();
      note.className='form-note';note.textContent='';
      if(!form.reportValidity())return;
      if(!DEMO_ENDPOINT){note.className='form-note error';note.textContent='The form is not connected yet. Call us at +1 (888) 232-0075.';return;}
      const data=new URLSearchParams(new FormData(form));
      data.set('page_url',location.href);
      btn.disabled=true;btn.textContent='Sending...';
      try{
        // Apps Script doesn't send CORS headers, so the response can't be read; a network error still throws.
        await fetch(DEMO_ENDPOINT,{method:'POST',mode:'no-cors',body:data});
        form.style.display='none';document.querySelector('#form-done').classList.add('show');
        window.scrollTo({top:form.getBoundingClientRect().top+window.scrollY-120,behavior:'smooth'});
      }catch(err){
        note.className='form-note error';note.textContent='Something went wrong. Please try again, or call +1 (888) 232-0075.';
      }finally{btn.disabled=false;btn.innerHTML=label;}
    });
  }
})();
