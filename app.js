(function () {
  'use strict';

  const data = window.AX_STUDY_DATA;
  if (!data || !Array.isArray(data.interviews)) return;

  const interviews = data.interviews;

  const SOLUTION_LABELS = {
    full_workflow_and_exec_upskill: '전사 워크플로우 개편 + 임원 직접 학습 본안',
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
    caution: '거부선·경계',
    gap: '인식 간극',
    code: '현장 맥락',
  };

  const LOOP_STATES = {
    topdown: {
      title: '탑다운만 강행할 때: 숙련 현장 반발과 양식 이중화로 멈춤',
      desc: '현장 수기 일보와 부서별 원장 불일치를 둔 채 전사 표준 양식부터 내리꽂으면, 대체 불가능한 현장 반장들의 반발과 기존 보고서·신규 툴을 둘 다 채우는 양식 이중화가 터집니다.',
      fenceStroke: '#F87171',
      fenceLabel: '전사 일괄 강제 개편 (현업 저항 1-3개월 정면충돌)',
      topSub: '전사 새 보고 규격 일괄 지시 · 현장 예외 불허',
      botSub: '기름 묻은 수첩 반발 · 기존 엑셀과 새 툴 이중 입력',
      verdict: '파열 지점: 숙련 인력 이탈 위험 및 껍데기 입력으로 전락',
      arcColor: '#F87171',
      marker: 'url(#arrow-alert)',
    },
    bottomup: {
      title: '바텀업만 시도할 때: 결재권자의 구식 보고 회귀로 2주 만에 독박',
      desc: '기획·실무 허리층이 아무리 파이프라인을 정돈해 올려도, 임원이 종이 요약본을 다시 찾거나 타 본부 기득권을 정리해 주지 않으면 실무진 야근만 늘어나고 원점으로 돌아갑니다.',
      fenceStroke: '#FBBF24',
      fenceLabel: '탑다운 결재 변화 없는 실무진 단독 파이프라인 정비',
      topSub: '직접 화면 조작 회피 · 기존 구두 지시와 종이 보고 고수',
      botSub: '타 본부 원장 협조 거부 · 임원 의전용 요약본 추가 작성',
      verdict: '파열 지점: 실행 리더 32%가 임원 불신으로 개편 포기',
      arcColor: '#60A5FA',
      marker: 'url(#arrow-cobalt)',
    },
    pod: {
      title: '결재권자 1명과 직속 참모 3-5명의 최소 완결 루프',
      desc: '현장 인부와 타 본부 기득권에는 불간섭 철벽을 치고, 도장을 찍는 임원 1명(탑)과 원천 데이터를 올리는 직속 실무·참모 3-5명(바텀)만 한 묶음으로 가둡니다. 차주 실제 회의 안건 하나로 바닥 데이터 정제부터 월요일 15분 화면 직접 결재까지 한 바퀴를 먼저 돌릴 때 교착이 풀립니다.',
      fenceStroke: '#34D399',
      fenceLabel: '현장·타 본부 불간섭 경계 (임원 1 + 직속 참모 3-5명)',
      topSub: '종이 요약본 폐기 · 차주 실물 안건으로 15분 화면 결재',
      botSub: '양식 이중화 없이 단일 원장 정제 · 야간 재취합 반감',
      verdict: '결과: 6-8주 내 검토 리드타임 50% 단축 실증 후 전사 표준으로 확장',
      arcColor: '#34D399',
      marker: 'url(#arrow-ok)',
    },
  };

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function highlightRespondentText(text, codes) {
    const raw = String(text || '');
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
      if (r.start > cursor) {
        out += escapeHtml(raw.slice(cursor, r.start));
      }
      const cls = r.type === 'caution' ? 'q-caution' : r.type === 'opportunity' ? 'q-opportunity' : '';
      out += `<mark class="q-mark ${cls}" title="${escapeHtml(r.label)}">${escapeHtml(raw.slice(r.start, r.end))}</mark>`;
      cursor = r.end;
    }
    if (cursor < raw.length) {
      out += escapeHtml(raw.slice(cursor));
    }
    return out;
  }

  function renderDossierHtml(item, includePermalinkBtn) {
    const stance = STANCE_LABELS[item.adoption] || STANCE_LABELS.maybe;
    const p1Label = SOLUTION_LABELS[item.pass1_solution] || item.pass1_solution;
    const p2Label = SOLUTION_LABELS[item.pass2_solution] || item.pass2_solution;

    const turnsHtml = item.turns
      .map((t) => {
        const codesList = (t.codes || [])
          .map((c) => `<li><strong>${escapeHtml(CODE_TYPE_LABELS[c.type] || '코드')} · ${escapeHtml(c.label)}</strong></li>`)
          .join('');
        return `
          <article class="turn-block">
            <p class="speaker-q"><span class="speaker-label">질문 ${t.turn}</span>${escapeHtml(t.interviewer)}</p>
            <p class="speaker-a"><span class="speaker-label speaker-label-resp">${escapeHtml(item.name)}</span>${highlightRespondentText(t.respondent, t.codes)}</p>
            <details class="probe-details">
              <summary>꼬리 질문 의도와 추출 코드 (${(t.codes || []).length}건)</summary>
              <div class="probe-body">
                <p>${escapeHtml(t.probe_reason)}</p>
                ${codesList ? `<ul class="code-list">${codesList}</ul>` : ''}
              </div>
            </details>
          </article>
        `;
      })
      .join('');

    const condHtml = (item.conditions || []).map((c) => `<li>${escapeHtml(c)}</li>`).join('');
    const dealHtml = (item.dealbreakers || []).map((d) => `<li>${escapeHtml(d)}</li>`).join('');

    return `
      <div class="interview-dossier">
        <div class="dossier-main">
          <div class="persona-headline">
            <p class="persona-meta-line">
              ${escapeHtml(item.group_label)} · ${escapeHtml(item.name)} (${item.age}세 ${escapeHtml(item.sex)}, ${escapeHtml(item.region)}) · ${escapeHtml(item.role_short)} · <span class="${stance.cls}">${escapeHtml(stance.text)}</span>
            </p>
            <p class="persona-quote-lead">“${escapeHtml(item.one_liner)}”</p>
            <p class="persona-bg-text">${escapeHtml(item.profile_summary)}</p>
            ${
              includePermalinkBtn
                ? `<div class="permalink-row">
                     <button type="button" class="link-btn copy-link-btn" data-iid="${escapeHtml(item.id)}">이 인터뷰 링크 복사 (#${escapeHtml(item.id)})</button>
                   </div>`
                : ''
            }
          </div>
          <div class="dialogue-stream">
            ${turnsHtml}
          </div>
        </div>

        <aside class="dossier-rail" aria-label="${escapeHtml(item.name)} 판단 요약">
          <div class="rail-group">
            <h3>1차에서 2차 설문 이동</h3>
            <p class="rail-shift-note">
              1차: ${escapeHtml(p1Label)} (${item.pass1_score}점)<br>
              2차: ${escapeHtml(p2Label)} (${item.pass2_score}점)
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

  // Build Tabbed Stage & Continuous Stage
  const tablist = document.getElementById('interview-tablist');
  const panelsRoot = document.getElementById('interview-panels');
  const continuousList = document.getElementById('continuous-list');

  let activeId = interviews[0].id;
  let activeFilter = 'all';

  function buildInterviewsDom() {
    tablist.innerHTML = '';
    panelsRoot.innerHTML = '';
    continuousList.innerHTML = '';

    interviews.forEach((item, index) => {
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
        <span class="tab-name">${escapeHtml(item.name)} (${item.age}세)</span>
        <span class="tab-sub">${escapeHtml(item.role_short)}</span>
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

      // Sync tab selection if browser find-in-page reveals this hidden="until-found" panel
      panel.addEventListener('beforematch', () => {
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

      // Continuous accordion item
      const det = document.createElement('details');
      det.className = 'continuous-item';
      det.dataset.group = item.group;
      det.open = true;
      const stance = STANCE_LABELS[item.adoption] || STANCE_LABELS.maybe;
      det.innerHTML = `
        <summary>
          <span>${escapeHtml(item.name)} (${item.age}세 · ${escapeHtml(item.role_short)}) · <span class="${stance.cls}">${escapeHtml(stance.text)}</span></span>
        </summary>
        <div class="panel-inner">${renderDossierHtml(item, false)}</div>
      `;
      continuousList.appendChild(det);
    });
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

    // Continuous list sync
    const dets = Array.from(continuousList.querySelectorAll('.continuous-item'));
    let visibleCount = 0;
    for (const d of dets) {
      const show = groupValue === 'all' || d.dataset.group === groupValue;
      d.hidden = !show;
      if (show) visibleCount += 1;
    }
    const countEl = document.getElementById('continuous-count');
    if (countEl) countEl.textContent = `총 ${visibleCount}명의 6턴 인터뷰 녹취록`;
  }

  buildInterviewsDom();
  document.body.classList.add('show-highlights');

  // Tab click & Arrow key roving focus (Selection follows focus per Modern Web Guidance)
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

  // Scroller edge-fade fallback when CSS scroll-driven animations are unavailable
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

  // Group filter radios
  document.querySelectorAll('input[name="group-filter"]').forEach((radio) => {
    radio.addEventListener('change', (e) => {
      if (e.target.checked) applyGroupFilter(e.target.value);
    });
  });

  // Highlight toggle & Continuous reading toggle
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

  // Copy permalink button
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

  // Deadlock interactive diagram radios
  document.querySelectorAll('input[name="loop-mode"]').forEach((radio) => {
    radio.addEventListener('change', (e) => {
      const st = LOOP_STATES[e.target.value];
      if (!st) return;
      document.getElementById('loop-title').textContent = st.title;
      document.getElementById('loop-desc').textContent = st.desc;
      const fence = document.getElementById('svg-pod-fence');
      const fenceLbl = document.getElementById('svg-fence-label');
      const topSub = document.getElementById('svg-top-sub');
      const botSub = document.getElementById('svg-bot-sub');
      const verdict = document.getElementById('svg-verdict');
      const leftArc = document.getElementById('svg-left-arc');
      const rightArc = document.getElementById('svg-right-arc');

      fence.setAttribute('stroke', st.fenceStroke);
      fenceLbl.textContent = st.fenceLabel;
      fenceLbl.setAttribute('fill', st.fenceStroke);
      topSub.textContent = st.topSub;
      botSub.textContent = st.botSub;
      verdict.textContent = st.verdict;
      verdict.setAttribute('fill', st.fenceStroke);
      leftArc.setAttribute('stroke', st.arcColor);
      rightArc.setAttribute('stroke', st.arcColor);
      leftArc.setAttribute('marker-end', st.marker);
      rightArc.setAttribute('marker-end', st.marker);
    });
  });

  // Header scroll separation
  const header = document.querySelector('.site-header');
  const syncHeader = () => {
    if (header) header.classList.toggle('is-scrolled', window.scrollY > 12);
  };
  window.addEventListener('scroll', syncHeader, { passive: true });
  syncHeader();

  // Deep link hash support (#IDI-01 .. #IDI-10)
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
