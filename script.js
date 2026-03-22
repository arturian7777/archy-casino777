document.addEventListener('DOMContentLoaded', () => {
    let balance = 0;
    let selectedChip = null;
    let bets = { 1: 0, 2: 0, 5: 0, 10: 0, 20: 0, 40: 0 };
    let isSpinning = false;
    let currentRotation = 0;

    const wheelNumbers = [
        1, 10, 1, 5, 1, 20, 1, 2, 1, 5, 1, 2, 1, 10, 1, 5, 1, 2, 1, 20, 1, 2, 1, 5, 1, 2,
        40, 1, 2, 1, 5, 1, 2, 1, 10, 1, 5, 1, 2, 1, 20, 1, 2, 1, 5, 1, 2, 1, 10, 1, 5, 1, 2, 1
    ];
    
    const colors = { 1: '#333', 2: '#2563eb', 5: '#16a34a', 10: '#b8860b', 20: '#9333ea', 40: '#dc2626' };

    const svg = document.getElementById('wheel-svg');
    const balanceVal = document.getElementById('val-balance');
    const totalBetVal = document.getElementById('val-total-bet');
    const winVal = document.getElementById('val-win');
    const msg = document.getElementById('msg');
    const winModal = document.getElementById('win-modal');

    // Аудио элементы
    const sWin = document.getElementById('sound-win');
    const sLose = document.getElementById('sound-lose');

    function drawWheel() {
        const total = wheelNumbers.length;
        const step = 360 / total;
        wheelNumbers.forEach((num, i) => {
            const start = i * step;
            const end = (i + 1) * step;
            const x1 = 50 + 50 * Math.cos(Math.PI * (start - 90) / 180);
            const y1 = 50 + 50 * Math.sin(Math.PI * (start - 90) / 180);
            const x2 = 50 + 50 * Math.cos(Math.PI * (end - 90) / 180);
            const y2 = 50 + 50 * Math.sin(Math.PI * (end - 90) / 180);
            const pathData = `M 50 50 L ${x1} ${y1} A 50 50 0 0 1 ${x2} ${y2} Z`;
            const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
            path.setAttribute("d", pathData);
            path.setAttribute("fill", colors[num]);
            svg.appendChild(path);

            const textAngle = start + step / 2;
            const tx = 50 + 40 * Math.cos(Math.PI * (textAngle - 90) / 180);
            const ty = 50 + 40 * Math.sin(Math.PI * (textAngle - 90) / 180);
            const text = document.createElementNS("http://www.w3.org/2000/svg", "text");
            text.setAttribute("x", tx); text.setAttribute("y", ty);
            text.setAttribute("fill", "white"); text.setAttribute("font-size", "4.5");
            text.setAttribute("font-weight", "bold"); text.setAttribute("text-anchor", "middle");
            text.setAttribute("dominant-baseline", "middle");
            text.setAttribute("transform", `rotate(${textAngle}, ${tx}, ${ty})`);
            text.textContent = num;
            svg.appendChild(text);
        });
    }

    document.getElementById('enter-btn').onclick = () => {
        document.getElementById('welcome-screen').style.display = 'none';
        document.getElementById('deposit-screen').style.display = 'flex';
    };

    document.getElementById('confirm-deposit').onclick = () => {
        const input = document.getElementById('deposit-input');
        const amount = parseInt(input.value);
        if (isNaN(amount) || amount < 100 || amount > 10000) {
            document.getElementById('deposit-msg').innerText = "Сума має бути від 100 до 10 000 грн!";
            return;
        }

        // Разблокировка звука
        sWin.play().then(() => { sWin.pause(); sWin.currentTime = 0; }).catch(() => {});
        sLose.play().then(() => { sLose.pause(); sLose.currentTime = 0; }).catch(() => {});

        balance = amount;
        balanceVal.innerText = balance;
        document.getElementById('deposit-screen').style.display = 'none';
        document.getElementById('casino-screen').style.display = 'block';
    };

    document.querySelectorAll('.chip').forEach(chip => {
        chip.onclick = function() {
            if (isSpinning) return;
            document.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
            this.classList.add('active');
            selectedChip = parseInt(this.dataset.val);
        };
    });

    document.querySelectorAll('.bet-box').forEach(box => {
        box.onclick = function() {
            if (isSpinning) return;
            if (!selectedChip) { msg.innerText = "Обери фішку!"; return; }
            if (balance < selectedChip) { msg.innerText = "Гроші закінчилися!"; return; }
            
            const num = this.dataset.num;
            const currentTotal = Object.values(bets).reduce((a, b) => a + b, 0);

            if (bets[num] + selectedChip > 2000) { msg.innerText = "Ліміт 2000 на число!"; return; }
            if (currentTotal + selectedChip > 10000) { msg.innerText = "Ліміт 10 000 всього!"; return; }

            balance -= selectedChip;
            bets[num] += selectedChip;
            
            balanceVal.innerText = balance;
            totalBetVal.innerText = Object.values(bets).reduce((a, b) => a + b, 0);
            document.getElementById(`bet-${num}`).innerText = bets[num];
            this.classList.add('active-bet');
        };
    });

    document.getElementById('spin-btn').onclick = () => {
        const totalBet = Object.values(bets).reduce((a, b) => a + b, 0);
        if (totalBet === 0 || isSpinning) return;

        isSpinning = true;
        document.getElementById('spin-btn').disabled = true;
        winVal.innerText = "0";
        msg.innerText = "Колесо обертається...";

        const segments = wheelNumbers.length;
        const step = 360 / segments;
        const winIdx = Math.floor(Math.random() * segments);
        
        const targetDeg = (winIdx * step) + (step / 2);
        currentRotation += (360 * 8) + (360 - (currentRotation % 360)) - targetDeg;

        svg.style.transform = `rotate(${currentRotation}deg)`;

        setTimeout(() => {
            const winNum = wheelNumbers[winIdx];
            let winAmount = 0;
            if (bets[winNum] > 0) {
                winAmount = (bets[winNum] * winNum) + bets[winNum];
                balance += winAmount;
            }

            // ИГРАЕМ ЗВУК
            if (winAmount > 0) {
                sWin.currentTime = 0;
                sWin.play().catch(e => console.error("Win sound error", e));
            } else {
                sLose.currentTime = 0;
                sLose.play().catch(e => console.error("Lose sound error", e));
            }

            document.getElementById('modal-number').innerText = winNum;
            document.getElementById('modal-number').style.color = colors[winNum];
            document.getElementById('modal-win-text').innerText = winAmount > 0 ? `Ви виграли: ${winAmount} грн` : "Ви програли!";
            document.getElementById('modal-win-text').style.color = winAmount > 0 ? "#4ade80" : "#ff6b6b";
            winModal.style.display = 'flex';

            balanceVal.innerText = balance;
            winVal.innerText = winAmount;
            resetBets();
        }, 4100);
    };

    document.getElementById('close-modal').onclick = () => {
        winModal.style.display = 'none';
        isSpinning = false;
        document.getElementById('spin-btn').disabled = false;
        msg.innerText = "Робіть ваші ставки!";
    };

    function resetBets() {
        bets = { 1: 0, 2: 0, 5: 0, 10: 0, 20: 0, 40: 0 };
        totalBetVal.innerText = "0";
        document.querySelectorAll('.bet-box span').forEach(s => s.innerText = "0");
        document.querySelectorAll('.bet-box').forEach(b => b.classList.remove('active-bet'));
    }

    drawWheel();
});