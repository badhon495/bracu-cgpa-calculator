// Run with: node test.js
const assert = require('node:assert');
const fs = require('node:fs');
const { GRADES, MAX_COURSES, roundCgpa, threeDecimals, totals, neededGpa, parseNumber } = require('./script.js');

assert.equal(roundCgpa(3.895), '3.90');
assert.equal(roundCgpa(3.894), '3.89');
assert.equal(roundCgpa(3.8946), '3.89'); // was 3.90: rounded twice
assert.equal(roundCgpa(1.005), '1.01');
assert.equal(roundCgpa(4), '4.00');
assert.equal(roundCgpa(0), '0.00');
for (let i = 0; i <= 4000; i++) {
    const want = (Math.floor((i + 5) / 10) / 100).toFixed(2);
    assert.equal(roundCgpa(i / 1000), want);
    assert.equal(threeDecimals(i / 1000), (i / 1000).toFixed(3));
}
assert.equal(threeDecimals(3.8946), '3.894');

// Half-way cases round up
assert.equal(roundCgpa(38.1 / 12), '3.18');
assert.equal(roundCgpa(14.7 / 4), '3.68');

assert.equal(totals([]).gpa, null);
// An F keeps its credits in the divisor, a 0-credit course changes nothing
assert.equal(roundCgpa(totals([{ credits: 7, points: 4 }, { credits: 3, points: 0 }]).gpa), '2.80');
assert.equal(totals([{ credits: 3, points: 4 }, { credits: 0, points: 3.7 }]).gpa, 4);
assert.equal(totals([{ credits: 0, points: 3.7 }]).gpa, null);
assert.equal(totals([{ credits: 3, points: 4 }, { credits: 1, points: 0 }]).gpa, 3);

assert.equal(parseNumber(' 3.25 '), 3.25);
assert.equal(parseNumber('3.'), 3);
assert.equal(parseNumber(''), null);
assert.equal(parseNumber('3,25'), 3.25);
assert.equal(parseNumber('৩.৪২'), 3.42);
for (const bad of ['-1', 'abc', '1e2', '1,000', '3,2,5', ',', '.']) assert.ok(Number.isNaN(parseNumber(bad)), bad);

// The GPA asked for reaches the target as this site rounds it, and 0.01 less does not
for (let i = 0; i < 20000; i++) {
    const [target, cgpa] = [i % 401, (i * 7919) % 401].map((n) => n / 100);
    const [past, now] = [(i * 31) % 160, 1 + (i * 17) % 30];
    const reaches = (gpa) => Number(roundCgpa((cgpa * past + gpa * now) / (past + now))) >= target;
    const needed = neededGpa(target, cgpa, past, now);
    assert.ok(reaches(needed), `${target} ${cgpa} ${past} ${now}`);
    assert.ok(!reaches(needed - 0.01), `${target} ${cgpa} ${past} ${now}`);
}

// The page repeats the grade points and the course limit from script.js
const html = fs.readFileSync(`${__dirname}/index.html`, 'utf8');
const key = html.match(/<div class="bubbles">(.*?)<\/div>/s)[1].match(/\d\.\d/g).map(Number);
assert.deepEqual(key, GRADES.map(([, points]) => points));
const scale = [...html.matchAll(/<li><b>(.+?)<\/b> (\d\.\d)<\/li>/g)].map(([, g, p]) => [g.replace('&minus;', '-'), Number(p)]);
assert.deepEqual(scale, GRADES);
assert.equal(html.match(/<option/g).length, MAX_COURSES);
const llms = fs.readFileSync(`${__dirname}/llms.txt`, 'utf8').match(/Grade points: (.*)/)[1];
assert.equal(llms, GRADES.map(([letter, points]) => `${letter} ${points.toFixed(1)}`).join(', '));
// Search engines and link previews drop broken markup without an error
JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1]);
const description = html.match(/<meta name="description" content="(.*?)"/)[1];
assert.equal(html.split(description).length - 1, 4); // description, Open Graph, Twitter, JSON-LD
assert.equal(roundCgpa(totals([{ credits: 60, points: 3.5 }, { credits: 12, points: 3.7 }]).gpa), '3.53'); // example on the page

// One missing file stops offline support from installing, without any error on the page
const files = fs.readFileSync(`${__dirname}/sw.js`, 'utf8').match(/ASSETS = \[(.*?)\]/s)[1].match(/[^' ,]+\.\w+/g);
const icons = JSON.parse(fs.readFileSync(`${__dirname}/manifest.json`)).icons.map((icon) => icon.src);
for (const file of [...files, ...icons]) assert.ok(fs.existsSync(`${__dirname}/${file}`), file);
console.log('ok');
