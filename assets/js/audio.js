// Audio management - works in both parent and iframe
var isInIframe = window.self !== window.parent;

var clickSound = new Audio('assets/click.wav');
var bgMusic = new Audio('assets/bg.wav');
bgMusic.loop = true;
var bgStarted = false;

function playClick() {
    clickSound.currentTime = 0;
    clickSound.play();
}

function startBgMusic() {
    if (!bgStarted) {
        bgMusic.play().then(function() {
            bgStarted = true;
        }).catch(function() {});
    }
}

if (isInIframe) {
    // Running in iframe - send clicks to parent
    document.addEventListener('click', function(e) {
        if (e.target.tagName === 'BUTTON' || e.target.closest('button')) {
            window.parent.postMessage('buttonClick', '*');
        }
    });

    // First click starts bg music
    document.addEventListener('click', function() {
        window.parent.postMessage('startBgMusic', '*');
    }, { once: true });
} else {
    // Running in parent - handle clicks directly
    document.addEventListener('click', function(e) {
        if (e.target.tagName === 'BUTTON' || e.target.closest('button')) {
            playClick();
        }
        startBgMusic();
    });

    // Listen for messages from iframes
    window.addEventListener('message', function(e) {
        if (e.data === 'buttonClick') {
            playClick();
        } else if (e.data === 'startBgMusic') {
            startBgMusic();
        }
    });
}