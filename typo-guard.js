/* typo-guard.js — 마음 쉼터 공용 맞춤법·띄어쓰기 점검 모듈
 * 어떤 글쓰기 폼에서도 아래 2줄로 붙일 수 있습니다:
 *   import { preloadTypoGuard, checkBeforeSubmit } from './typo-guard.js';
 *   // 1) 글쓰기 폼 열 때: preloadTypoGuard();
 *   // 2) 등록 직전: const tg = await checkBeforeSubmit(text);
 *   //    if (tg.action === 'cancel') return; text = tg.text;
 *
 * 엔진: @gochim/core v0.2.0 (MIT License, https://github.com/nmcder/gochim)
 * 네트워크 전송 0회 · 등록/입력 폼 진입 시에만 1회 지연 로딩(브라우저 캐시 보관)
 */
const CORE_URL = './gochim-core.js?v=0.2.0';
let _loadPromise = null;
let _styleInjected = false;

export function preloadTypoGuard(){
  if (typeof window === 'undefined') return Promise.resolve(false);
  if (window.GochimCore && typeof window.GochimCore.check === 'function'){
    return Promise.resolve(true);
  }
  if (_loadPromise) return _loadPromise;
  _loadPromise = new Promise((resolve)=>{
    const s = document.createElement('script');
    s.src = CORE_URL;
    s.async = true;
    s.onload = () => resolve(!!(window.GochimCore && typeof window.GochimCore.check === 'function'));
    s.onerror = () => { _loadPromise = null; resolve(false); };
    document.head.appendChild(s);
  });
  return _loadPromise;
}

function injectStyle(){
  if (_styleInjected) return;
  _styleInjected = true;
  const st = document.createElement('style');
  st.id = 'typoGuardStyle';
  st.textContent = `
    .tg-back{position:fixed;inset:0;z-index:10050;background:rgba(20,16,12,.48);display:flex;align-items:center;justify-content:center;padding:18px;box-sizing:border-box}
    .tg-card{width:100%;max-width:420px;max-height:84vh;overflow:auto;background:var(--card,#FBF8F2);color:var(--ink,#2E2A25);border:1px solid var(--line-soft,rgba(80,66,48,.18));border-radius:16px;padding:18px 18px 15px;box-shadow:0 16px 42px rgba(20,16,12,.28);font-family:var(--sans,sans-serif)}
    .tg-head{margin:0 0 6px;font-family:var(--serif,serif);font-size:16px;font-weight:600}
    .tg-sub{margin:0 0 12px;font-size:12.5px;line-height:1.55;color:var(--ink-faint,#6F665B)}
    .tg-preview{margin:0 0 12px;padding:11px 12px;border-radius:10px;background:rgba(160,136,96,.08);font-family:var(--serif,serif);font-size:14.2px;line-height:1.85;white-space:pre-wrap;word-break:break-word}
    .tg-mark{background:rgba(244,186,44,.36);color:inherit;border-bottom:2px solid #D49018;border-radius:3px;padding:0 1px}
    .tg-list{list-style:none;margin:0 0 14px;padding:0;display:flex;flex-direction:column;gap:7px}
    .tg-item{font-size:12.5px;line-height:1.5;padding:7px 10px;border-radius:8px;background:rgba(160,136,96,.07);border:1px solid rgba(160,136,96,.18)}
    .tg-wrong{text-decoration:line-through;opacity:.7;margin-right:4px}
    .tg-right{font-weight:600;color:#8E5C0A}
    .tg-msg{display:block;font-size:11.5px;color:var(--ink-faint,#6F665B);margin-top:2px}
    .tg-actions{display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap}
    .tg-btn{appearance:none;border-radius:999px;padding:8px 14px;font-size:13px;font-weight:500;cursor:pointer;border:1px solid var(--line-soft,rgba(80,66,48,.22));background:transparent;color:var(--ink,#2E2A25)}
    .tg-btn.primary{background:var(--sage,#5C735B);border-color:var(--sage,#5C735B);color:#FFF}
    @media (prefers-color-scheme:dark){
      .tg-card{background:#24211D;color:#EDE6DA;border-color:rgba(255,244,220,.16)}
      .tg-mark{background:rgba(244,186,44,.32);border-bottom-color:#F0B53B}
      .tg-right{color:#F2C45B}
      .tg-btn{color:#EDE6DA;border-color:rgba(255,244,220,.22)}
    }
  `;
  document.head.appendChild(st);
}

function escapeHtml(s){
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildPreviewHtml(text, diags){
  let html = '';
  let cur = 0;
  for (const d of diags){
    if (d.start < cur) continue;
    html += escapeHtml(text.slice(cur, d.start));
    html += `<mark class="tg-mark">${escapeHtml(text.slice(d.start, d.end))}</mark>`;
    cur = d.end;
  }
  html += escapeHtml(text.slice(cur));
  return html;
}

/**
 * 글 등록 전 맞춤법·띄어쓰기 점검
 * @param {string} text 검사할 원문
 * @param {object} [opts] { title?: string, limit?: number }
 * @returns {Promise<{ action: 'ok'|'fix'|'cancel', text: string, count: number }>}
 */
export async function checkBeforeSubmit(text, opts = {}){
  const raw = String(text || '');
  if (raw.trim().length < 2) return { action: 'ok', text: raw, count: 0 };

  const ready = await preloadTypoGuard();
  if (!ready || !window.GochimCore){
    return { action: 'ok', text: raw, count: 0 };
  }

  let diags = [];
  try {
    diags = window.GochimCore.check(raw, { limit: opts.limit || 20 }) || [];
  } catch {
    return { action: 'ok', text: raw, count: 0 };
  }
  // 제안 단어가 있는 항목만 표시
  diags = diags.filter(d => d && d.suggestions && d.suggestions.length > 0 && d.end > d.start);
  if (!diags.length) return { action: 'ok', text: raw, count: 0 };

  const fixed = window.GochimCore.applyFixes(raw, diags);
  if (fixed === raw) return { action: 'ok', text: raw, count: 0 };

  injectStyle();
  return new Promise((resolve)=>{
    const back = document.createElement('div');
    back.className = 'tg-back';
    back.setAttribute('role', 'dialog');
    back.setAttribute('aria-modal', 'true');
    back.innerHTML = `
      <div class="tg-card">
        <h3 class="tg-head">${escapeHtml(opts.title || '맞춤법·띄어쓰기 확인')}</h3>
        <p class="tg-sub">고쳐 볼 만한 곳 <strong>${diags.length}곳</strong>이 있어요. 이 기기 안에서만 확인하며 밖으로 전송되지 않습니다.</p>
        <div class="tg-preview">${buildPreviewHtml(raw, diags)}</div>
        <ul class="tg-list">${diags.slice(0, 6).map(d => `
          <li class="tg-item">
            <span class="tg-wrong">${escapeHtml(raw.slice(d.start, d.end))}</span>→
            <span class="tg-right">${escapeHtml(d.suggestions[0])}</span>
            ${d.message ? `<span class="tg-msg">${escapeHtml(d.message)}</span>` : ''}
          </li>`).join('')}
        </ul>
        <div class="tg-actions">
          <button type="button" class="tg-btn" data-tg="cancel">취소</button>
          <button type="button" class="tg-btn" data-tg="keep">이대로 등록</button>
          <button type="button" class="tg-btn primary" data-tg="fix">고쳐서 등록</button>
        </div>
      </div>`;

    const done = (action, outText) => {
      back.remove();
      resolve({ action, text: outText, count: diags.length });
    };
    back.addEventListener('click', (e)=>{
      if (e.target === back){ done('cancel', raw); return; }
      const b = e.target.closest('button[data-tg]');
      if (!b) return;
      const act = b.dataset.tg;
      if (act === 'fix') done('fix', fixed);
      else if (act === 'keep') done('ok', raw);
      else done('cancel', raw);
    });
    document.body.appendChild(back);
  });
}

// 일반 스크립트(비모듈) 페이지에서도 바로 쓰기 위한 전역 노출
if (typeof window !== 'undefined'){
  window.TypoGuard = { preload: preloadTypoGuard, checkBeforeSubmit };
}
