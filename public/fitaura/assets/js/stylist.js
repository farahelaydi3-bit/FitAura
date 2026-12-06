/* =====================================================
   FITAURA: AI stylist (demo)
   Replies are generated from sample wardrobe data, not a live model.
   To connect a real model, replace getReply() with a call to your backend.
   ===================================================== */
(function () {
    'use strict';

    var STORE_KEY = 'fitaura:chats';

    function $(id) { return document.getElementById(id); }

    function read(key) {
        try { return localStorage.getItem(key); } catch (e) { return null; }
    }

    /* ---------- Sidebar user + city ---------- */
    (function () {
        var name = read('fitaura:name') || 'Maya Reed';
        $('user-name').textContent = name;
        $('user-avatar').textContent = name.split(' ').map(function (p) { return p.charAt(0); }).join('').slice(0, 2).toUpperCase();

        var savedCity = read('fitaura:city');
        if (savedCity) $('welcome-city').textContent = savedCity.split(',')[0].trim();
    })();

    /* ---------- Sample replies ---------- */
    var PIECES = {
        shirt: 'Ivory silk shirt',
        denim: 'Straight-leg denim',
        boots: 'Camel ankle boots',
        cardigan: 'Soft grey cardigan',
        coat: 'Chocolate wool coat',
        beanie: 'Rust knit beanie'
    };

    function pieces(keys) {
        return keys.map(function (k) { return PIECES[k]; });
    }

    function getReply(text, context) {
        var t = text.toLowerCase();
        var tone = context.length ? ' I kept it ' + context.join(' and ').toLowerCase() + '.' : '';

        if (/client|lunch|meeting|work|polish/.test(t)) {
            return {
                text: 'For a polished look, start with your ivory silk shirt and let the chocolate wool coat do the structuring. Camel ankle boots keep it grounded if the weather turns.' + tone,
                items: pieces(['shirt', 'coat', 'boots'])
            };
        }
        if (/silk/.test(t)) {
            return {
                text: 'Your silk shirt works two ways: tucked into straight-leg denim for an easy day, or under the soft grey cardigan when you want something quieter. Camel boots suit both.' + tone,
                items: pieces(['shirt', 'denim', 'cardigan', 'boots'])
            };
        }
        if (/rain|weekend|casual|layer/.test(t)) {
            return {
                text: 'Keep it relaxed with the soft grey cardigan over straight-leg denim, then add the wool coat for the rain. The ankle boots handle wet pavements well.' + tone,
                items: pieces(['cardigan', 'denim', 'coat', 'boots'])
            };
        }
        if (/dinner|evening|night|date/.test(t)) {
            return {
                text: 'For the evening, the ivory silk shirt with your wool coat looks effortless. Swap in the denim if the place is relaxed, or keep it sleek with the boots.' + tone,
                items: pieces(['shirt', 'coat', 'boots'])
            };
        }
        if (/cold|winter|beanie|hat/.test(t)) {
            return {
                text: 'When it gets colder, layer the grey cardigan under the wool coat and add the rust knit beanie for a warm pop of colour.' + tone,
                items: pieces(['cardigan', 'coat', 'beanie'])
            };
        }
        return {
            text: 'Here is a balanced starting point from your wardrobe: the grey cardigan, straight-leg denim and camel boots. Tell me the occasion or the weather and I will refine it.' + tone,
            items: pieces(['cardigan', 'denim', 'boots'])
        };
    }

    /* ---------- Conversations ---------- */
    function seed() {
        return [
            {
                id: 'c1', title: 'Rainy Thursday meeting', messages: [
                    { role: 'user', text: 'What should I wear to a meeting on a rainy Thursday?' },
                    { role: 'assistant', text: 'Soft structure works well: the ivory silk shirt, straight-leg denim and your chocolate wool coat. The camel boots keep you comfortable in the rain.', items: pieces(['shirt', 'denim', 'coat', 'boots']) }
                ]
            },
            {
                id: 'c2', title: 'Dinner at Luca’s', messages: [
                    { role: 'user', text: 'Dinner at Luca’s on Saturday, something relaxed but nice.' },
                    { role: 'assistant', text: 'Try the silk shirt with straight-leg denim and the camel boots. Add the wool coat for the walk home.', items: pieces(['shirt', 'denim', 'boots', 'coat']) }
                ]
            },
            {
                id: 'c3', title: 'Weekend in Brighton', messages: [
                    { role: 'user', text: 'Packing for a windy weekend in Brighton.' },
                    { role: 'assistant', text: 'Pack the grey cardigan, denim, the wool coat and the rust beanie. Everything mixes, so you can pack light.', items: pieces(['cardigan', 'denim', 'coat', 'beanie']) }
                ]
            }
        ];
    }

    function load() {
        try {
            var saved = JSON.parse(localStorage.getItem(STORE_KEY));
            if (Array.isArray(saved) && saved.length) return saved;
        } catch (e) { }
        return seed();
    }

    function save() {
        try { localStorage.setItem(STORE_KEY, JSON.stringify(chats)); } catch (e) { }
    }

    var chats = load();
    var activeId = null; // null = new, empty conversation

    /* ---------- Elements ---------- */
    var list = $('convo-list');
    var welcome = $('welcome');
    var messagesEl = $('messages');
    var scrollEl = $('chat-scroll');
    var input = $('composer-input');
    var sendBtn = $('send-btn');
    var ctxBox = $('context-chips');

    /* ---------- Rendering ---------- */
    function el(tag, className, text) {
        var node = document.createElement(tag);
        if (className) node.className = className;
        if (text !== undefined) node.textContent = text;
        return node;
    }

    function icon(id) {
        var wrap = document.createElement('span');
        wrap.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#' + id + '"/></svg>';
        return wrap.firstChild;
    }

    function renderList() {
        list.innerHTML = '';
        chats.forEach(function (chat) {
            var li = document.createElement('li');
            var btn = el('button', 'convo' + (chat.id === activeId ? ' is-active' : ''));
            btn.type = 'button';
            btn.setAttribute('data-id', chat.id);
            if (chat.id === activeId) btn.setAttribute('aria-current', 'true');
            btn.appendChild(icon('icon-sparkles'));
            btn.appendChild(el('span', '', chat.title));
            li.appendChild(btn);
            list.appendChild(li);
        });
    }

    function buildMessage(msg) {
        var li = el('li', 'msg msg--' + msg.role);

        if (msg.role === 'assistant') {
            var avatar = el('span', 'msg__avatar');
            avatar.setAttribute('aria-hidden', 'true');
            avatar.appendChild(icon('icon-sparkles'));
            li.appendChild(avatar);
        }

        var body = el('div', 'msg__body');
        if (msg.role === 'assistant') {
            body.appendChild(el('p', 'msg__text', msg.text));

            if (msg.items && msg.items.length) {
                var items = el('div', 'msg__items');
                msg.items.forEach(function (name) { items.appendChild(el('span', 'msg__item', name)); });
                body.appendChild(items);
            }

            var links = el('div', 'msg__links');
            var plan = el('a', '', 'Add to planner');
            plan.href = 'planner.html';
            var closet = el('a', '', 'View in closet');
            closet.href = 'closet.html';
            links.appendChild(plan);
            links.appendChild(closet);
            body.appendChild(links);
        } else {
            body.textContent = msg.text;
        }

        li.appendChild(body);
        return li;
    }

    function renderMessages() {
        var chat = chats.filter(function (c) { return c.id === activeId; })[0];
        var has = chat && chat.messages.length > 0;

        welcome.hidden = !!has;
        messagesEl.hidden = !has;
        messagesEl.innerHTML = '';

        if (has) {
            chat.messages.forEach(function (m) { messagesEl.appendChild(buildMessage(m)); });
        }
        scrollEl.scrollTop = scrollEl.scrollHeight;
    }

    function showTyping() {
        var li = el('li', 'msg msg--assistant');
        li.id = 'typing';
        var avatar = el('span', 'msg__avatar');
        avatar.setAttribute('aria-hidden', 'true');
        avatar.appendChild(icon('icon-sparkles'));
        var body = el('div', 'msg__body');
        var dots = el('span', 'typing');
        dots.setAttribute('aria-label', 'FITAURA is typing');
        dots.innerHTML = '<span></span><span></span><span></span>';
        body.appendChild(dots);
        li.appendChild(avatar);
        li.appendChild(body);
        messagesEl.appendChild(li);
        scrollEl.scrollTop = scrollEl.scrollHeight;
    }

    function hideTyping() {
        var t = $('typing');
        if (t) t.remove();
    }

    /* ---------- Actions ---------- */
    function activeContext() {
        return Array.prototype.map.call(ctxBox.querySelectorAll('.ctx.is-active'), function (b) {
            return b.getAttribute('data-ctx');
        });
    }

    var waiting = false;

    function send(text) {
        text = (text || '').trim();
        if (!text || waiting) return;

        var chat = chats.filter(function (c) { return c.id === activeId; })[0];
        if (!chat) {
            chat = {
                id: 'c' + Date.now(),
                title: text.length > 28 ? text.slice(0, 28).trim() + '…' : text,
                messages: []
            };
            chats.unshift(chat);
            activeId = chat.id;
        }

        chat.messages.push({ role: 'user', text: text });
        save();
        input.value = '';
        renderList();
        renderMessages();

        waiting = true;
        sendBtn.disabled = true;
        showTyping();

        var reply = getReply(text, activeContext());
        setTimeout(function () {
            chat.messages.push({ role: 'assistant', text: reply.text, items: reply.items });
            save();
            hideTyping();
            waiting = false;
            sendBtn.disabled = false;
            if (activeId === chat.id) renderMessages();
            input.focus();
        }, 900);
    }

    /* ---------- Events ---------- */
    sendBtn.addEventListener('click', function () { send(input.value); });

    input.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            send(input.value);
        }
    });

    welcome.addEventListener('click', function (e) {
        var btn = e.target.closest('.prompt');
        if (btn) send(btn.getAttribute('data-prompt'));
    });

    list.addEventListener('click', function (e) {
        var btn = e.target.closest('.convo');
        if (!btn || waiting) return;
        activeId = btn.getAttribute('data-id');
        renderList();
        renderMessages();
    });

    $('new-chat').addEventListener('click', function () {
        if (waiting) return;
        activeId = null;
        renderList();
        renderMessages();
        input.focus();
    });

    ctxBox.addEventListener('click', function (e) {
        var chip = e.target.closest('.ctx[data-ctx]');
        if (!chip) return;
        var on = !chip.classList.contains('is-active');
        chip.classList.toggle('is-active', on);
        chip.setAttribute('aria-pressed', String(on));
    });

    /* ---------- Init ---------- */
    renderList();
    renderMessages();
})();