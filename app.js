(function () {
  'use strict';

  const data = window.AX_STUDY_DATA;
  if (!data || !Array.isArray(data.interviews)) return;

  const interviews = data.interviews;

  const SOLUTION_LABELS = {
    full_workflow_and_exec_upskill: '전사 워크플로우 개편 + 임원 학습 본안',
    exec_copilot_first: '임원·직속 참모 소수 코파일럿 선행',
    single_dept_visible_roi: '가시적 숫자 단일 병목 우선 자동화',
    turnkey_tool_no_change: '기존 방식 유지 무통증 턴키 도구',
    hold_until_hard_roi: '확정 재무 ROI 입증 전 추진 보류',
  };

  const STANCE_LABELS = {
    yes: { text: '본안 정공법 수용', cls: 'stance-yes' },
    maybe: { text: '단계적 징검다리 조건부 수용', cls: 'stance-maybe' },
    no: { text: '본안 거부 (단일 과제 또는 보류)', cls: 'stance-no' },
  };

  const CODE_TYPE_LABELS = {
    opportunity: '기회 신호',
    caution: '거부선',
    gap: '인식 간극',
    code: '현장 맥락',
  };

  const LOOP_STATES = {
    topdown: {
      title: '1. 위층 임원실의 탑다운 강행: 종이 요약본 관성과 현장 마찰',
      desc: '현장 원천 데이터가 정리되지 않은 상태에서 전사 새 양식부터 내리꽂거나, 반대로 본인은 화면을 직접 다루지 않고 옛날 종이 요약 보고만 찾으면 아래층 전체가 이중 입력 지옥에 빠집니다.',
      quote: '“내 돈 내고 회사까지 헤집으면서 사장이 학생처럼 매일 배워야 한다면 아예 성립 자체가 안 되는 거래입니다.” (박명기 · 성남 금융서비스 대표)',
    },
    foreman: {
      title: '2. 숙련 현장의 벽: 기름 묻은 수기 수첩을 건드리면 공장이 멈춤',
      desc: '20년 경력 베테랑 반장과 외근 시공 소장의 암묵지와 작업 호흡을 무시한 채 사무실 편의 위주 전사 표준화를 밀어붙이면, 핵심 숙련 인력의 반발과 이탈로 본업 자체가 흔들립니다.',
      quote: '“사무실 보고 편하자고 전사 워크플로우를 뜯었다가 숙련 반장님들 반발하고 퇴사 터지면 공장이 멈춥니다.” (김선웅 · 경남 함안 정밀가공 제조 임원)',
    },
    bottomup: {
      title: '3. 기획·허리층의 바텀업 독박: 윗선이 안 바뀌면 2주 만에 원점',
      desc: '실무 리더가 부서 간 재취합 누수를 가장 뼈저리게 겪으면서도 선뜻 나서지 못하는 이유는, 타 본부 기득권을 눌러줄 탑다운 결단 없이는 기존 엑셀과 새 툴을 둘 다 채우는 독박만 쓰기 때문입니다.',
      quote: '“새 파이프라인을 깔아놓고 옛날 엑셀·종이 보고서를 동시에 가져오라는 양식 이중화만큼은 절대 사양입니다.” (백병길 · 경기 안양 보험사 기획 관리자)',
    },
    pod: {
      title: '4. 주류 5인이 찾은 해법: 결재권자 1명과 직속 참모 3-5명 최소 루프',
      desc: '현장 인부와 타 본부 기득권에는 불간섭 철벽을 치고, 도장을 찍는 임원 1명(탑)과 원천 데이터를 올리는 직속 실무·참모 3-5명(바텀)만 한 묶음으로 가둡니다. 차주 실제 회의 안건 하나로 바닥 데이터 정제부터 월요일 15분 화면 직접 결재까지 한 바퀴를 먼저 돌릴 때 교착이 풀립니다.',
      quote: '“가시적 수율 숫자라는 잽이 앞에 있어야 워크플로우 개편이라는 본타가 이사회에서 먹힙니다.” (박상희 · 경남 창원 식료품 제조 임원)',
    },
  };

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function avatarSrc(id) {
    return `./assets/avatars/${id}.jpg`;
  }

  // Split long respondent paragraph into natural 2-sentence conversational chat bubbles without losing a single character
  function splitIntoChatChunks(rawText, codes) {
    const raw = String(rawText || '').trim();
    if (!raw) return [''];

    // Protect code quotes so we don't split right inside an inline coded quote if avoidable
    const quoteRanges = [];
    for (const c of codes || []) {
      const q = String(c.quote || '').trim();
      if (!q) continue;
      const idx = raw.indexOf(q);
      if (idx !== -1) quoteRanges.push([idx, idx + q.length]);
    }

    const insideQuote = (pos) => quoteRanges.some(([s, e]) => pos > s && pos < e);

    const sentences = [];
    let start = 0;
    for (let i = 0; i < raw.length; i++) {
      const ch = raw[i];
      const next = raw[i + 1];
      if ((ch === '.' || ch === '?' || ch === '!') && next === ' ' && !insideQuote(i + 1)) {
        // Avoid splitting after decimal numbers like 1.5
        const prev = raw[i - 1] || '';
        if (ch === '.' && /\d/.test(prev)) continue;
        sentences.push(raw.slice(start, i + 1).trim());
        start = i + 2;
      }
    }
    if (start < raw.length) {
      sentences.push(raw.slice(start).trim());
    }

    if (sentences.length <= 2) return [raw];

    const bubbles = [];
    let buf = [];
    let bufLen = 0;
    for (const s of sentences) {
      buf.push(s);
      bufLen += s.length;
      if (buf.length >= 2 || bufLen >= 135) {
        bubbles.push(buf.join(' '));
        buf = [];
        bufLen = 0;
      }
    }
    if (buf.length > 0) {
      if (bubbles.length > 0 && buf.join(' ').length < 55) {
        bubbles[bubbles.length - 1] += ' ' + buf.join(' ');
      } else {
        bubbles.push(buf.join(' '));
      }
    }
    return bubbles;
  }

  function highlightTextChunk(chunkText, codes) {
    const raw = String(chunkText || '');
    if (!Array.isArray(codes) || codes.length === 0) return escapeHtml(raw);

    const ranges = [];
    for (const c of codes) {
      const q = String(c.quote || '').trim();
      if (!q) continue;
      const start = raw.indexOf(q);
      if (start === -1) continue;
      const end = start + q.length;
      const overlaps = ranges.some((r) => !(end <= r.start || start >= r.end));
      if (!overlaps) {
        ranges.push({ start, end, type: c.type || 'code', label: c.label || '' });
      }
    }
    if (ranges.length === 0) return escapeHtml(raw);
    ranges.sort((a, b) => a.start - b.start);

    let out = '';
    let cursor = 0;
    for (const r of ranges) {
      if (r.start > cursor) out += escapeHtml(raw.slice(cursor, r.start));
      const cls = r.type === 'caution' ? 'q-caution' : r.type === 'opportunity' ? 'q-opportunity' : '';
      out += `<mark class="q-mark ${cls}" title="${escapeHtml(r.label)}">${escapeHtml(raw.slice(r.start, r.end))}</mark>`;
      cursor = r.end;
    }
    if (cursor < raw.length) out += escapeHtml(raw.slice(cursor));
    return out;
  }

  function renderDossierHtml(item, includePermalinkBtn) {
    const stance = STANCE_LABELS[item.adoption] || STANCE_LABELS.maybe;
    const p1Label = SOLUTION_LABELS[item.pass1_solution] || item.pass1_solution;
    const p2Label = SOLUTION_LABELS[item.pass2_solution] || item.pass2_solution;
    const portrait = avatarSrc(item.id);

    const turnsHtml = item.turns
      .map((t) => {
        const chunks = splitIntoChatChunks(t.respondent, t.codes);
        const bubblesHtml = chunks
          .map((ch) => `<div class="bubble-respondent"><p>${highlightTextChunk(ch, t.codes)}</p></div>`)
          .join('');

        const codeTags = (t.codes || [])
          .map((c) => `<span>· ${escapeHtml(CODE_TYPE_LABELS[c.type] || '코드')}: ${escapeHtml(c.label)}</span>`)
          .join(' ');

        return `
          <div class="chat-turn" data-turn="${t.turn}">
            <div class="msg-row-interviewer">
              <div class="interviewer-badge" aria-hidden="true">Q${t.turn}</div>
              <div class="bubble-interviewer">
                <p>${escapeHtml(t.interviewer)}</p>
                <p class="probe-whisper">질문 의도: ${escapeHtml(t.probe_reason)}</p>
              </div>
            </div>

            <div class="msg-row-respondent">
              <img src="${portrait}" alt="${escapeHtml(item.name)} 초상" class="resp-chat-avatar" loading="lazy" width="88" height="88">
              <div class="resp-bubbles-col">
                <span class="resp-speaker-meta">${escapeHtml(item.name)} · ${escapeHtml(item.role_short)} (${t.turn}/6턴)</span>
                ${bubblesHtml}
                ${codeTags ? `<div class="turn-takeaways">${codeTags}</div>` : ''}
              </div>
            </div>
          </div>
        `;
      })
      .join('');

    const condHtml = (item.conditions || []).map((c) => `<li>${escapeHtml(c)}</li>`).join('');
    const dealHtml = (item.dealbreakers || []).map((d) => `<li>${escapeHtml(d)}</li>`).join('');

    return `
      <div class="interview-dossier" data-dossier-id="${escapeHtml(item.id)}">
        <div class="dossier-main">
          <div class="persona-hero-card">
            <img src="${portrait}" alt="${escapeHtml(item.name)} 에디토리얼 초상 일러스트" class="persona-portrait-lg" width="248" height="248">
            <div>
              <p class="persona-meta-line">
                ${escapeHtml(item.group_label)} · ${escapeHtml(item.name)} (${item.age}세 ${escapeHtml(item.sex)}, ${escapeHtml(item.region)}) · ${escapeHtml(item.role_short)} · <span class="${stance.cls}">${escapeHtml(stance.text)}</span>
              </p>
              <p class="persona-quote-lead">“${escapeHtml(item.one_liner)}”</p>
              <p class="persona-bg-text">${escapeHtml(item.profile_summary)}</p>
              ${
                includePermalinkBtn
                  ? `<div class="permalink-row">
                       <button type="button" class="link-btn copy-link-btn" data-iid="${escapeHtml(item.id)}">이 대담방 링크 복사 (#${escapeHtml(item.id)})</button>
                     </div>`
                  : ''
              }
            </div>
          </div>

          <div class="chat-room">
            ${turnsHtml}
            <div class="step-Advance-bar" hidden>
              <span class="rail-shift-note step-progress-text">1 / 6턴 대화 진행 중</span>
              <button type="button" class="step-next-btn">다음 질문 던지기 (2/6) →</button>
            </div>
          </div>
        </div>

        <aside class="dossier-rail" aria-label="${escapeHtml(item.name)} 판단 요약">
          <div class="rail-group">
            <h3>1차 → 2차 설문 입장 변화</h3>
            <div class="score-shift-meter">
              <span>설득력 ${item.pass1_score}점 → ${item.pass2_score}점</span>
              <span class="${stance.cls}">${escapeHtml(item.adoption.toUpperCase())}</span>
            </div>
            <p class="rail-shift-note">
              1차: ${escapeHtml(p1Label)}<br>
              2차: ${escapeHtml(p2Label)}
            </p>
          </div>
          <div class="rail-group">
            <h3>도장을 찍는 수용 조건</h3>
            <ul class="rail-list">${condHtml}</ul>
          </div>
          <div class="rail-group">
            <h3>즉시 반려하는 절대 거부선</h3>
            <ul class="rail-list">${dealHtml}</ul>
          </div>
        </aside>
      </div>
    `;
  }

  const tablist = document.getElementById('interview-tablist');
  const panelsRoot = document.getElementById('interview-panels');
  const continuousList = document.getElementById('continuous-list');

  let activeId = interviews[0].id;
  let activeFilter = 'all';
  let stepByStep = false;
  const visibleTurnCounts = {};

  function buildInterviewsDom() {
    tablist.innerHTML = '';
    panelsRoot.innerHTML = '';
    continuousList.innerHTML = '';

    interviews.forEach((item, index) => {
      visibleTurnCounts[item.id] = 1;
      const isSelected = index === 0;
      const tab = document.createElement('button');
      tab.type = 'button';
      tab.role = 'tab';
      tab.id = `tab-${item.id}`;
      tab.dataset.iid = item.id;
      tab.dataset.group = item.group;
      tab.setAttribute('aria-selected', isSelected ? 'true' : 'false');
      tab.tabIndex = isSelected ? 0 : -1;
      tab.innerHTML = `
        <img src="${avatarSrc(item.id)}" alt="" class="tab-avatar" width="96" height="96">
        <span>
          <span class="tab-name">${escapeHtml(item.name)} (${item.age}세)</span>
          <span class="tab-sub">${escapeHtml(item.role_short)}</span>
        </span>
      `;
      tablist.appendChild(tab);

      const panel = document.createElement('div');
      panel.setAttribute('role', 'tabpanel');
      panel.id = item.id;
      panel.dataset.iid = item.id;
      panel.dataset.group = item.group;
      panel.setAttribute('aria-labelledby', `tab-${item.id}`);
      if (!isSelected) {
        panel.setAttribute('hidden', 'until-found');
      }
      panel.innerHTML = `<div class="panel-inner">${renderDossierHtml(item, true)}</div>`;

      panel.addEventListener('beforematch', () => {
        if (stepByStep) {
          stepByStep = false;
          const stepChk = document.getElementById('step-by-step-mode');
          if (stepChk) stepChk.checked = false;
          syncStepModeAll();
        }
        if (activeFilter !== 'all' && activeFilter !== item.group) {
          const allRadio = document.querySelector('input[name="group-filter"][value="all"]');
          if (allRadio) {
            allRadio.checked = true;
            applyGroupFilter('all', item.id);
            return;
          }
        }
        selectTab(item.id, false);
      });

      panelsRoot.appendChild(panel);

      const det = document.createElement('details');
      det.className = 'continuous-item';
      det.dataset.group = item.group;
      det.open = true;
      const stance = STANCE_LABELS[item.adoption] || STANCE_LABELS.maybe;
      det.innerHTML = `
        <summary>
          <img src="${avatarSrc(item.id)}" alt="" class="tab-avatar" width="72" height="72">
          <span>${escapeHtml(item.name)} (${item.age}세 · ${escapeHtml(item.role_short)}) · <span class="${stance.cls}">${escapeHtml(stance.text)}</span></span>
        </summary>
        <div class="panel-inner">${renderDossierHtml(item, false)}</div>
      `;
      continuousList.appendChild(det);
    });
  }

  function syncStepModeForContainer(dossierEl) {
    const iid = dossierEl.dataset.dossierId;
    const shown = stepByStep ? (visibleTurnCounts[iid] || 1) : 6;
    const turns = Array.from(dossierEl.querySelectorAll('.chat-turn'));
    turns.forEach((el, idx) => {
      el.hidden = idx >= shown;
    });
    const bar = dossierEl.querySelector('.step-Advance-bar');
    if (!bar) return;
    if (!stepByStep) {
      bar.hidden = true;
      return;
    }
    bar.hidden = false;
    const prog = bar.querySelector('.step-progress-text');
    const btn = bar.querySelector('.step-next-btn');
    if (shown < turns.length) {
      prog.textContent = `${shown} / ${turns.length}턴 대화 진행 중`;
      btn.textContent = `다음 질문 던지기 (${shown + 1}/${turns.length}) →`;
      btn.dataset.action = 'next';
    } else {
      prog.textContent = `6 / 6턴 대담 완독`;
      btn.textContent = `1턴부터 다시 보기`;
      btn.dataset.action = 'reset';
    }
  }

  function syncStepModeAll() {
    document.querySelectorAll('.interview-dossier').forEach(syncStepModeForContainer);
  }

  function selectTab(iid, moveFocus) {
    activeId = iid;
    const tabs = Array.from(tablist.querySelectorAll('[role="tab"]'));
    const panels = Array.from(panelsRoot.querySelectorAll('[role="tabpanel"]'));

    for (const tab of tabs) {
      const match = tab.dataset.iid === iid;
      tab.setAttribute('aria-selected', match ? 'true' : 'false');
      tab.tabIndex = match ? 0 : -1;
      if (match) {
        if (moveFocus) tab.focus();
        tab.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      }
    }

    for (const panel of panels) {
      const match = panel.dataset.iid === iid;
      const allowedByFilter = activeFilter === 'all' || panel.dataset.group === activeFilter;
      if (match) {
        panel.removeAttribute('hidden');
      } else if (allowedByFilter) {
        panel.setAttribute('hidden', 'until-found');
      } else {
        panel.setAttribute('hidden', '');
      }
    }
  }

  function applyGroupFilter(groupValue, preferredId) {
    activeFilter = groupValue;
    const tabs = Array.from(tablist.querySelectorAll('[role="tab"]'));
    const visibleIds = [];

    for (const tab of tabs) {
      const show = groupValue === 'all' || tab.dataset.group === groupValue;
      tab.hidden = !show;
      if (show) visibleIds.push(tab.dataset.iid);
    }

    const nextId = preferredId && visibleIds.includes(preferredId)
      ? preferredId
      : visibleIds.includes(activeId)
        ? activeId
        : visibleIds[0];

    if (nextId) selectTab(nextId, false);

    const dets = Array.from(continuousList.querySelectorAll('.continuous-item'));
    let visibleCount = 0;
    for (const d of dets) {
      const show = groupValue === 'all' || d.dataset.group === groupValue;
      d.hidden = !show;
      if (show) visibleCount += 1;
    }
    const countEl = document.getElementById('continuous-count');
    if (countEl) countEl.textContent = `총 ${visibleCount}명의 6턴 말풍선 대담록`;
  }

  buildInterviewsDom();
  document.body.classList.add('show-highlights');

  // Step-by-step button handler
  document.addEventListener('click', (e) => {
    const nextBtn = e.target.closest('.step-next-btn');
    if (!nextBtn) return;
    const dossier = nextBtn.closest('.interview-dossier');
    if (!dossier) return;
    const iid = dossier.dataset.dossierId;
    if (nextBtn.dataset.action === 'reset') {
      visibleTurnCounts[iid] = 1;
    } else {
      visibleTurnCounts[iid] = Math.min(6, (visibleTurnCounts[iid] || 1) + 1);
    }
    syncStepModeForContainer(dossier);
    if (visibleTurnCounts[iid] > 1) {
      const newlyShown = dossier.querySelector(`.chat-turn[data-turn="${visibleTurnCounts[iid]}"]`);
      if (newlyShown) newlyShown.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  });

  const stepModeCheck = document.getElementById('step-by-step-mode');
  if (stepModeCheck) {
    stepModeCheck.addEventListener('change', () => {
      stepByStep = stepModeCheck.checked;
      if (stepByStep) {
        Object.keys(visibleTurnCounts).forEach((k) => {
          visibleTurnCounts[k] = 1;
        });
      }
      syncStepModeAll();
    });
  }

  tablist.addEventListener('click', (e) => {
    const tab = e.target.closest('[role="tab"]');
    if (!tab || tab.hidden) return;
    selectTab(tab.dataset.iid, false);
    history.replaceState(null, '', `#${tab.dataset.iid}`);
  });

  tablist.addEventListener('keydown', (e) => {
    if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(e.key)) return;
    const visibleTabs = Array.from(tablist.querySelectorAll('[role="tab"]:not([hidden])'));
    if (visibleTabs.length === 0) return;
    const currentIdx = visibleTabs.findIndex((t) => t.dataset.iid === activeId);
    let nextIdx = currentIdx;
    if (e.key === 'ArrowRight') nextIdx = (currentIdx + 1) % visibleTabs.length;
    if (e.key === 'ArrowLeft') nextIdx = (currentIdx - 1 + visibleTabs.length) % visibleTabs.length;
    if (e.key === 'Home') nextIdx = 0;
    if (e.key === 'End') nextIdx = visibleTabs.length - 1;
    e.preventDefault();
    const targetId = visibleTabs[nextIdx].dataset.iid;
    selectTab(targetId, true);
    history.replaceState(null, '', `#${targetId}`);
  });

  if (typeof CSS !== 'undefined' && !CSS.supports('animation-timeline', 'scroll()') && 'IntersectionObserver' in window) {
    const tabs = tablist.querySelectorAll('[role="tab"]');
    if (tabs.length >= 2) {
      const first = tabs[0];
      const last = tabs[tabs.length - 1];
      const obs = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            tablist.classList.toggle(entry.target === first ? 'more-start' : 'more-end', entry.intersectionRatio < 1);
          }
        },
        { root: tablist, threshold: 1, rootMargin: '1px' }
      );
      obs.observe(first);
      obs.observe(last);
    }
  }

  document.querySelectorAll('input[name="group-filter"]').forEach((radio) => {
    radio.addEventListener('change', (e) => {
      if (e.target.checked) applyGroupFilter(e.target.value);
    });
  });

  const highlightCheck = document.getElementById('highlight-quotes');
  if (highlightCheck) {
    highlightCheck.addEventListener('change', () => {
      document.body.classList.toggle('show-highlights', highlightCheck.checked);
    });
  }

  const continuousCheck = document.getElementById('continuous-mode');
  const tabbedStage = document.getElementById('tabbed-stage');
  const continuousStage = document.getElementById('continuous-stage');
  if (continuousCheck && tabbedStage && continuousStage) {
    continuousCheck.addEventListener('change', () => {
      const isCont = continuousCheck.checked;
      tabbedStage.hidden = isCont;
      continuousStage.hidden = !isCont;
    });
  }

  const expandAllCheck = document.getElementById('expand-all-details');
  if (expandAllCheck) {
    expandAllCheck.addEventListener('change', () => {
      continuousList.querySelectorAll('.continuous-item').forEach((d) => {
        d.open = expandAllCheck.checked;
      });
    });
  }

  document.addEventListener('click', async (e) => {
    const btn = e.target.closest('.copy-link-btn');
    if (!btn) return;
    const iid = btn.dataset.iid;
    const url = `${location.origin}${location.pathname}#${iid}`;
    history.replaceState(null, '', `#${iid}`);
    try {
      await navigator.clipboard.writeText(url);
      const prev = btn.textContent;
      btn.textContent = `복사됨 (#${iid})`;
      setTimeout(() => {
        btn.textContent = prev;
      }, 1800);
    } catch (_) {
      btn.textContent = `#${iid}`;
    }
  });

  // Hero cutaway hotspots + radios sync
  function setLoopSpot(key) {
    const st = LOOP_STATES[key];
    if (!st) return;
    document.getElementById('loop-title').textContent = st.title;
    document.getElementById('loop-desc').textContent = st.desc;
    document.getElementById('loop-quote').textContent = st.quote;
    document.querySelectorAll('.hotspot').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.spot === key);
    });
    const radio = document.querySelector(`input[name="loop-mode"][value="${key}"]`);
    if (radio && !radio.checked) radio.checked = true;
  }

  document.querySelectorAll('input[name="loop-mode"]').forEach((radio) => {
    radio.addEventListener('change', (e) => {
      if (e.target.checked) setLoopSpot(e.target.value);
    });
  });

  document.querySelectorAll('.hotspot').forEach((btn) => {
    btn.addEventListener('click', () => setLoopSpot(btn.dataset.spot));
  });

  // Lightbox for 4 visual cards
  const lightbox = document.getElementById('card-lightbox');
  const lbImg = document.getElementById('lightbox-img');
  const lbCap = document.getElementById('lightbox-caption');
  const lbDl = document.getElementById('lightbox-download');
  const lbClose = document.getElementById('lightbox-close');

  document.querySelectorAll('.vcard-trigger').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!lightbox || !lbImg) return;
      lbImg.src = btn.dataset.full;
      lbImg.alt = btn.dataset.caption || '';
      if (lbCap) lbCap.textContent = btn.dataset.caption || '';
      if (lbDl) lbDl.href = btn.dataset.full;
      lightbox.showModal();
    });
  });

  if (lbClose && lightbox) {
    lbClose.addEventListener('click', () => lightbox.close());
    lightbox.addEventListener('click', (e) => {
      if (e.target === lightbox) lightbox.close();
    });
  }

  function applyHash() {
    const raw = (location.hash || '').replace(/^#/, '');
    if (/^IDI-\d{2}$/.test(raw) && interviews.some((x) => x.id === raw)) {
      selectTab(raw, false);
      const sec = document.getElementById('interviews');
      if (sec) sec.scrollIntoView({ block: 'start' });
    }
  }
  window.addEventListener('hashchange', applyHash);
  applyHash();
})();
