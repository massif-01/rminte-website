import { surveyCopy } from './copy.mjs?v=privacy-1';
import { validEmail } from './fields.mjs?v=feedback-2';

const { mount, watchSchedule, writeMarkedText } = window.RM_OPEN_DAY_PAGE;
const $ = selector => document.querySelector(selector);
const form = $('#survey');
const email = $('#email');
const button = $('#send');
const result = $('#result');
let copy, session, state = 'loading', pending = false;

function error(el, index) {
  el.hidden = index === null;
  el.textContent = el.hidden ? '' : copy.errors[index];
  el.dataset.msg = index ?? '';
}

function checkGroup(group, i) {
  const ok = group.querySelector(':checked') !== null;
  error(group.querySelector('.error'), ok ? null : i === 1 ? 1 : 0);
  group.querySelectorAll('input').forEach(input => input.setAttribute('aria-invalid', String(!ok)));
}

const groups = surveyCopy.zh.questions.map((question, i) => {
  const group = document.createElement('fieldset');
  group.id = 'group' + i;
  group.tabIndex = -1;
  group.setAttribute('aria-labelledby', 'q' + i + ' mode' + i);
  group.setAttribute('aria-describedby', 'err' + i);
  const type = i === 1 ? 'radio' : 'checkbox';
  group.innerHTML = `<div class="q-title"><b aria-hidden="true">0${i + 1}</b><h2 id="q${i}"></h2><small id="mode${i}"></small></div>` +
    question.slice(1).map((_, j) =>
      `<label class="pick"><input type="${type}" name="q${i}" value="${j + 1}" aria-describedby="err${i}"><span></span></label>`
    ).join('') + `<p class="error" id="err${i}" role="alert" hidden></p>`;
  group.addEventListener('change', () => checkGroup(group, i));
  $('#questions').append(group);
  return group;
});

function checkEmail() {
  const value = email.value.trim();
  const msg = !value ? 2 : validEmail(value) ? null : 3;
  error($('#email-error'), msg);
  email.setAttribute('aria-invalid', String(msg !== null));
}
email.addEventListener('input', () => { if (!$('#email-error').hidden) checkEmail(); });

function render() {
  form.hidden = state !== 'open';
  $('#load-error').hidden = state !== 'unavailable';
  $('#load-error').textContent = copy.unavailable;
  result.hidden = !['thanks', 'early', 'closed'].includes(state);
  $('#result h1').textContent = result.hidden ? '' : copy[state];
  $('#result a').hidden = state === 'thanks';
  $('#result a').textContent = copy.back;
  document.title = (result.hidden ? copy.link : copy[state]) + ' · RMinte';
  if (!form.hidden) {
    const date = $('.meta time');
    date.dateTime = session.eventDate;
    date.textContent = session.eventDate.replaceAll('-', '.');
    const place = (RM_I18N.current() === 'zh' ? session.locationZh : session.locationEn).split('·')[0].trim();
    $('#city').textContent = place === 'Chengdu' || place === '成都' ? copy.city : place;
  }
  button.textContent = pending ? copy.sending : copy.submit;
  for (const control of form.elements) control.disabled = pending;
}

function changeState(next) {
  const previous = state;
  state = next;
  render();
  if (previous !== next && !result.hidden) {
    form.reset();
    if (previous !== 'loading') {
      window.scrollTo({ top: 0, behavior: 'instant' });
      $('#result h1').focus({ preventScroll: true });
    }
  }
}

mount(lang => {
  copy = RM_I18N.localize(surveyCopy, lang);
  $('#survey h1').textContent = copy.title;
  copy.questions.forEach(([title, ...options], i) => {
    const group = groups[i];
    group.querySelector('h2').textContent = title;
    group.querySelector('small').textContent = i === 1 ? copy.single : copy.multi;
    // A label can contain additional .rm-mark spans after the first render.
    group.querySelectorAll('.pick > span').forEach((el, n) => writeMarkedText(el, options[n]));
  });
  $('#email-title').textContent = copy.email;
  email.placeholder = copy.placeholder;
  const notice = $('#feedback-notice');
  notice.textContent = copy.notice;
  const policy = $('[data-footer-text="privacy"]');
  if (policy) {
    const link = document.createElement('a');
    link.href = `/privacy/?lang=${lang}#open-day`;
    link.textContent = RM_I18N.text({ zh: RM_SOFT.ui.zh.privacy, en: RM_SOFT.ui.en.privacy }, lang);
    link.target = '_blank';
    link.rel = 'noopener';
    notice.append(' ', link);
  }
  writeMarkedText($('#agreement'), copy.consent);
  $('#save-error').textContent = copy.failed;
  form.querySelectorAll('[data-msg]:not([hidden])').forEach(el => error(el, Number(el.dataset.msg)));
  render();
});

watchSchedule(data => {
  if (state === 'thanks') return;
  if (!data) return changeState('unavailable');
  if (!data.feedback) {
    changeState(session || !data.session ? 'closed' : 'early');
    session = null;
    return;
  }
  // Retain the original session when a second event starts later on the same day.
  if (session?.eventDate !== data.feedback.eventDate) {
    form.reset();
    session = data.feedback;
  }
  changeState('open');
});

form.addEventListener('submit', async event => {
  event.preventDefault();
  if (pending || state !== 'open') return;
  groups.forEach(checkGroup);
  checkEmail();
  const first = form.querySelector('[aria-invalid=true]');
  if (first) {
    first.closest('fieldset,.contact-block').scrollIntoView({ block: 'center', behavior: 'instant' });
    (first.closest('fieldset') || first).focus({ preventScroll: true });
    return;
  }
  const data = new FormData(form);
  const body = {
    sessionId: session.id,
    interests: data.getAll('q0').map(Number),
    identity: Number(data.get('q1')),
    preferences: data.getAll('q2').map(Number),
    email: data.get('email').trim(),
    subscribed: data.has('subscribed'),
  };
  pending = true;
  $('#save-error').hidden = true;
  render();
  try {
    const response = await fetch('/api/open-day/feedback', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    });
    if (response.status === 409) return changeState('closed');
    if (!response.ok || !(await response.json()).ok) throw new Error('submission');
    changeState('thanks');
  } catch {
    $('#save-error').hidden = false;
  } finally {
    pending = false;
    render();
  }
});
