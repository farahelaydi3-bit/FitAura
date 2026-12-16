/* FITAURA Stylist: personalized wardrobe recommendations backed by Laravel. */
(function () {
    'use strict';

    function $(id) { return document.getElementById(id); }
    function cookie(name) {
        var prefix = name + '=';
        var entry = document.cookie.split('; ').find(function (part) { return part.indexOf(prefix) === 0; });
        return entry ? decodeURIComponent(entry.slice(prefix.length)) : '';
    }

    async function api(url, options) {
        options = options || {};
        var method = options.method || 'GET';
        var headers = { Accept: 'application/json' };
        var request = { method: method, credentials: 'same-origin', headers: headers };
        if (options.body !== undefined) {
            headers['Content-Type'] = 'application/json';
            request.body = JSON.stringify(options.body);
        }
        if (method !== 'GET' && method !== 'HEAD') {
            await fetch('/sanctum/csrf-cookie', { credentials: 'same-origin' });
            var xsrf = cookie('XSRF-TOKEN');
            if (xsrf) headers['X-XSRF-TOKEN'] = xsrf;
        }
        var response = await fetch(url, request);
        var data = await response.json().catch(function () { return {}; });
        if (!response.ok) {
            var error = new Error(data.message || 'We could not complete that request. Please try again.');
            error.status = response.status;
            error.data = data;
            throw error;
        }
        return data;
    }

    function setStylistStatus(message) {
        var status = $('stylist-status');
        if (status) status.textContent = message;
    }
    var list = $('convo-list');
    var welcome = $('welcome');
    var messagesEl = $('messages');
    var scrollEl = $('chat-scroll');
    var input = $('composer-input');
    var sendBtn = $('send-btn');
    var ctxBox = $('context-chips');
    var conversations = [];
    var messages = [];
    var activeId = null;
    var waiting = false;
    var feedbackBusy = {};
    var preferredStyles = [];
    var weatherTemperature = null;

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

    function renderUser(user) {
        var name = (user && user.name ? user.name : '').trim() || 'Account';
        $('user-name').textContent = name;
        $('user-avatar').textContent = name.split(/\s+/).map(function (part) { return part.charAt(0); }).join('').slice(0, 2).toUpperCase();
        if ($('user-plan')) $('user-plan').textContent = user.plan_name || 'Free plan';
        preferredStyles = Array.isArray(user.preferred_styles) ? user.preferred_styles : [];
        if (user.city) $('welcome-city').textContent = user.city;
    }

    function renderList() {
        list.innerHTML = '';
        conversations.forEach(function (conversation) {
            var li = document.createElement('li');
            var button = el('button', 'convo' + (String(conversation.id) === String(activeId) ? ' is-active' : ''));
            button.type = 'button';
            button.setAttribute('data-id', conversation.id);
            button.setAttribute('aria-current', String(String(conversation.id) === String(activeId)));
            button.appendChild(icon('icon-sparkles'));
            button.appendChild(el('span', '', conversation.title));
            li.appendChild(button);
            list.appendChild(li);
        });
    }

    function renderMessage(message) {
        var item = el('li', 'msg msg--' + (message.role === 'assistant' ? 'assistant' : 'user'));
        if (message.role === 'assistant') {
            var avatar = el('span', 'msg__avatar');
            avatar.setAttribute('aria-hidden', 'true');
            avatar.appendChild(icon('icon-sparkles'));
            item.appendChild(avatar);
        }

        var body = el('div', 'msg__body');
        if (message.role !== 'assistant') {
            body.textContent = message.text;
        } else {
            body.appendChild(el('p', 'msg__text', message.text));
            if (Array.isArray(message.items) && message.items.length) {
                var cards = el('div', 'msg__outfit');
                message.items.forEach(function (piece) {
                    var link = el('a', 'stylist-piece');
                    link.href = '../../pages/app/item-details.html?id=' + encodeURIComponent(piece.id);
                    if (piece.img) {
                        var photo = document.createElement('img');
                        photo.src = piece.img;
                        photo.alt = piece.name;
                        photo.loading = 'lazy';
                        photo.addEventListener('error', function () { photo.remove(); });
                        link.appendChild(photo);
                    }
                    var details = el('span', 'stylist-piece__details');
                    details.appendChild(el('span', 'stylist-piece__name', piece.name));
                    details.appendChild(el('span', 'stylist-piece__meta', piece.category + (piece.color ? ' · ' + piece.color : '')));
                    link.appendChild(details);
                    cards.appendChild(link);
                });
                body.appendChild(cards);
            }

            if (message.id && message.items && message.items.length) {
                var feedback = el('div', 'msg__feedback');
                if (message.feedback) {
                    feedback.appendChild(el('span', '', message.feedback > 0 ? 'Thanks, I’ll keep this in mind.' : 'Thanks, I’ll adjust future picks.'));
                } else {
                    feedback.appendChild(el('span', '', 'Was this look helpful?'));
                    [1, -1].forEach(function (value) {
                        var button = el('button', 'feedback-btn', value > 0 ? 'Like' : 'Not for me');
                        button.type = 'button';
                        button.setAttribute('data-message-id', message.id);
                        button.setAttribute('data-feedback', value);
                        button.setAttribute('aria-pressed', 'false');
                        feedback.appendChild(button);
                    });
                }
                body.appendChild(feedback);
            }
        }
        item.appendChild(body);
        return item;
    }

    function renderMessages() {
        var hasMessages = messages.length > 0;
        welcome.hidden = hasMessages;
        messagesEl.hidden = !hasMessages;
        messagesEl.innerHTML = '';
        messages.forEach(function (message) { messagesEl.appendChild(renderMessage(message)); });
        scrollEl.scrollTop = scrollEl.scrollHeight;
    }

    function activeContext() {
        return Array.prototype.map.call(ctxBox.querySelectorAll('.ctx.is-active[data-ctx]'), function (button) {
            return button.getAttribute('data-ctx');
        });
    }

    function showTyping() {
        var item = el('li', 'msg msg--assistant');
        item.id = 'typing';
        var avatar = el('span', 'msg__avatar');
        avatar.appendChild(icon('icon-sparkles'));
        var body = el('div', 'msg__body');
        var dots = el('span', 'typing');
        dots.setAttribute('aria-label', 'FITAURA is preparing your look');
        dots.innerHTML = '<span></span><span></span><span></span>';
        body.appendChild(dots);
        item.appendChild(avatar);
        item.appendChild(body);
        messagesEl.appendChild(item);
        scrollEl.scrollTop = scrollEl.scrollHeight;
    }

    function clearTyping() {
        var typing = $('typing');
        if (typing) typing.remove();
    }

    async function send(text) {
        text = (text || '').trim();
        if (!text || waiting) return;

        var optimisticId = 'pending-' + Date.now();
        if (!activeId) {
            activeId = optimisticId;
            conversations.unshift({ id: optimisticId, title: text.length > 56 ? text.slice(0, 53) + '…' : text });
        }
        messages.push({ role: 'user', text: text });
        input.value = '';
        waiting = true;
        sendBtn.disabled = true;
        renderList();
        renderMessages();
        showTyping();

        try {
            var context = activeContext();
            var payload = { text: text, context: context };
            if (weatherTemperature !== null) payload.weather_temperature = weatherTemperature;
            if (String(activeId).indexOf('pending-') !== 0) payload.conversation_id = activeId;
            setStylistStatus('Gemini is reviewing your closet…');
            var response = await api('/api/user/stylist/messages', { method: 'POST', body: payload });
            setStylistStatus('Gemini stylist');
            activeId = response.conversation.id;
            var current = conversations.find(function (entry) { return String(entry.id) === String(optimisticId); });
            conversations = conversations.filter(function (entry) { return String(entry.id) !== String(optimisticId) && String(entry.id) !== String(activeId); });
            conversations.unshift(response.conversation);
            messages.push(response.assistant_message);
            renderList();
        } catch (error) {
            if (error.status === 401 || error.status === 403) {
                window.location.assign('/login?next=%2Ffitaura%2Fpages%2Fapp%2Fstylist.html');
                return;
            }
            messages.push({ role: 'assistant', text: error.message || 'I could not reach your closet just now. Please try again.' });
            setStylistStatus('Gemini stylist');
        } finally {
            clearTyping();
            waiting = false;
            sendBtn.disabled = false;
            renderMessages();
            input.focus();
        }
    }

    async function openConversation(id) {
        if (waiting || String(id).indexOf('pending-') === 0) return;
        try {
            var response = await api('/api/user/stylist/conversations/' + encodeURIComponent(id));
            activeId = response.conversation.id;
            messages = response.messages || [];
            renderList();
            renderMessages();
        } catch (error) {
            if (error.status === 401 || error.status === 403) {
                window.location.assign('/login?next=%2Ffitaura%2Fpages%2Fapp%2Fstylist.html');
                return;
            }
            messagesEl.hidden = false;
            welcome.hidden = true;
            messagesEl.innerHTML = '';
            messagesEl.appendChild(renderMessage({ role: 'assistant', text: error.message }));
        }
    }

    sendBtn.addEventListener('click', function () { send(input.value); });
    input.addEventListener('keydown', function (event) {
        if (event.key === 'Enter' && !event.shiftKey) {
            event.preventDefault();
            send(input.value);
        }
    });
    welcome.addEventListener('click', function (event) {
        var prompt = event.target.closest('.prompt');
        if (prompt) send(prompt.getAttribute('data-prompt'));
    });
    list.addEventListener('click', function (event) {
        var button = event.target.closest('.convo[data-id]');
        if (button) openConversation(button.getAttribute('data-id'));
    });
    $('new-chat').addEventListener('click', function () {
        if (waiting) return;
        activeId = null;
        messages = [];
        renderList();
        renderMessages();
        input.focus();
    });
    ctxBox.addEventListener('click', function (event) {
        var chip = event.target.closest('.ctx[data-ctx]');
        if (!chip) return;
        var active = !chip.classList.contains('is-active');
        chip.classList.toggle('is-active', active);
        chip.setAttribute('aria-pressed', String(active));
    });
    messagesEl.addEventListener('click', async function (event) {
        var button = event.target.closest('.feedback-btn[data-message-id]');
        if (!button) return;
        var id = button.getAttribute('data-message-id');
        if (feedbackBusy[id]) return;
        feedbackBusy[id] = true;
        button.disabled = true;
        try {
            await api('/api/user/stylist/messages/' + encodeURIComponent(id) + '/feedback', {
                method: 'POST', body: { feedback: Number(button.getAttribute('data-feedback')) }
            });
            var message = messages.find(function (entry) { return String(entry.id) === String(id); });
            if (message) message.feedback = Number(button.getAttribute('data-feedback'));
            renderMessages();
        } catch (error) {
            button.disabled = false;
            button.title = error.message;
        } finally {
            feedbackBusy[id] = false;
        }
    });

    Promise.all([api('/api/user/profile'), api('/api/user/stylist/conversations')]).then(function (responses) {
        renderUser(responses[0].user || {});
        conversations = responses[1].conversations || [];
        renderList();
        renderMessages();
    }).catch(function (error) {
        if (error.status === 401 || error.status === 403) {
            window.location.assign('/login?next=%2Ffitaura%2Fpages%2Fapp%2Fstylist.html');
            return;
        }
        $('stylist-status').textContent = 'Could not load your account';
    });

    api('/api/weather/forecast').then(function (response) {
        var temperature = response.current && response.current.temperature;
        weatherTemperature = temperature === null || temperature === undefined ? null : Number(temperature);
        if (temperature !== null && temperature !== undefined) {
            $('weather-chip').lastChild.textContent = ' ' + Math.round(temperature) + '°' + (response.temperature_unit || 'C');
        }
    }).catch(function () {
        $('weather-chip').lastChild.textContent = ' Weather unavailable';
    });
})();





