// Chatbot UI Component
import { invokeChat } from './api.js';

const ICONS = {
  chat: `<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>`,
  close: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>`,
  send: `<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 2 11 13M22 2l-7 20-4-9-9-4Z"/></svg>`,
  copy: `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>`,
  check: `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>`,
};

async function copyToClipboard(text) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Thử fallback bên dưới nếu trình duyệt chặn Clipboard API.
  }

  try {
    const field = document.createElement('textarea');
    field.value = text;
    field.setAttribute('readonly', '');
    field.style.position = 'fixed';
    field.style.opacity = '0';
    document.body.appendChild(field);
    field.select();
    const ok = document.execCommand('copy');
    field.remove();
    return ok;
  } catch {
    return false;
  }
}

export function renderChatUI() {
  const chatBubble = document.createElement('button');
  chatBubble.type = 'button';
  chatBubble.className = 'chat-bubble';
  chatBubble.innerHTML = `${ICONS.chat}<span class="chat-bubble-snow" aria-hidden="true">❄</span>`;
  chatBubble.setAttribute('aria-label', 'Mở chat với AI');
  chatBubble.title = 'Chat với Dứa AI';
  document.body.appendChild(chatBubble);

  const chatWindow = document.createElement('div');
  chatWindow.className = 'chat-window';
  chatWindow.hidden = true;
  chatWindow.setAttribute('role', 'dialog');
  chatWindow.setAttribute('aria-label', 'Chat với Dứa AI');
  chatWindow.innerHTML = `
    <div class="chat-header">
      <div class="chat-title">
        <span class="chat-avatar" aria-hidden="true">🎄</span>
        <div>
          <h3>Dứa AI</h3>
          <p>Trợ lý hoa Giáng sinh</p>
        </div>
      </div>
      <button class="chat-close chat-icon-btn" type="button" aria-label="Đóng chat" title="Đóng">${ICONS.close}</button>
    </div>
    <div class="chat-messages" id="chat-messages" aria-live="polite"></div>
    <div class="chat-input">
      <input type="text" id="chat-input-text" placeholder="Nhập câu hỏi..." aria-label="Nhập câu hỏi">
      <button id="chat-send-btn" class="chat-send-btn chat-icon-btn" type="button" aria-label="Gửi tin nhắn" title="Gửi">${ICONS.send}</button>
    </div>
  `;
  document.body.appendChild(chatWindow);

  const messagesContainer = chatWindow.querySelector('#chat-messages');
  const inputEl = chatWindow.querySelector('#chat-input-text');
  const sendBtn = chatWindow.querySelector('#chat-send-btn');

  function setCopyButtonState(button, copied) {
    button.innerHTML = copied ? ICONS.check : ICONS.copy;
    button.classList.toggle('is-copied', copied);
    button.setAttribute('aria-label', copied ? 'Đã sao chép' : 'Sao chép câu trả lời');
    button.title = copied ? 'Đã sao chép' : 'Sao chép';
  }

  function appendMessage(text, sender) {
    const msg = document.createElement('div');
    msg.className = sender === 'user' ? 'message-user' : 'message-ai';

    const textEl = document.createElement('span');
    textEl.className = 'message-text';
    textEl.textContent = text;
    msg.appendChild(textEl);

    if (sender === 'ai') {
      const copyBtn = document.createElement('button');
      copyBtn.type = 'button';
      copyBtn.className = 'chat-copy-btn chat-icon-btn';
      setCopyButtonState(copyBtn, false);

      let resetTimer;
      copyBtn.addEventListener('click', async () => {
        const ok = await copyToClipboard(text);
        if (!ok) return;
        setCopyButtonState(copyBtn, true);
        clearTimeout(resetTimer);
        resetTimer = setTimeout(() => setCopyButtonState(copyBtn, false), 1600);
      });

      msg.appendChild(copyBtn);
    }

    messagesContainer.appendChild(msg);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
  }

  appendMessage('Chào bạn! Mình là Dứa, giúp gì cho bạn hôm nay?', 'ai');

  async function handleSend() {
    const text = inputEl.value.trim();
    if (!text) return;

    appendMessage(text, 'user');
    inputEl.value = '';

    // Show typing indicator
    const typingIndicator = document.createElement('div');
    typingIndicator.className = 'message-ai typing';
    typingIndicator.textContent = '⏳ Chờ 🍍 xíu nhé...';
    messagesContainer.appendChild(typingIndicator);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;

    try {
      const reply = await invokeChat(text);
      typingIndicator.remove();
      appendMessage(reply, 'ai');
    } catch (e) {
      typingIndicator.remove();
      const detail = e?.message ? ` (${e.message})` : '';
      appendMessage(`Chưa kết nối được với AI${detail}. Vui lòng thử lại sau.`, 'ai');
    }
  }

  sendBtn.addEventListener('click', handleSend);
  inputEl.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') handleSend();
  });

  chatBubble.addEventListener('click', () => {
    chatWindow.hidden = !chatWindow.hidden;
    if (!chatWindow.hidden) inputEl.focus();
  });

  chatWindow.querySelector('.chat-close').addEventListener('click', () => {
    chatWindow.hidden = true;
  });
}
