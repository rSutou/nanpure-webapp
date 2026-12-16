// フロントは表示と入力だけを担当する。正誤の判定はサーバだけが行う。
(() => {
  'use strict';
 
  const boardEl = document.getElementById('board');
  const pickerEl = document.getElementById('picker');
  const idInput = document.getElementById('puzzle-id');
  const submitBtn = document.getElementById('submit');
  const messageEl = document.getElementById('message');
  const rewardEl = document.getElementById('reward');
 
  const REWARD_MIME = /^image\/(png|jpeg|gif|webp)$/;
  const ARROWS = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -9, ArrowDown: 9 };
 
  let currentId = null;
  let cells = [];
 
  const say = (text) => {
    messageEl.textContent = text;
  };
 
  function clearBoard() {
    boardEl.replaceChildren();
    cells = [];
    currentId = null;
    submitBtn.disabled = true;
    rewardEl.hidden = true;
    rewardEl.removeAttribute('src');
  }
 
  /** 矢印キーでマスを移動する（左右は行をまたがない） */
  function moveFocus(e, i) {
    const d = ARROWS[e.key];
    if (d === undefined) return;
    const j = i + d;
    if (j < 0 || j > 80) return;
    if (Math.abs(d) === 1 && Math.floor(j / 9) !== Math.floor(i / 9)) return;
    e.preventDefault();
    cells[j].focus();
  }
 
  function buildBoard(initial) {
    for (let i = 0; i < 81; i++) {
      const r = Math.floor(i / 9);
      const c = i % 9;
      const input = document.createElement('input');
      input.className = 'cell';
      input.dataset.r = String(r);
      input.dataset.c = String(c);
      input.setAttribute('aria-label', `${r + 1}行${c + 1}列`);
      input.setAttribute('inputmode', 'numeric');
      input.setAttribute('autocomplete', 'off');
      input.maxLength = 1;
 
      if (initial[i] !== '0') {
        input.value = initial[i];
        input.readOnly = true;
        input.classList.add('given');
      } else {
        // 1〜9 以外は入力させない
        input.addEventListener('input', () => {
          input.value = input.value.replace(/[^1-9]/g, '').slice(-1);
        });
      }
      input.addEventListener('keydown', (e) => moveFocus(e, i));
 
      boardEl.appendChild(input);
      cells.push(input);
    }
    submitBtn.disabled = false;
  }
 
  async function loadPuzzle(id) {
    clearBoard();
    if (!Number.isInteger(id) || id < 1) {
      say('問題番号は 1 以上の整数で指定してください。');
      return;
    }
    say('読み込み中…');
    try {
      const res = await fetch(`/api/puzzles/${id}`);
      if (res.status === 404) {
        say(`問題 ${id} は見つかりません。`);
        return;
      }
      if (!res.ok) {
        say('問題を読み込めませんでした。');
        return;
      }
      const data = await res.json();
      currentId = data.id;
      buildBoard(data.initial);
      history.replaceState(null, '', `?id=${data.id}`);
      say('');
    } catch {
      say('通信に失敗しました。');
    }
  }
 
  async function submitAnswer() {
    // 空きマスの確認は、入力の手間を省くためだけのもの。正誤の判定はしない
    const answer = cells.map((cell) => cell.value || '0').join('');
    if (answer.includes('0')) {
      say('空いているマスがあります。すべて埋めてください。');
      return;
    }
 
    let solved = false;
    submitBtn.disabled = true;
    say('判定中…');
    try {
      const res = await fetch(`/api/puzzles/${currentId}/answer`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ answer }),
      });
      if (res.status === 400) {
        say('回答の形式が正しくありません。');
        return;
      }
      if (!res.ok) {
        say('サーバでエラーが発生しました。');
        return;
      }
      const result = await res.json();
      if (result.correct === true) {
        solved = true;
        say('正解です！');
        cells.forEach((cell) => {
          cell.readOnly = true;
        });
        const reward = result.reward;
        if (reward && REWARD_MIME.test(reward.mime)) {
          rewardEl.src = `data:${reward.mime};base64,${reward.data}`;
          rewardEl.hidden = false;
        }
      } else {
        say('正解ではありません。ルールに合っているか確認してください。');
      }
    } catch {
      say('通信に失敗しました。');
    } finally {
      submitBtn.disabled = solved || cells.length === 0;
    }
  }
 
  pickerEl.addEventListener('submit', (e) => {
    e.preventDefault();
    loadPuzzle(Number(idInput.value));
  });
  submitBtn.addEventListener('click', submitAnswer);
 
  const initialId = Number(new URLSearchParams(location.search).get('id')) || 1;
  idInput.value = String(initialId);
  loadPuzzle(initialId);
})();
 
