(function () {
    'use strict';
    var form = document.getElementById('demo-checkout');
    if (!form) return;
    form.addEventListener('submit', function (event) {
        event.preventDefault();
        try {
            localStorage.setItem('fitaura:demo-premium', 'true');
            localStorage.setItem('fitaura:demo-premium-name', form.elements.name.value.trim());
        } catch (e) { }
        window.location.href = 'success.html';
    });
})();
