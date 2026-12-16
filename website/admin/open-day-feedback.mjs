import { surveyCopy } from '../open-day/feedback/copy.mjs?v=privacy-1';

const questions = surveyCopy.zh.questions;
const endpoint = '/api/admin/open-day/feedback';

function values(row) {
  const time = new Date(row.createdAt + 8 * 3600000).toISOString().slice(0, 19).replace('T', ' ');
  const labels = (i, ids) => ids.map(id => questions[i][id]).join('、');
  return [time.slice(0, 10), time, labels(0, row.interests), questions[1][row.identity],
    labels(2, row.preferences), row.email, row.subscribed ? '已订阅' : '未订阅'];
}

function node(tag, text, className) {
  const el = document.createElement(tag);
  el.textContent = text;
  if (className) el.className = className;
  return el;
}

function item(row) {
  const [, time, interests, identity, preferences, email, status] = values(row);
  const answers = [interests, identity, preferences];
  const li = document.createElement('li');
  const details = document.createElement('details');
  const summary = document.createElement('summary');
  const stamp = node('time', time.slice(0, 16));
  stamp.dateTime = new Date(row.createdAt).toISOString();
  summary.append(stamp, node('span', email, 'email'),
    node('span', '提交时' + status, row.subscribed ? 'status subscribed' : 'status'));
  const dl = document.createElement('dl');
  questions.forEach(([title], i) => dl.append(node('dt', title), node('dd', answers[i])));
  details.append(summary, dl);
  li.append(details);
  return li;
}

function csvLine(fields) {
  return fields.map(text => {
    const value = /^[=+@-]/.test(text) ? "'" + text : text;
    return '"' + value.replaceAll('"', '""') + '"';
  }).join(',') + '\r\n';
}

export function setupFeedback({ api, report }) {
  const root = document.querySelector('#od-feedback');
  const list = root.querySelector('.feedback-list');
  const empty = root.querySelector('[data-empty]');
  const prev = root.querySelector('[data-prev]');
  const next = root.querySelector('[data-next]');
  const download = root.querySelector('[data-export]');
  const pages = [null];
  let page = 0, generation = 0;

  function reset() {
    generation++;
    pages.length = 1;
    page = 0;
    list.replaceChildren();
    list.hidden = empty.hidden = true;
    prev.disabled = next.disabled = download.disabled = true;
    root.querySelector('.ad-pager span').textContent = '';
  }

  async function load(index = 0) {
    if (!index) reset();
    const current = generation;
    prev.disabled = next.disabled = true;
    try {
      const data = await api(endpoint + (index ? '?before=' + pages[index] : ''));
      if (current !== generation) return;
      list.replaceChildren(...data.rows.map(item));
      page = index;
      pages[page + 1] = data.next;
      list.hidden = !data.rows.length;
      empty.hidden = !list.hidden;
      download.disabled = page === 0 && list.hidden;
      root.querySelector('.ad-pager span').textContent = '第 ' + (page + 1) + ' 页';
    } catch (error) {
      if (current === generation) report(error);
    } finally {
      if (current === generation) {
        prev.disabled = page === 0;
        next.disabled = !pages[page + 1];
      }
    }
  }
  prev.onclick = () => load(page - 1);
  next.onclick = () => load(page + 1);
  download.onclick = async () => {
    const current = generation;
    download.disabled = true;
    const parts = ['\uFEFF', csvLine(['开放日日期', '提交时间', ...questions.map(q => q[0]), '电子邮箱', '提交时是否订阅'])];
    try {
      let before = null;
      do {
        const data = await api(endpoint + '?export=1' + (before ? '&before=' + before : ''));
        if (current !== generation) return;
        parts.push(data.rows.map(row => csvLine(values(row))).join(''));
        before = data.next;
      } while (before);
      const link = document.createElement('a');
      link.href = URL.createObjectURL(new Blob(parts, {type:'text/csv;charset=utf-8'}));
      link.download = '开放日现场反馈.csv';
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    } catch (error) {
      if (current === generation) report(error);
    } finally {
      if (current === generation) download.disabled = false;
    }
  };
  return { load, reset };
}
