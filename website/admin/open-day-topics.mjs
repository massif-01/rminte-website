const endpoint = '/api/admin/open-day/topics';

function formatBeijingTime(ms) {
  return new Date(ms + 8 * 3600000).toISOString().slice(0, 19).replace('T', ' ');
}

function node(tag, text, className) {
  const el = document.createElement(tag);
  el.textContent = text;
  if (className) el.className = className;
  return el;
}

function csvLine(fields) {
  return fields.map(text => {
    const s = String(text ?? '');
    const value = /^[=+@-]/.test(s) ? "'" + s : s;
    return '"' + value.replaceAll('"', '""') + '"';
  }).join(',') + '\r\n';
}

export function setupTopics({ api, toast, report }) {
  const root = document.querySelector('#od-topics');
  const list = root.querySelector('.topic-list');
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

  function renderItem(row) {
    const time = formatBeijingTime(row.createdAt);
    const li = document.createElement('li');
    const meta = document.createElement('div');
    meta.className = 'topic-meta';
    const stamp = node('time', time.slice(0, 16));
    stamp.dateTime = new Date(row.createdAt).toISOString();

    const ops = document.createElement('div');
    ops.className = 'topic-ops';

    const showInitial = () => {
      ops.replaceChildren();
      const delBtn = node('button', '删除', 'ad-btn');
      delBtn.type = 'button';
      delBtn.onclick = () => showConfirm();
      ops.append(delBtn);
    };

    const showConfirm = () => {
      ops.replaceChildren();
      const confirmBtn = node('button', '确认删除', 'ad-btn danger');
      confirmBtn.type = 'button';
      const cancelBtn = node('button', '取消', 'ad-btn');
      cancelBtn.type = 'button';
      cancelBtn.onclick = () => showInitial();
      confirmBtn.onclick = async () => {
        confirmBtn.disabled = cancelBtn.disabled = true;
        try {
          await api(`${endpoint}/${row.id}`, { method: 'DELETE' });
          toast('已删除', '该条话题建议已删除。');
          await load(page);
        } catch (error) {
          report(error);
          confirmBtn.disabled = cancelBtn.disabled = false;
        }
      };
      ops.append(confirmBtn, cancelBtn);
      confirmBtn.focus();
    };

    showInitial();
    meta.append(stamp, ops);
    const text = node('p', row.topic, 'topic-text');
    li.append(meta, text);
    return li;
  }

  async function load(index = 0) {
    if (!index) reset();
    const current = generation;
    prev.disabled = next.disabled = true;
    try {
      const data = await api(endpoint + (index ? '?before=' + pages[index] : ''));
      if (current !== generation) return;
      if (index > 0 && !data.rows.length) {
        await load(index - 1);
        return;
      }
      list.replaceChildren(...data.rows.map(renderItem));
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
    const parts = ['\uFEFF', csvLine(['提交日期', '提交时间', '话题内容'])];
    try {
      let before = null;
      do {
        const data = await api(endpoint + '?export=1' + (before ? '&before=' + before : ''));
        if (current !== generation) return;
        parts.push(data.rows.map(row => {
          const time = formatBeijingTime(row.createdAt);
          return csvLine([time.slice(0, 10), time, row.topic]);
        }).join(''));
        before = data.next;
      } while (before);
      const link = document.createElement('a');
      link.href = URL.createObjectURL(new Blob(parts, { type: 'text/csv;charset=utf-8' }));
      link.download = '开放日话题征集.csv';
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
