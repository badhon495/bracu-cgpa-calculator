const GRADES = [
    ['A+', 4.0], ['A', 4.0], ['A-', 3.7], ['B+', 3.3], ['B', 3.0], ['B-', 2.7], ['C+', 2.3],
    ['C', 2.0], ['C-', 1.7], ['D+', 1.3], ['D', 1.0], ['D-', 0.7], ['F', 0.0],
];
const MAX_COURSES = 10;
const MAX_COURSE_CREDITS = 10;
// Well above any degree, low enough to catch a typing slip.
const MAX_PAST_CREDITS = 999;
const STORAGE_KEY = 'bracu-cgpa-sheet';

// The epsilon absorbs float error: 3.895 is stored as 3.89499999...
function roundCgpa(value) {
    return (Math.floor(value * 100 + 0.5 + 1e-9) / 100).toFixed(2);
}

// Cut, not rounded, so the third digit shown is the one the rounding rule looks at.
function threeDecimals(value) {
    return (Math.floor(value * 1000 + 1e-6) / 1000).toFixed(3);
}

function totals(courses) {
    const credits = courses.reduce((sum, c) => sum + c.credits, 0);
    const points = courses.reduce((sum, c) => sum + c.credits * c.points, 0);
    return { credits, gpa: credits ? points / credits : null };
}

function creditCount(credits) {
    return `${Number(credits.toFixed(2))} ${credits === 1 ? 'credit' : 'credits'}`;
}

// The lowest semester GPA that brings the rounded CGPA up to the target. Above 4 is out of reach, 0 or less is certain.
function neededGpa(target, cgpa, pastCredits, credits) {
    const lowest = Math.ceil(target * 100 - 1e-9) / 100 - 0.005;
    const needed = (lowest * (pastCredits + credits) - cgpa * pastCredits) / credits;
    return Math.ceil(needed * 100 - 1e-6) / 100;
}

// Blank is null, anything that is not a plain number is NaN.
function parseNumber(text) {
    const trimmed = text.trim()
        // Some phone keypads type Bangla digits, or offer only a comma for the decimal point.
        .replace(/[\u09E6-\u09EF]/g, (digit) => digit.charCodeAt(0) - 0x09E6)
        // At most two digits after it: 1,000 is a thousand, not 1.
        .replace(/^(\d*),(\d{0,2})$/, '$1.$2');
    if (trimmed === '') return null;
    return /^(\d+\.?\d*|\.\d+)$/.test(trimmed) ? Number(trimmed) : NaN;
}

function init() {
    const $ = (id) => document.getElementById(id);
    const form = $('calculator');
    const cgpaInput = $('currentCgpa');
    const creditsInput = $('previousCredits');
    const countSelect = $('numCourses');
    const targetInput = $('targetCgpa');
    const undoButton = $('undo');

    const rows = Array.from({ length: MAX_COURSES }, (_, i) => {
        const n = i + 1;
        const row = document.createElement('div');
        row.className = 'course';
        row.innerHTML = `
            <span class="course-name">Course ${n}</span>
            <label class="course-credit">
                <span>Credits</span>
                <input type="text" inputmode="decimal" enterkeyhint="done" value="3"
                    aria-label="Course ${n} credits" aria-describedby="credit-error-${n}">
            </label>
            <select class="grade-select" aria-label="Course ${n} grade">
                <option value="">Grade</option>
                ${GRADES.map(([letter, points], g) =>
                    `<option value="${g}">${letter.replace('-', '\u2212')} (${points.toFixed(1)})</option>`).join('')}
            </select>
            <div class="bubbles" role="radiogroup" aria-label="Course ${n} grade">
                ${GRADES.map(([letter, points]) => `
                <label class="bubble">
                    <input type="radio" name="grade-${n}" value="${points}"
                        aria-label="${letter.replace('-', ' minus').replace('+', ' plus')}, ${points.toFixed(1)} points">
                    <span aria-hidden="true">${letter.replace('-', '\u2212')}</span>
                    <small aria-hidden="true">${points.toFixed(1)}</small>
                </label>`).join('')}
            </div>
            <p class="error" id="credit-error-${n}"></p>`;
        return row;
    });
    $('courses').append(...rows);

    // Phones show a dropdown in place of the bubbles. The bubbles hold the grade, and update() copies it back.
    $('courses').addEventListener('input', ({ target }) => {
        if (!target.matches('.grade-select')) return;
        target.closest('.course').querySelectorAll('input[type="radio"]').forEach((radio, g) => {
            radio.checked = target.value === String(g);
        });
    });

    // Radios cannot be unticked, so choosing the filled grade again clears it.
    // update() records each row's grade, and runs after this click handler.
    const filled = new Map();
    $('courses').addEventListener('click', ({ target, detail }) => {
        // detail is 2 on the second half of a double-click, which must not undo the first.
        if (target.type !== 'radio' || detail > 1) return;
        if (filled.get(target.closest('.course')) !== target) return;
        target.checked = false;
        update();
    });
    // Browsers send no click for Space on a radio that is already chosen.
    $('courses').addEventListener('keydown', (e) => {
        if (e.key !== ' ' || e.target.type !== 'radio') return;
        if (!e.target.checked && !e.repeat) return;
        e.preventDefault();
        // A held key repeats, which would fill the grade straight back in.
        if (!e.repeat) e.target.click();
    });

    // Changing 3 credits to 4 takes one key, not a delete first.
    $('courses').addEventListener('focusin', ({ target }) => {
        if (target.type === 'text') target.select();
    });
    // The keyboard's Next and Done keys. The form has no submit button, so Enter does nothing by itself.
    form.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter' || e.target.type !== 'text') return;
        e.preventDefault();
        if (e.target === cgpaInput) creditsInput.focus();
        else e.target.blur();
    });

    // Phones drop background tabs, such as while the student looks at the grade sheet in another app.
    // sessionStorage lasts as long as the tab, so nothing is left behind on a shared device.
    const fields = [...form.querySelectorAll('input, select')];
    const snapshot = () => JSON.stringify(fields.map((f) => (f.type === 'radio' ? f.checked : f.value)));
    const blankSheet = snapshot();
    function fill(json) {
        const values = JSON.parse(json);
        if (values?.length !== fields.length) return;
        fields.forEach((f, i) => { f[f.type === 'radio' ? 'checked' : 'value'] = values[i]; });
    }
    function save() {
        try { sessionStorage.setItem(STORAGE_KEY, snapshot()); } catch { /* storage is off */ }
    }
    function restore() {
        try { fill(sessionStorage.getItem(STORAGE_KEY)); } catch { /* storage is off, or holds something else */ }
    }

    function setError(input, errorElement, message) {
        input.setAttribute('aria-invalid', String(Boolean(message)));
        // Unchanged text is left alone so screen readers do not repeat it.
        if (errorElement.textContent !== message) errorElement.textContent = message;
        return Boolean(message);
    }

    function showResult(value, status) {
        const digits = value === null ? ['', '', ''] : value.replace('.', '').split('');
        $('digits').querySelectorAll('b').forEach((cell, i) => { cell.textContent = digits[i]; });
        const spoken = value === null ? '' : `New CGPA ${value}. `;
        if ($('spoken').textContent !== spoken) $('spoken').textContent = spoken;
        if ($('note').textContent !== status) $('note').textContent = status;
    }

    function showTarget(cgpa, pastCredits, count, invalid) {
        const target = parseNumber(targetInput.value);
        const badTarget = setError(targetInput, $('target-error'),
            target !== null && !(target <= 4) ? 'Enter a CGPA from 0 to 4, such as 3.50.' : '');
        const credits = rows.slice(0, count)
            .reduce((sum, row) => sum + (parseNumber(row.querySelector('.course-credit input').value) ?? 0), 0);

        let message;
        let reach = '';
        if (target === null || badTarget) message = '';
        else if (invalid) message = 'Fix the field marked in the sheet.';
        else if (pastCredits === null || (pastCredits > 0 && cgpa === null)) {
            message = 'Enter your current CGPA and credits earned first.';
        } else if (!credits) message = 'Courses with 0 credits do not change your CGPA.';
        else {
            const needed = neededGpa(target, cgpa ?? 0, pastCredits, credits);
            const best = totals([{ credits: pastCredits, points: cgpa ?? 0 }, { credits, points: 4 }]).gpa;
            reach = needed > 4 ? 'no' : 'yes';
            if (needed > 4) {
                message = `Out of reach this semester. A 4.00 over ${creditCount(credits)} brings you to ${roundCgpa(best)}.`;
            } else if (needed <= 0) message = 'You will have it after this semester, whatever your grades.';
            else message = `You need a semester GPA of at least ${needed.toFixed(2)} over ${creditCount(credits)}.`;
        }
        $('target-result').dataset.reach = reach;
        if ($('target-result').textContent !== message) $('target-result').textContent = message;
    }

    function update() {
        save();
        const count = Number(countSelect.value);
        $('add').hidden = count === MAX_COURSES;
        rows.forEach((row, i) => { row.hidden = i >= count; });

        const cgpa = parseNumber(cgpaInput.value);
        const credits = parseNumber(creditsInput.value);
        let invalid = setError(cgpaInput, $('cgpa-error'),
            cgpa !== null && !(cgpa <= 4) ? 'Enter a CGPA from 0 to 4, such as 3.25.' : '');
        invalid = setError(creditsInput, $('credits-error'),
            credits !== null && !(credits <= MAX_PAST_CREDITS)
                ? `Enter credits from 0 to ${MAX_PAST_CREDITS}, such as 45.` : '') || invalid;

        const graded = [];
        rows.slice(0, count).forEach((row) => {
            const input = row.querySelector('.course-credit input');
            const courseCredits = parseNumber(input.value);
            const radios = [...row.querySelectorAll('input[type="radio"]')];
            const picked = radios.find((radio) => radio.checked);
            row.querySelector('.grade-select').value = picked ? radios.indexOf(picked) : '';
            filled.set(row, picked);
            // Blank credits only matter once the course has a grade.
            // 0 is real: ENG091 is graded but carries no credit.
            const valid = courseCredits === null ? !picked : courseCredits <= MAX_COURSE_CREDITS;
            invalid = setError(input, row.querySelector('.error'),
                valid ? '' : `Enter credits from 0 to ${MAX_COURSE_CREDITS}.`) || invalid;
            if (picked) graded.push({ credits: courseCredits, points: Number(picked.value) });
        });

        showTarget(cgpa, credits, count, invalid);

        if (invalid) return showResult(null, 'Fix the field marked in the sheet.');
        if (!graded.length) return showResult(null, 'Fill in a grade to see your new CGPA.');

        const semester = totals(graded);
        const notes = [semester.credits
            ? `Semester GPA ${roundCgpa(semester.gpa)}.`
            : 'Courses with 0 credits do not change your CGPA.'];
        if (graded.length < count) notes.push(`Counting ${graded.length} of ${count} courses.`);

        if (credits === null || (credits > 0 && cgpa === null)) {
            notes.push(credits === null
                ? 'Enter your credits earned, or 0 in your first semester.'
                : 'Enter your current CGPA.');
            return showResult(null, notes.join(' '));
        }

        const overall = totals([...graded, { credits, points: cgpa ?? 0 }]);
        if (!overall.credits) return showResult(null, notes.join(' '));
        notes.unshift(`${threeDecimals(overall.gpa)} before rounding, over ${creditCount(overall.credits)}.`);
        showResult(roundCgpa(overall.gpa), notes.join(' '));
    }

    form.addEventListener('input', () => {
        undoButton.hidden = true;
        update();
    });
    $('add').addEventListener('click', ({ currentTarget }) => {
        const before = currentTarget.getBoundingClientRect().top;
        countSelect.value = Number(countSelect.value) + 1;
        undoButton.hidden = true;
        update();
        // Keep the button under the finger, or a second quick tap lands on the new course.
        if (!currentTarget.hidden) window.scrollBy(0, currentTarget.getBoundingClientRect().top - before);
    });
    let cleared;
    undoButton.addEventListener('click', () => {
        fill(cleared);
        undoButton.hidden = true;
        update();
        form.querySelector('[type="reset"]').focus();
    });
    // Fields still hold their old values while the reset event runs.
    form.addEventListener('reset', () => {
        // Clearing a blank sheet must not replace what Undo brings back.
        if (snapshot() !== blankSheet) {
            cleared = snapshot();
            undoButton.hidden = false;
        }
        filled.clear();
        setTimeout(update);
    });
    // Browsers can restore typed values when the user comes back to the page.
    window.addEventListener('pageshow', update);
    restore();
    update();
}

if (typeof document === 'undefined') {
    module.exports = { GRADES, MAX_COURSES, roundCgpa, threeDecimals, totals, neededGpa, parseNumber };
} else {
    init();
}
