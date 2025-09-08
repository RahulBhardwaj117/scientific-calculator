document.addEventListener('DOMContentLoaded', function () {
    const display = document.getElementById('display');
    const buttons = document.querySelectorAll('button');
    const calculator = document.querySelector('.calculator');
    const secondButton = document.getElementById('btn-second');
    const degRadButton = document.getElementById('btn-deg-rad');
    const degRadIndicator = document.getElementById('deg-rad-indicator');

    let isShiftActive = false;
    let isRadianMode = true;
    let memory = 0;

    const displayMap = {
        'PI': 'π', 'E': 'e', 'SQRT': '√(', 'CBRT': '∛(', 'POWER': '^',
        'SIN': 'sin(', 'COS': 'cos(', 'TAN': 'tan(',
        'ASIN': 'asin(', 'ACOS': 'acos(', 'ATAN': 'atan(',
        'LOG10': 'log(', 'LN': 'ln(',
        '10^': '10^(', 'EXP': 'e^(',
        '^2': '^2', '^3': '^3',
        'RECIPROCAL': '1/',
        'FACTORIAL': '!',
    };

    const evalMap = {
        'π': 'Math.PI', 'e': 'Math.E', '√(': 'Math.sqrt(', '∛(': 'cbrt(',
        'sin(': 'sin(', 'cos(': 'cos(', 'tan(': 'tan(',
        'asin(': 'asin(', 'acos(': 'acos(', 'atan(': 'atan(',
        'log(': 'Math.log10(', 'ln(': 'Math.log(',
        '10^(': '10**(', 'e^(': 'Math.exp(',
    };

    const functionPatterns = [
        'sin(', 'cos(', 'tan(', 'asin(', 'acos(', 'atan(',
        'log(', 'ln(', '10^(' , 'e^(', '√(', '∛(',
    ];

    const factorial = n => (n < 0) ? NaN : (n === 0) ? 1 : n * factorial(n - 1);
    const cbrt = x => Math.cbrt(x);
    const sin = x => isRadianMode ? Math.sin(x) : Math.sin(x * Math.PI / 180);
    const cos = x => isRadianMode ? Math.cos(x) : Math.cos(x * Math.PI / 180);
    const tan = x => isRadianMode ? Math.tan(x) : Math.tan(x * Math.PI / 180);
    const asin = x => isRadianMode ? Math.asin(x) : Math.asin(x) * 180 / Math.PI;
    const acos = x => isRadianMode ? Math.acos(x) : Math.acos(x) * 180 / Math.PI;
    const atan = x => isRadianMode ? Math.atan(x) : Math.atan(x) * 180 / Math.PI;

    buttons.forEach(button => {
        button.addEventListener('click', () => handleButtonClick(button));
    });

    function handleButtonClick(button) {
        const value = button.getAttribute('data-value');
        const shiftValue = button.getAttribute('data-shift-value');
        
        if (button.id === 'btn-second') {
            toggleShift();
            return;
        }
        if (button.id === 'btn-deg-rad') {
            toggleDegRad();
            return;
        }

        const activeValue = isShiftActive && shiftValue ? shiftValue : value;

        switch (activeValue) {
            case 'C': clearDisplay(); break;
            case 'DEL': deleteLastChar(); break;
            case '=': calculateResult(); break;
            default: appendToDisplay(activeValue); break;
        }

        if (isShiftActive && button.id !== 'btn-second') {
            toggleShift();
        }
    }

    function appendToDisplay(inputVal) {
        let displayVal = displayMap[inputVal] || inputVal;

        if (inputVal === 'POWER' || inputVal === '^2' || inputVal === '^3') {
            if (display.value.length > 0 && !isNaN(display.value[display.value.length - 1])) {
                display.value += displayVal;
            } else if (display.value.endsWith(')')) {
                display.value += displayVal;
            } else {
                display.value += displayVal;
            }
        } else if (inputVal === 'FACTORIAL') {
             if (display.value.length > 0 && (!isNaN(display.value[display.value.length - 1]) || display.value.endsWith(')'))) {
                display.value += displayVal;
             } else {
                 display.value += displayVal;
             }
        }
        else if (inputVal === 'RECIPROCAL') {
            const lastNumMatch = display.value.match(/(\d+\.?\d*|\))\s*$/);
            if (lastNumMatch) {
                const lastNum = lastNumMatch[0];
                const startIndex = display.value.lastIndexOf(lastNum);
                display.value = display.value.substring(0, startIndex) + '1/' + lastNum + display.value.substring(startIndex + lastNum.length);
            } else {
                display.value += '1/';
            }
        }
        else {
            display.value += displayVal;
        }
    }

    const clearDisplay = () => { display.value = ''; };

    function deleteLastChar() {
        if (display.value.length === 0) return;

        let deleted = false;
        for (const pattern of functionPatterns) {
            if (display.value.endsWith(pattern)) {
                display.value = display.value.slice(0, -pattern.length);
                deleted = true;
                break;
            }
        }
        if (!deleted && display.value.endsWith('!')) {
            display.value = display.value.slice(0, -1);
            deleted = true;
        }
        if (!deleted && (display.value.endsWith('^2') || display.value.endsWith('^3'))) {
            display.value = display.value.slice(0, -2);
            deleted = true;
        }
        if (!deleted) {
            display.value = display.value.slice(0, -1);
        }
    }

    function calculateResult() {
        let expression = display.value;

        for (const [displaySym, evalCode] of Object.entries(evalMap)) {
            expression = expression.replace(new RegExp(escapeRegExp(displaySym), 'g'), evalCode);
        }

        expression = expression.replace(/\^(\d+)/g, '**$1');
        expression = expression.replace(/\^/g, '**');

        expression = expression.replace(/(\d+\.?\d*|e|π|ans|\))\!/g, 'factorial($1)');

        try {
            const f = new Function('factorial', 'cbrt', 'sin', 'cos', 'tan', 'asin', 'acos', 'atan', 'Math', 'return ' + expression);
            const result = f(factorial, cbrt, sin, cos, tan, asin, acos, atan, Math);

            if (isNaN(result) || !isFinite(result)) {
                display.value = 'Error';
            } else {
                display.value = parseFloat(result.toFixed(10));
            }
        } catch (error) {
            display.value = 'Error';
            console.error("Calculation Error:", error);
        }
    }

    function escapeRegExp(string) {
        return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }
    
    function toggleShift() {
        isShiftActive = !isShiftActive;
        calculator.classList.toggle('shift-active');
        secondButton.classList.toggle('active', isShiftActive);
    }
    
    function toggleDegRad() {
        isRadianMode = !isRadianMode;
        degRadButton.textContent = isRadianMode ? 'RAD' : 'DEG';
        degRadIndicator.textContent = isRadianMode ? 'RAD' : 'DEG';
    }
});