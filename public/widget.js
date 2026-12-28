(function () {
  var scriptEl = document.currentScript;
  if (!scriptEl) return;
  var widgetKey = scriptEl.getAttribute("data-key");
  if (!widgetKey) return;

  var baseUrl = new URL(scriptEl.src).origin;
  var storageKey = "chatbot_visitor_" + widgetKey;
  var visitorId = localStorage.getItem(storageKey);
  if (!visitorId) {
    visitorId = "v_" + Math.random().toString(36).slice(2) + Date.now().toString(36);
    localStorage.setItem(storageKey, visitorId);
  }

  var lastId = 0;
  var isOpen = false;
  var cfg = { title: "Support", color: "#0ea5e9", welcome_message: "Hi! How can we help?" };

  var existingRoot = document.getElementById("chatbot-saas-widget-root");
  if (existingRoot) existingRoot.remove();

  var wrap = document.createElement("div");
  wrap.id = "chatbot-saas-widget-root";
  wrap.style.cssText = "position:fixed;bottom:20px;right:20px;z-index:999999;display:flex;flex-direction:column;align-items:flex-end;font-family:-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif;";
  document.body.appendChild(wrap);

  var chatIconSvg = '<svg xmlns="http://www.w3.org/2000/svg" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="width:26px;height:26px;display:block;flex-shrink:0;" aria-hidden="true"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>';
  var closeIconSvg = '<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="width:22px;height:22px;display:block;flex-shrink:0;" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>';

  var btn = document.createElement("button");
  btn.type = "button";
  btn.setAttribute("aria-label", "Open chat");
  btn.innerHTML = chatIconSvg;
  btn.style.cssText = "width:58px;height:58px;padding:0;margin:0;border-radius:999px;border:none;color:#ffffff;cursor:pointer;display:flex;align-items:center;justify-content:center;box-shadow:0 10px 25px rgba(15,23,42,0.25);background:" + cfg.color + ";transition:transform 0.15s ease;";
  wrap.appendChild(btn);

  var box = document.createElement("div");
  box.style.cssText = "display:none;width:340px;max-width:92vw;height:460px;background:#fff;border-radius:16px;border:1px solid #cbd5e1;box-shadow:0 20px 45px rgba(15,23,42,0.22);flex-direction:column;overflow:hidden;margin-bottom:12px;";
  wrap.insertBefore(box, btn);

  var header = document.createElement("div");
  header.style.cssText = "padding:14px 16px;color:#fff;font-weight:700;font-size:14px;display:flex;justify-content:space-between;align-items:center;background:" + cfg.color + ";";
  box.appendChild(header);

  var msgsEl = document.createElement("div");
  msgsEl.style.cssText = "flex:1;padding:12px;overflow-y:auto;background:#f8fafc;display:flex;flex-direction:column;gap:8px;font-size:13px;";
  box.appendChild(msgsEl);

  var form = document.createElement("form");
  form.style.cssText = "display:flex;padding:10px;border-top:1px solid #e2e8f0;background:#fff;gap:8px;";
  var input = document.createElement("input");
  input.placeholder = "Type a message...";
  input.style.cssText = "flex:1;padding:8px 12px;border:1px solid #cbd5e1;border-radius:10px;font-size:13px;outline:none;";
  var sendBtn = document.createElement("button");
  sendBtn.type = "submit";
  sendBtn.textContent = "Send";
  sendBtn.style.cssText = "padding:8px 14px;border:none;border-radius:10px;color:#fff;font-weight:700;font-size:13px;cursor:pointer;background:" + cfg.color + ";";
  form.appendChild(input);
  form.appendChild(sendBtn);
  box.appendChild(form);

  function addBubble(sender, text) {
    var d = document.createElement("div");
    var isUser = sender === "user";
    d.textContent = text;
    d.style.cssText = "max-width:82%;padding:9px 12px;border-radius:12px;line-height:1.4;word-wrap:break-word;" +
      (isUser ? "align-self:flex-end;background:" + cfg.color + ";color:#fff;" : "align-self:flex-start;background:#fff;color:#0f172a;border:1px solid #e2e8f0;");
    msgsEl.appendChild(d);
    msgsEl.scrollTop = msgsEl.scrollHeight;
  }

  function initSession() {
    fetch(baseUrl + "/api/widget/" + widgetKey + "/session", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify({ visitor_id: visitorId })
    })
      .then(function (r) { return r.json(); })
      .then(function (data) {
        if (data.widget) {
          cfg = data.widget;
          btn.style.background = cfg.color;
          header.style.background = cfg.color;
          sendBtn.style.background = cfg.color;
          header.innerHTML = "<span>" + cfg.title + "</span>";
        }
        msgsEl.innerHTML = "";
        if (!data.messages || data.messages.length === 0) {
          addBubble("bot", cfg.welcome_message);
        } else {
          data.messages.forEach(function (m) {
            addBubble(m.sender_type, m.content);
            lastId = Math.max(lastId, m.id);
          });
        }
      });
  }

  function pollMessages() {
    if (!isOpen) return;
    fetch(baseUrl + "/api/widget/" + widgetKey + "/messages?visitor_id=" + encodeURIComponent(visitorId) + "&after_id=" + lastId)
      .then(function (r) { return r.json(); })
      .then(function (data) {
        (data.messages || []).forEach(function (m) {
          if (m.id > lastId) {
            lastId = m.id;
            addBubble(m.sender_type, m.content);
          }
        });
      });
  }

  btn.addEventListener("click", function () {
    isOpen = !isOpen;
    box.style.display = isOpen ? "flex" : "none";
    btn.innerHTML = isOpen ? closeIconSvg : chatIconSvg;
    btn.setAttribute("aria-label", isOpen ? "Close chat" : "Open chat");
    if (isOpen && msgsEl.children.length === 0) initSession();
  });

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var text = input.value.trim();
    if (!text) return;
    input.value = "";
    fetch(baseUrl + "/api/widget/" + widgetKey + "/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify({ visitor_id: visitorId, message: text })
    }).then(function () { pollMessages(); });
  });

  setInterval(pollMessages, 2500);
})();
