const game = new Chess();
let selectedSquare = null;
let boardFlipped = false;

const boardElement = document.getElementById('board');
const statusElement = document.getElementById('status');
const resetBtn = document.getElementById('reset-btn');
const undoBtn = document.getElementById('undo-btn');
const flipBtn = document.getElementById('flip-btn');
const themeSelect = document.getElementById('theme-select');
const pieceSetSelect = document.getElementById('piece-set-select');
const whiteColorInput = document.getElementById('white-piece-color');
const blackColorInput = document.getElementById('black-piece-color');
const fullscreenBtn = document.getElementById('fullscreen-btn');
const volumeSlider = document.getElementById('volume-slider');
const soundThemeSelect = document.getElementById('sound-theme-select');

// Sound Logic
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
let masterVolume = 0.5;

const SOUND_THEMES = {
    standard: {
        move: { type: 'sine', startFreq: 200, endFreq: 50, duration: 0.1 },
        capture: { type: 'triangle', startFreq: 150, endFreq: 300, duration: 0.15 },
        check: { type: 'sawtooth', startFreq: 400, endFreq: 300, duration: 0.3 }
    },
    retro: {
        move: { type: 'square', startFreq: 440, endFreq: 440, duration: 0.05 },
        capture: { type: 'square', startFreq: 220, endFreq: 110, duration: 0.15 },
        check: { type: 'square', startFreq: 880, endFreq: 660, duration: 0.3 }
    },
    soft: {
        move: { type: 'sine', startFreq: 150, endFreq: 150, duration: 0.2, attack: 0.05 },
        capture: { type: 'sine', startFreq: 200, endFreq: 100, duration: 0.3, attack: 0.05 },
        check: { type: 'sine', startFreq: 300, endFreq: 250, duration: 0.4, attack: 0.05 }
    },
    wood: {
        move: { type: 'triangle', startFreq: 100, endFreq: 50, duration: 0.05 },
        capture: { type: 'triangle', startFreq: 150, endFreq: 50, duration: 0.08 },
        check: { type: 'square', startFreq: 200, endFreq: 150, duration: 0.2 }
    },
    glass: {
        move: { type: 'sine', startFreq: 800, endFreq: 800, duration: 0.1, decay: true },
        capture: { type: 'sine', startFreq: 1000, endFreq: 1200, duration: 0.2, decay: true },
        check: { type: 'sine', startFreq: 1200, endFreq: 1000, duration: 0.4, decay: true }
    },
    laser: {
        move: { type: 'sawtooth', startFreq: 400, endFreq: 100, duration: 0.1 },
        capture: { type: 'sawtooth', startFreq: 600, endFreq: 200, duration: 0.2 },
        check: { type: 'sawtooth', startFreq: 800, endFreq: 400, duration: 0.4, modulation: 20 }
    },
    bubble: {
        move: { type: 'sine', startFreq: 200, endFreq: 400, duration: 0.1 },
        capture: { type: 'sine', startFreq: 300, endFreq: 600, duration: 0.15 },
        check: { type: 'sine', startFreq: 500, endFreq: 800, duration: 0.3 }
    },
    drum: {
        move: { type: 'triangle', startFreq: 80, endFreq: 0, duration: 0.08 },
        capture: { type: 'square', startFreq: 60, endFreq: 0, duration: 0.1 },
        check: { type: 'sawtooth', startFreq: 100, endFreq: 20, duration: 0.3 }
    },
    futuristic: {
        move: { type: 'sawtooth', startFreq: 300, endFreq: 300, duration: 0.05 },
        capture: { type: 'sawtooth', startFreq: 500, endFreq: 100, duration: 0.15 },
        check: { type: 'square', startFreq: 800, endFreq: 200, duration: 0.4 }
    },
    subtle: {
        move: { type: 'sine', startFreq: 150, endFreq: 100, duration: 0.03, vol: 0.05 },
        capture: { type: 'triangle', startFreq: 180, endFreq: 120, duration: 0.05, vol: 0.08 },
        check: { type: 'sine', startFreq: 250, endFreq: 200, duration: 0.2, vol: 0.08 }
    }
};

function playSound(type) {
    if (masterVolume <= 0) return;

    if (audioCtx.state === 'suspended') {
        audioCtx.resume();
    }

    // Get parameters
    const themeName = soundThemeSelect.value || 'standard';
    const theme = SOUND_THEMES[themeName];
    // Map 'invalid' to a generic fail sound or skip
    if (type === 'invalid') return; // simplifying

    const params = theme[type];
    if (!params) return;

    const osc = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();

    osc.connect(gainNode);
    gainNode.connect(audioCtx.destination);

    const vol = params.vol ? params.vol * masterVolume : 0.1 * masterVolume;
    const duration = params.duration || 0.1;

    osc.type = params.type || 'sine';

    // Pitch Envelope
    osc.frequency.setValueAtTime(params.startFreq, audioCtx.currentTime);
    if (params.endFreq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(params.endFreq, 0.01), audioCtx.currentTime + duration);
    }

    // Gain Envelope
    if (params.attack) {
        gainNode.gain.setValueAtTime(0, audioCtx.currentTime);
        gainNode.gain.linearRampToValueAtTime(vol, audioCtx.currentTime + params.attack);
        gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
    } else if (params.decay) {
        gainNode.gain.setValueAtTime(vol, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
    } else {
        gainNode.gain.setValueAtTime(vol, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
    }

    osc.start();
    osc.stop(audioCtx.currentTime + duration);
}

// Unicode pieces
const PIECES_UNICODE = {
    'p': '♟', 'r': '♜', 'n': '♞', 'b': '♝', 'q': '♛', 'k': '♚',
    'P': '♙', 'R': '♖', 'N': '♘', 'B': '♗', 'Q': '♕', 'K': '♔'
};

// Initialize
// Set initial color values from input (or default)
if (whiteColorInput) document.documentElement.style.setProperty('--white-piece-color', whiteColorInput.value);
if (blackColorInput) document.documentElement.style.setProperty('--black-piece-color', blackColorInput.value);
if (volumeSlider) masterVolume = parseFloat(volumeSlider.value);

let lastMove = null;
const showLastMoveCheckbox = document.getElementById('show-last-move'); // might be null

renderBoard();

// Controls
resetBtn.addEventListener('click', () => {
    game.reset();
    selectedSquare = null;
    updateStatus();
    renderBoard();
    playSound('move');
});

undoBtn.addEventListener('click', () => {
    game.undo();
    selectedSquare = null;
    updateStatus();
    renderBoard();
    playSound('move');
});

flipBtn.addEventListener('click', () => {
    boardElement.classList.toggle('flipped');
    // Also flip pieces so they look upright? 
    // Usually pieces also rotate in CSS 'flipped .square', so we need to counter-rotate pieces
    // Let's handle via CSS
});

fullscreenBtn.addEventListener('click', () => {
    if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen();
        fullscreenBtn.innerText = "Exit Fullscreen";
    } else {
        if (document.exitFullscreen) {
            document.exitFullscreen();
            fullscreenBtn.innerText = "Fullscreen";
        }
    }
});

volumeSlider.addEventListener('input', (e) => {
    masterVolume = parseFloat(e.target.value);
});

if (showLastMoveCheckbox) {
    showLastMoveCheckbox.addEventListener('change', () => {
        renderBoard();
    });
}

const bgSelect = document.getElementById('bg-select');
if (bgSelect) {
    bgSelect.addEventListener('change', (e) => {
        const bg = e.target.value;
        document.body.className = `bg-${bg}`;
    });
}


themeSelect.addEventListener('change', (e) => {
    const theme = e.target.value;
    const root = document.documentElement;

    // Reset valid move color by default or specific per theme if needed

    if (theme === 'classic') {
        root.style.setProperty('--board-light', 'var(--classic-light)');
        root.style.setProperty('--board-dark', 'var(--classic-dark)');
    } else if (theme === 'green') {
        root.style.setProperty('--board-light', 'var(--green-light)');
        root.style.setProperty('--board-dark', 'var(--green-dark)');
    } else if (theme === 'blue') {
        root.style.setProperty('--board-light', 'var(--blue-light)');
        root.style.setProperty('--board-dark', 'var(--blue-dark)');
    } else if (theme === 'neon') {
        root.style.setProperty('--board-light', 'var(--neon-light)');
        root.style.setProperty('--board-dark', 'var(--neon-dark)');
    } else if (theme === 'red') {
        root.style.setProperty('--board-light', 'var(--red-light)');
        root.style.setProperty('--board-dark', 'var(--red-dark)');
    } else if (theme === 'wood') {
        root.style.setProperty('--board-light', 'var(--wood-light)');
        root.style.setProperty('--board-dark', 'var(--wood-dark)');
    } else if (theme === 'ocean') {
        root.style.setProperty('--board-light', 'var(--ocean-light)');
        root.style.setProperty('--board-dark', 'var(--ocean-dark)');
    } else if (theme === 'purple') {
        root.style.setProperty('--board-light', 'var(--purple-light)');
        root.style.setProperty('--board-dark', 'var(--purple-dark)');
    } else if (theme === 'grayscale') {
        root.style.setProperty('--board-light', 'var(--grayscale-light)');
        root.style.setProperty('--board-dark', 'var(--grayscale-dark)');
    } else if (theme === 'mint') {
        root.style.setProperty('--board-light', 'var(--mint-light)');
        root.style.setProperty('--board-dark', 'var(--mint-dark)');
    }
});

pieceSetSelect.addEventListener('change', () => {
    renderBoard();
});

whiteColorInput.addEventListener('input', (e) => {
    document.documentElement.style.setProperty('--white-piece-color', e.target.value);
});

blackColorInput.addEventListener('input', (e) => {
    document.documentElement.style.setProperty('--black-piece-color', e.target.value);
});


function renderBoard() {
    boardElement.innerHTML = '';
    const board = game.board(); // 8x8 array
    const isCheck = game.in_check();
    const turn = game.turn(); // 'w' or 'b'
    const pieceSet = pieceSetSelect.value; // 'unicode' or 'alpha'

    // SAFE CHECK: If checkbox doesn't exist, default to false (or true if you prefer default on)
    const showLastMove = showLastMoveCheckbox ? showLastMoveCheckbox.checked : false;

    for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
            const squareIndex = r * 8 + c;
            const squareEl = document.createElement('div');

            // Determine color
            const isLight = (r + c) % 2 === 0;
            squareEl.className = `square ${isLight ? 'light' : 'dark'}`;

            // Coordinate (e.g. 'a8')
            const file = 'abcdefgh'[c];
            const rank = 8 - r;
            const squareId = `${file}${rank}`;
            squareEl.dataset.square = squareId;

            // Last Move Highlight
            if (showLastMove && lastMove) {
                if (lastMove.from === squareId || lastMove.to === squareId) {
                    squareEl.classList.add('latest-move');
                }
            }

            // Piece
            const piece = board[r][c];

            // Check Highlighting
            // If in check, and this piece is the King of existing turn color
            if (isCheck && piece && piece.type === 'k' && piece.color === turn) {
                squareEl.classList.add('check');
            }

            if (piece) {
                if (pieceSet === 'unicode') {
                    const pieceChar = piece.color === 'w' ? piece.type.toUpperCase() : piece.type;
                    const span = document.createElement('span');
                    span.className = `piece unicode ${piece.color === 'w' ? 'white' : 'black'}`;
                    span.innerText = PIECES_UNICODE[pieceChar];
                    squareEl.appendChild(span);
                } else {
                    // Load images from Chess.com CDN
                    // Pattern: https://images.chesscomfiles.com/chess-themes/pieces/{style}/150/{color}{piece}.png
                    const style = pieceSet;
                    const img = document.createElement('div');
                    img.className = `piece piece-img ${piece.color === 'w' ? 'white' : 'black'}`;
                    img.style.backgroundImage = `url('https://images.chesscomfiles.com/chess-themes/pieces/${style}/150/${piece.color}${piece.type}.png')`;
                    squareEl.appendChild(img);
                }
            }

            // Highlighting
            if (selectedSquare === squareId) {
                squareEl.classList.add('selected');
            }

            // Possible moves
            if (selectedSquare) {
                const moves = game.moves({ square: selectedSquare, verbose: true });
                if (moves.find(m => m.to === squareId)) {
                    squareEl.classList.add('possible-move');
                }
            }

            // Click handler
            squareEl.addEventListener('click', () => handleSquareClick(squareId));

            boardElement.appendChild(squareEl);
        }
    }
}

function handleSquareClick(squareId) {
    const turn = game.turn(); // 'w' or 'b'

    // Select piece
    const piece = game.get(squareId);

    // If clicking own piece, select it
    if (piece && piece.color === turn) {
        selectedSquare = squareId;
        renderBoard();
        return;
    }

    // Move attempt
    if (selectedSquare) {
        // Try move
        const move = {
            from: selectedSquare,
            to: squareId,
            promotion: 'q' // Simplification
        };

        const result = game.move(move);
        if (result) {
            // Valid move
            selectedSquare = null;
            lastMove = result; // Store last move
            renderBoard();
            updateStatus();


            // Sound
            if (game.in_check()) {
                playSound('check');
            } else if (result.captured) {
                playSound('capture');
            } else {
                playSound('move');
            }
        } else {
            // Invalid move or clicked empty square, just deselect
            // playSound('invalid'); // Optional, maybe too annoying
            selectedSquare = null;
            renderBoard();
        }
    }
}

function updateStatus() {
    let status = '';
    if (game.in_checkmate()) {
        status = 'Game over, ' + (game.turn() === 'w' ? 'Black' : 'White') + ' wins by checkmate.';
    } else if (game.in_draw()) {
        status = 'Game over, drawn position';
    } else {
        status = (game.turn() === 'w' ? 'White' : 'Black') + ' to move';
        if (game.in_check()) {
            status += ' (Check!)';
        }
    }
    statusElement.innerText = status;
}
