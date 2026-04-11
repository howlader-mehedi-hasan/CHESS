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
let masterVolume = 0.5;
if (volumeSlider) masterVolume = parseFloat(volumeSlider.value);

const soundMove = document.getElementById('sound-move');
const soundCapture = document.getElementById('sound-capture');
const soundCheck = document.getElementById('sound-check');
const soundGameOver = document.getElementById('sound-game-over');

function playSound(type) {
    if (masterVolume <= 0) return;
    
    let audioEl = null;
    if (type === 'move') audioEl = soundMove;
    else if (type === 'capture') audioEl = soundCapture;
    else if (type === 'check') audioEl = soundCheck;
    else if (type === 'gameover') audioEl = soundGameOver;
    
    if (audioEl) {
        audioEl.currentTime = 0;
        audioEl.volume = masterVolume;
        audioEl.play().catch(e => console.log('Audio play error:', e));
    }
}

// Game Mode & Timer Logic
let currentGameMode = 'normal';
let timerInterval = null;
let whiteTime = 0;
let blackTime = 0;

let currentPuzzleIdx = 0;
let puzzleStep = 0;
// Sample Puzzles
const PUZZLES = [
    { title: "Scholar's Mate", fen: "r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4", expectedMoves: ['Qxf7#'] },
    { title: "Back Rank Mate", fen: "6k1/5ppp/8/8/8/8/5PPP/4R1K1 w - - 0 1", expectedMoves: ['Re8#'] },
    { title: "Fool's Mate", fen: "rnbqkbnr/pppp1ppp/8/4p3/5P2/8/PPPPP1PP/RNBQKBNR b KQkq f3 0 2", expectedMoves: ['Qh4#'] }
];

const startModal = document.getElementById('start-modal');
const gameOverModal = document.getElementById('game-over-modal');
const gameModeSelect = document.getElementById('game-mode');
const timerOptionsEl = document.getElementById('timer-options');
const puzzleOptionsEl = document.getElementById('puzzle-options');
const timeControlSelect = document.getElementById('time-control');
const puzzleSelect = document.getElementById('puzzle-select');
const startGameBtn = document.getElementById('start-game-btn');
const gameOverTitle = document.getElementById('game-over-title');
const gameOverMessage = document.getElementById('game-over-message');
const playAgainBtn = document.getElementById('play-again-btn');

gameModeSelect.addEventListener('change', (e) => {
    timerOptionsEl.classList.add('hidden');
    puzzleOptionsEl.classList.add('hidden');
    if (e.target.value === 'timer') {
        timerOptionsEl.classList.remove('hidden');
    } else if (e.target.value === 'puzzle') {
        puzzleOptionsEl.classList.remove('hidden');
    }
});

startGameBtn.addEventListener('click', () => {
    currentGameMode = gameModeSelect.value;
    startModal.classList.remove('active');
    
    // Setup
    clearInterval(timerInterval);
    document.getElementById('timer-white').classList.add('hidden');
    document.getElementById('timer-black').classList.add('hidden');
    
    if (currentGameMode === 'timer') {
        const mins = parseInt(timeControlSelect.value);
        whiteTime = mins * 60;
        blackTime = mins * 60;
        document.getElementById('timer-white').classList.remove('hidden');
        document.getElementById('timer-black').classList.remove('hidden');
        updateTimersDisplay();
        startTimer();
        game.reset();
    } else if (currentGameMode === 'puzzle') {
        currentPuzzleIdx = parseInt(puzzleSelect.value);
        puzzleStep = 0;
        game.load(PUZZLES[currentPuzzleIdx].fen);
    } else {
        game.reset();
    }
    
    selectedSquare = null;
    lastMove = null;
    boardFlipped = false;
    boardElement.classList.remove('flipped');
    boardElement.classList.remove('face-to-face');
    updateStatus();
    renderBoard();
});

function updateTimersDisplay() {
    const formatTime = (timeInSeconds) => {
        const m = Math.floor(timeInSeconds / 60).toString().padStart(2, '0');
        const s = (timeInSeconds % 60).toString().padStart(2, '0');
        return `${m}:${s}`;
    };
    
    const wEl = document.getElementById('timer-white');
    const bEl = document.getElementById('timer-black');
    
    wEl.innerText = formatTime(whiteTime);
    bEl.innerText = formatTime(blackTime);
    
    wEl.classList.remove('active', 'low');
    bEl.classList.remove('active', 'low');
    
    if (game.turn() === 'w') {
        wEl.classList.add('active');
        if (whiteTime <= 10) wEl.classList.add('low');
    } else {
        bEl.classList.add('active');
        if (blackTime <= 10) bEl.classList.add('low');
    }
}

function startTimer() {
    timerInterval = setInterval(() => {
        if (game.in_checkmate() || game.in_draw()) {
            clearInterval(timerInterval);
            return;
        }
        
        if (game.turn() === 'w') {
            whiteTime--;
            if (whiteTime <= 0) { whiteTime = 0; handleTimeout('White'); }
        } else {
            blackTime--;
            if (blackTime <= 0) { blackTime = 0; handleTimeout('Black'); }
        }
        updateTimersDisplay();
    }, 1000);
}

function handleTimeout(playerOutOfTime) {
    clearInterval(timerInterval);
    playSound('gameover');
    gameOverTitle.innerText = "Timeout!";
    gameOverMessage.innerText = playerOutOfTime + " ran out of time. " + (playerOutOfTime === 'White' ? 'Black' : 'White') + " wins!";
    gameOverModal.classList.add('active');
}

playAgainBtn.addEventListener('click', () => {
    gameOverModal.classList.remove('active');
    startModal.classList.add('active');
});

// Unicode pieces
const PIECES_UNICODE = {
    'p': '♟', 'r': '♜', 'n': '♞', 'b': '♝', 'q': '♛', 'k': '♚',
    'P': '♙', 'R': '♖', 'N': '♘', 'B': '♗', 'Q': '♕', 'K': '♔'
};

// Initialize
if (whiteColorInput) document.documentElement.style.setProperty('--white-piece-color', whiteColorInput.value);
if (blackColorInput) document.documentElement.style.setProperty('--black-piece-color', blackColorInput.value);

const showLastMoveCheckbox = document.getElementById('show-last-move');
const autoFlipCheckbox = document.getElementById('auto-flip');

// Don't render board immediately, Start Modal is active
// renderBoard();

// Controls
resetBtn.addEventListener('click', () => {
    startModal.classList.add('active'); // Let user choose mode again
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
                    // Load SVGs from Lichess open assets (or fallback patterns)
                    let pColor = piece.color === 'w' ? 'w' : 'b';
                    let pType = piece.type.toUpperCase();
                    // Some sets might use different casing. Lichess uses wP, bK etc.
                    const img = document.createElement('div');
                    img.className = `piece piece-img ${piece.color === 'w' ? 'white' : 'black'}`;
                    
                    // Fallback to chess.com standard images if a specific style doesn't match, 
                    // but we will assume Lichess assets for our new options:
                    if (['cburnett', 'kosal', 'merida', 'alpha', 'california', 'companion', 'reillycraig', 'fantasy', 'pixel'].includes(pieceSet)) {
                        img.style.backgroundImage = `url('https://lichess1.org/assets/piece/${pieceSet}/${pColor}${pType}.svg')`;
                    } else {
                        // Fallback logic
                        img.style.backgroundImage = `url('https://images.chesscomfiles.com/chess-themes/pieces/${pieceSet}/150/${piece.color}${piece.type}.png')`;
                    }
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
            lastMove = result; 
            renderBoard();
            
            // Puzzle logic check
            if (currentGameMode === 'puzzle') {
                const puz = PUZZLES[currentPuzzleIdx];
                if (result.san === puz.expectedMoves[puzzleStep]) {
                    puzzleStep++;
                    if (puzzleStep >= puz.expectedMoves.length) {
                        playSound('gameover');
                        gameOverTitle.innerText = "Puzzle Solved!";
                        gameOverMessage.innerText = "Excellent move!";
                        gameOverModal.classList.add('active');
                        return;
                    }
                } else {
                    // Wrong move
                    game.undo();
                    lastMove = null;
                    renderBoard();
                    return; // Don't proceed
                }
            }

            updateStatus();
            
            // Auto flip
            if (autoFlipCheckbox && autoFlipCheckbox.checked) {
                setTimeout(() => {
                    boardElement.classList.toggle('flipped');
                }, 300);
            }

            // Sound
            if (game.in_checkmate()) {
                playSound('gameover');
            } else if (game.in_check()) {
                playSound('check');
            } else if (result.captured) {
                playSound('capture');
            } else {
                playSound('move');
            }
        } else {
            selectedSquare = null;
            renderBoard();
        }
    }
}

function updateStatus() {
    let status = '';
    
    if (currentGameMode === 'timer') updateTimersDisplay();
    
    if (game.in_checkmate()) {
        status = 'Game over, ' + (game.turn() === 'w' ? 'Black' : 'White') + ' wins by checkmate.';
        clearInterval(timerInterval);
        gameOverTitle.innerText = "Checkmate!";
        gameOverMessage.innerText = (game.turn() === 'w' ? 'Black' : 'White') + ' wins!';
        setTimeout(() => gameOverModal.classList.add('active'), 1000);
    } else if (game.in_draw()) {
        status = 'Game over, drawn position';
        clearInterval(timerInterval);
        gameOverTitle.innerText = "Draw!";
        gameOverMessage.innerText = "The game ended in a draw.";
        setTimeout(() => gameOverModal.classList.add('active'), 1000);
    } else {
        status = (game.turn() === 'w' ? 'White' : 'Black') + ' to move';
        if (game.in_check()) {
            status += ' (Check!)';
        }
    }
    statusElement.innerText = status;
}
