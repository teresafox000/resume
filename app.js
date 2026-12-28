const STORAGE_KEY = 'resume-studio-data-v1';
const defaultData = {
  name:'Rohan Malhotra', role:'Business Analyst  |  Driving Data-Backed Decisions & Digital Transformation', email:'hello@1millionresume.com', phone:'+44 20-1234-0958', photo:'',
  summary:'Analytical and results-oriented Business Analyst with 8+ years of global experience bridging business needs and technology solutions. Skilled at gathering requirements, defining process improvements, and implementing digital transformation projects that deliver measurable business value. Proven expertise in stakeholder management, data-driven decision-making, and Agile delivery, with a track record of delivering impactful outcomes at Accenture and IBM.',
  skills:[['Core Skills','Business Process Modeling, Requirements Gathering, Data Analysis, Gap Analysis, Stakeholder Management'],['Technical Tools','SQL, Tableau, Power BI, JIRA, Confluence, MS Excel (Advanced)'],['Methodologies','Agile (Scrum, Kanban)']],
  jobs:[{title:'Business Analyst',company:'Accenture  |  London, UK',date:'Jan 2019 - Present',bullets:['Led enterprise-wide CRM implementation for a Fortune 100 banking client, reducing customer onboarding time by 40%.','Defined requirements and functional specifications for AI-powered analytics dashboards, resulting in $12M savings through better reporting insights.','Acted as the liaison between executives, developers, and product owners, ensuring alignment and achieving 95% project acceptance rate.','Introduced Agile business analysis practices, cutting delivery timelines by 25% and improving stakeholder satisfaction scores.']},{title:'Associate Business Analyst',company:'IBM  |  New York, NY',date:'Jul 2015 - Dec 2018',bullets:['Supported global supply chain optimization project for a major retail client, improving order processing efficiency by 30%.','Conducted business process re-engineering workshops across 3 countries, identifying and eliminating redundant steps that saved $5M annually.','Delivered user stories, workflow diagrams, and data models to support development of a cloud migration initiative.','Collaborated with QA teams to create test scenarios, reducing post-go-live defects by 22%.']}],
  education:[{title:'MBA, Business Analytics',school:'INSEAD Business School',year:'2015'},{title:'B.S. in Information Systems',school:'University of Illinois at Urbana-Champaign',year:'2013'}],
  certifications:['PMP (Project Management Professional) — PMI (2018)','Certified Business Analysis Professional (CBAP) — IIBA (2017)','Lean Six Sigma Green Belt — ASQ (2016)'], achievements:['Recognized as “Top Analyst — Digital Transformation” (Accenture, 2021).','Published case study on business process optimization in the International Institute of Business Analysis (IIBA) Journal.','Delivered keynote presentation on “Data-Driven Decision Making” at the BA World Conference (2022).'], sectionOrder:['summary','skills','experience','education','certifications','achievements'], sectionTitles:{summary:'Summary',skills:'Skills',experience:'Work Experience',education:'Education',certifications:'Certifications and Training',achievements:'Achievements'}, customSections:{}, links:{}
};
const wantsEdit = new URLSearchParams(location.search).get('edit') === '1';
const MAX_PHOTO_BYTES = 2 * 1024 * 1024;
const publicUrl = new URL('?view=public', location.href).href;
let data = normalizeData(defaultData);
let isPublic = true;
let revision = 0;
let editorClient;
let publishing = false;
let photoReading = false;

function normalizeData(value) {
  const result = { ...structuredClone(defaultData), ...value };
  result.sectionTitles = { ...defaultData.sectionTitles, ...result.sectionTitles };
  result.links = { ...result.links };
  result.customSections = Object.fromEntries(Object.entries(result.customSections ?? {}).filter(
    ([id, section]) => /^custom-\d+$/.test(id) && Array.isArray(section?.items)
  ));
  if (!Array.isArray(result.sectionOrder)) result.sectionOrder = [...defaultData.sectionOrder];
  result.sectionOrder = result.sectionOrder.filter(id =>
    typeof id === 'string' && (defaultData.sectionOrder.includes(id) || Object.hasOwn(result.customSections, id))
  );
  for (const key of ['skills', 'jobs', 'education', 'certifications', 'achievements']) {
    if (!Array.isArray(result[key])) result[key] = structuredClone(defaultData[key]);
  }
  result.skills = result.skills.filter(Array.isArray);
  result.jobs = result.jobs.filter(job => job && Array.isArray(job.bullets));
  result.education = result.education.filter(entry => entry && typeof entry === 'object');
  result.name = String(result.name ?? '');
  if (!/^data:image\/(?:png|jpe?g|webp|gif|avif|bmp|x-icon|vnd\.microsoft\.icon);base64,[a-z\d+/=]+$/i.test(result.photo)) {
    result.photo = '';
  }
  return result;
}

function readLocalResume() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY));
  } catch {
    return null;
  }
}

function readSnapshotLink() {
  if (!location.hash) return null;
  try {
    const bytes = Uint8Array.from(atob(location.hash.slice(1)), char => char.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return null;
  }
}
function esc(v=''){return String(v).replace(/[&<>'"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]))}
const editAttr=path=>isPublic?'':` contenteditable="true" data-edit="${path}" data-placeholder="点击此处输入文字" spellcheck="false"`;
function getPath(path){return path.split('.').reduce((value,key)=>value?.[key],data)}
function linkButton(path){const href=data.links[path]||'';if(isPublic)return /^https?:\/\//i.test(href)?`<a class="entry-link" href="${esc(href)}" target="_blank" rel="noopener" aria-label="打开相关材料">↗</a>`:'';return `<button class="entry-link edit-link" type="button" onclick="editLink('${path}')" aria-label="设置或删除跳转链接">↗</button>`}
function renderSection(type){const title=esc(data.sectionTitles[type]||type);if(type==='summary')return `<section class="section resume-section" data-section="summary" draggable="true"><div class="section-title"${editAttr('sectionTitles.summary')}>${title}${linkButton('sectionTitles.summary')}</div><p class="summary"${editAttr('summary')}>${esc(data.summary)}</p>${linkButton('summary')}</section>`;if(type==='skills')return `<section class="section resume-section" data-section="skills" draggable="true"><div class="section-title"${editAttr('sectionTitles.skills')}>${title}${linkButton('sectionTitles.skills')}</div>${data.skills.map((s,i)=>`<div class="skill-row"><strong${editAttr(`skills.${i}.0`)}>${esc(s[0])}${linkButton(`skills.${i}.0`)}</strong><span${editAttr(`skills.${i}.1`)}>${esc(s[1])}</span>${linkButton(`skills.${i}.1`)}</div>`).join('')}</section>`;if(type==='experience')return `<section class="section resume-section" data-section="experience" draggable="true"><div class="section-title"${editAttr('sectionTitles.experience')}>${title}${linkButton('sectionTitles.experience')}</div>${data.jobs.map((j,i)=>`<article class="job"><div class="job-head"><div><div class="job-title"${editAttr(`jobs.${i}.title`)}>${esc(j.title)}${linkButton(`jobs.${i}.link`)}</div><div class="job-company"${editAttr(`jobs.${i}.company`)}>${esc(j.company)}</div></div><div class="job-date"${editAttr(`jobs.${i}.date`)}>${esc(j.date)}</div></div><ul>${j.bullets.map((b,k)=>`<li><span${editAttr(`jobs.${i}.bullets.${k}`)}>${esc(b)}</span>${linkButton(`jobs.${i}.bullets.${k}`)}</li>`).join('')}</ul></article>`).join('')}</section>`;if(type==='education')return `<section class="section resume-section" data-section="education" draggable="true"><div class="section-title"${editAttr('sectionTitles.education')}>${title}${linkButton('sectionTitles.education')}</div>${data.education.map((e,i)=>`<div class="edu"><div><div class="edu-title"${editAttr(`education.${i}.title`)}>${esc(e.title)}${linkButton(`education.${i}.link`)}</div><div class="edu-school"${editAttr(`education.${i}.school`)}>${esc(e.school)}</div></div><div class="edu-year"${editAttr(`education.${i}.year`)}>${esc(e.year)}</div></div>`).join('')}</section>`;if(data.customSections[type]){const custom=data.customSections[type];return `<section class="section resume-section" data-section="${type}" draggable="true"><div class="section-title"${editAttr(`customSections.${type}.title`)}>${esc(custom.title)}${linkButton(`customSections.${type}.title`)}</div><ul class="simple-list">${custom.items.map((item,i)=>`<li><span${editAttr(`customSections.${type}.items.${i}`)}>${esc(item)}</span>${linkButton(`customSections.${type}.items.${i}`)}</li>`).join('')}</ul></section>`}const list=type==='certifications'?data.certifications:data.achievements;return `<section class="section resume-section" data-section="${type}" draggable="true"><div class="section-title"${editAttr(`sectionTitles.${type}`)}>${title}${linkButton(`sectionTitles.${type}`)}</div><ul class="simple-list">${list.map((item,i)=>`<li><span${editAttr(`${type}.${i}`)}>${esc(item)}</span>${linkButton(`${type}.${i}`)}</li>`).join('')}</ul></section>`}
function renderResume(){const photo=data.photo?`<img class="resume-photo" src="${data.photo}" alt="个人照片">`:`<div class="resume-photo placeholder">${esc((data.name||'R').slice(0,1))}</div>`;return `<div class="resume"><header class="resume-header"><div class="header-copy"><div class="name"${editAttr('name')}>${esc(data.name)}</div><div class="role"${editAttr('role')}>${esc(data.role)}</div><div class="contact"><span${editAttr('email')}>${esc(data.email)}</span><span${editAttr('phone')}>${esc(data.phone)}</span></div></div>${photo}</header>${data.sectionOrder.map(renderSection).join('')}</div>`}
function editor(){return `<aside class="side"><div class="eyebrow">Resume Studio</div><h1>你的在线简历</h1><p>「保存并发布」会更新公开简历。你也可以在其他设备上登录编辑。</p><div class="control-card"><h3>基本信息</h3>${field('name','姓名')}${field('role','职业标题')}${field('email','邮箱')}${field('phone','电话')}<label>一寸照片</label><input id="photo-upload" type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/avif,image/bmp,image/x-icon"><p class="hint">照片会随简历公开发布。请选择 2 MB 以内的图片。</p>${field('summary','个人简介',true)}</div><div class="control-card"><h3>内容管理</h3><p class="hint">点击简历中的文字直接编辑。拖动板块左侧的手柄调整顺序。</p><button class="button secondary small add-section" onclick="addSection()">＋ 新增板块</button><div class="editor-actions"><button class="button accent" id="publish-button" onclick="saveFromEditor()">保存并发布</button><button class="button secondary" onclick="copyPublicLink()">复制公开链接</button></div><p id="publish-status" class="publish-status" role="status"></p></div></aside>`}
function field(key,label,area=false){return `<label>${label}</label>${area?`<textarea data-field="${key}">${esc(data[key])}</textarea>`:`<input data-field="${key}" value="${esc(data[key])}" />`}`}
function app(){document.getElementById('app').innerHTML=`<div class="app-shell ${isPublic?'public':'edit-mode'}">${isPublic?'':`<header class="topbar"><div class="brand"><div class="brand-mark">R</div><span>Resume Studio</span></div><div class="top-actions"><button class="button secondary small" onclick="printResume()">打印 / PDF</button><button class="button accent small" onclick="lockEditor()">退出编辑</button></div></header>`}<main class="workspace">${isPublic?'<div></div>':editor()}<div class="resume-wrap">${renderResume()}</div></main><div id="toast" class="toast"></div></div>`; if(!isPublic) bindEditor();}
function setPath(path,value){const parts=path.split('.');let target=data;parts.slice(0,-1).forEach(part=>{target=target[part]});target[parts[parts.length-1]]=value}
function bindEditor(){document.querySelectorAll('[data-field]').forEach(el=>{el.oninput=e=>{data[e.target.dataset.field]=e.target.value;document.querySelector('.resume-wrap').innerHTML=renderResume();bindEditor()}});document.querySelectorAll('[data-edit]').forEach(el=>el.addEventListener('input',e=>setPath(e.currentTarget.dataset.edit,e.currentTarget.innerText)));document.querySelectorAll('.resume-section').forEach(section=>{const remove=document.createElement('button');remove.className='section-delete';remove.type='button';remove.textContent='删除';remove.title='删除板块';remove.addEventListener('click',e=>{e.stopPropagation();if(!confirm('删除这个板块？'))return;data.sectionOrder=data.sectionOrder.filter(id=>id!==section.dataset.section);document.querySelector('.resume-wrap').innerHTML=renderResume();bindEditor();toast('板块已删除')});section.appendChild(remove);section.addEventListener('dragstart',e=>{e.dataTransfer.setData('text/plain',section.dataset.section);section.classList.add('dragging')});section.addEventListener('dragover',e=>{e.preventDefault();section.classList.add('drag-over')});section.addEventListener('dragleave',()=>section.classList.remove('drag-over'));section.addEventListener('drop',e=>{e.preventDefault();const from=e.dataTransfer.getData('text/plain'),to=section.dataset.section;if(from===to)return;const order=data.sectionOrder;const a=order.indexOf(from),b=order.indexOf(to);if(a<0||b<0)return;order.splice(a,1);order.splice(b,0,from);document.querySelector('.resume-wrap').innerHTML=renderResume();bindEditor();toast('板块顺序已调整')});section.addEventListener('dragend',()=>section.classList.remove('dragging'))});document.getElementById('photo-upload').onchange=loadPhoto}

function editLink(path){const current=data.links[path]||'';const value=prompt('请输入跳转网址，例如 https://example.com。清空输入即可删除链接',current);if(value===null)return;if(value.trim())data.links[path]=value.trim();else delete data.links[path];document.querySelector('.resume-wrap').innerHTML=renderResume();bindEditor();toast(value.trim()?'已设置跳转链接':'已移除跳转链接')}
function addSection(){const title=prompt('请输入新板块标题');if(!title?.trim())return;const id='custom-'+Date.now();data.customSections[id]={title:title.trim(),items:['点击此处编辑内容']};data.sectionOrder.push(id);document.querySelector('.resume-wrap').innerHTML=renderResume();bindEditor();toast('已新增板块')}
function toast(msg){const t=document.getElementById('toast');t.textContent=msg;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),2200)}

function loadPhoto(event) {
  const input = event.target;
  const file = input.files?.[0];
  if (!file) return;
  input.value = '';
  if (file.size > MAX_PHOTO_BYTES) {
    setPublishStatus('请选择 2 MB 以内的照片。');
    return;
  }
  const reader = new FileReader();
  photoReading = true;
  input.disabled = true;
  reader.onload = () => {
    const { photo } = normalizeData({ photo: reader.result });
    if (!photo) {
      setPublishStatus('请选择 JPG、PNG 或其他支持的图片格式。');
      return;
    }
    data.photo = photo;
    document.querySelector('.resume-wrap').innerHTML = renderResume();
    bindEditor();
    setPublishStatus('照片已更新，请保存并发布。');
  };
  reader.onerror = () => setPublishStatus('读取照片失败，请重新选择。');
  reader.onloadend = () => {
    input.disabled = false;
    photoReading = false;
  };
  reader.readAsDataURL(file);
}

function setPublishStatus(message) {
  document.getElementById('publish-status').textContent = message;
}

async function saveFromEditor() {
  if (isPublic || publishing) return;
  if (photoReading) {
    setPublishStatus('正在读取照片，请稍后再发布。');
    return;
  }
  if (data.photo.split(',').at(-1).length > 4 * Math.ceil(MAX_PHOTO_BYTES / 3)) {
    setPublishStatus('原照片超过 2 MB。请选择较小的照片后再发布。');
    return;
  }
  const button = document.getElementById('publish-button');
  const content = structuredClone(data);
  publishing = true;
  button.disabled = true;
  setPublishStatus('正在发布…');
  try {
    const { data: nextRevision, error } = await editorClient.rpc('publish_resume', {
      new_content: content,
      expected_revision: revision
    });
    if (error) throw error;
    revision = nextRevision;
    setPublishStatus('已发布。其他设备打开公开链接即可看到新版。');
  } catch (error) {
    if (error.code === '40001') {
      setPublishStatus('其他设备已发布新版。请在新标签页打开编辑页查看新版，再合并此页的改动。');
    } else if (error.code === '42501' || error.code === 'PGRST301' || error.code === 'PGRST303') {
      setPublishStatus('当前登录权限已失效。请在新标签页重新登录后重试。');
    } else {
      setPublishStatus('未能确认发布结果。请检查网络后重试，当前改动仍在此页。');
    }
  } finally {
    publishing = false;
    button.disabled = false;
  }
}

async function copyPublicLink() {
  try {
    await navigator.clipboard.writeText(publicUrl);
    toast('公开链接已复制');
  } catch {
    prompt('复制公开链接', publicUrl);
  }
}

function printResume() { window.print(); }

async function lockEditor() {
  if (publishing) return;
  try {
    const { error } = await editorClient.auth.signOut({ scope: 'local' });
    if (error) throw error;
    location.href = publicUrl;
  } catch {
    setPublishStatus('退出失败，请检查网络后重试。');
  }
}

function showNotice(message, retry = false) {
  document.getElementById('app').innerHTML = `<main class="resume-notice control-card">
    <p role="status">${esc(message)}</p>
    ${retry ? '<button type="button" class="button accent" onclick="initialize()">重试</button>' : ''}
  </main>`;
}

function showSignIn(message = '') {
  document.getElementById('app').innerHTML = `<main class="resume-notice control-card">
    <h1>登录编辑简历</h1>
    <form id="sign-in">
      <label for="editor-email">邮箱</label>
      <input id="editor-email" name="email" type="email" autocomplete="username" required>
      <label for="editor-password">密码</label>
      <input id="editor-password" name="password" type="password" autocomplete="current-password" required>
      <p id="sign-in-status" role="status">${esc(message)}</p>
      <div class="editor-actions">
        <button type="submit" class="button accent">登录</button>
        <a class="button secondary" href="${esc(publicUrl)}">查看公开简历</a>
      </div>
    </form>
  </main>`;
  document.getElementById('sign-in').addEventListener('submit', signIn);
}

async function signIn(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const button = form.querySelector('button[type="submit"]');
  const status = document.getElementById('sign-in-status');
  button.disabled = true;
  status.textContent = '正在登录…';
  try {
    const { error } = await editorClient.auth.signInWithPassword({
      email: form.elements.email.value.trim(),
      password: form.elements.password.value
    });
    form.elements.password.value = '';
    if (error) {
      status.textContent = error.code === 'invalid_credentials' ? '邮箱或密码不正确。' : '登录失败，请检查网络后重试。';
      return;
    }
    await openCloudEditor();
  } catch {
    showNotice('暂时无法打开编辑页，请重试。', true);
  } finally {
    button.disabled = false;
  }
}

async function openCloudEditor() {
  const { data: allowed, error } = await editorClient.rpc('can_edit_resume');
  if (error) throw error;
  if (!allowed) {
    await editorClient.auth.signOut({ scope: 'local' });
    showSignIn('此账号没有编辑权限。');
    return;
  }
  const published = await resumeCloud.read();
  const localResume = published ? null : readLocalResume();
  revision = published?.revision ?? 0;
  data = normalizeData(published?.content ?? localResume ?? defaultData);
  isPublic = false;
  app();
  if (localResume) setPublishStatus('已载入此浏览器保存的简历。点击「保存并发布」即可同步到其他设备。');
  else if (!published) setPublishStatus('云端暂无简历。首次发布前，请先核对页面内容。');
}

async function initialize() {
  try {
    if (wantsEdit) {
      if (!resumeCloud.configured) {
        showNotice('云端编辑尚未配置。');
        return;
      }
      showNotice('正在打开编辑页…');
      editorClient = await resumeCloud.editor();
      const { data: { session } } = await editorClient.auth.getSession();
      if (session) await openCloudEditor();
      else showSignIn();
      return;
    }
    const snapshot = readSnapshotLink();
    if (snapshot) {
      data = normalizeData(snapshot);
    } else if (resumeCloud.configured) {
      showNotice('正在加载简历…');
      const published = await resumeCloud.read();
      if (!published) {
        showNotice('简历尚未发布。');
        return;
      }
      data = normalizeData(published.content);
    }
    app();
  } catch {
    showNotice(wantsEdit ? '暂时无法打开编辑页，请重试。' : '暂时无法加载公开简历，请重试。', true);
  }
}

initialize();
