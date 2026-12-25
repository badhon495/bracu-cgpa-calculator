<div align="center">

<img src="favicon.svg" alt="" width="96" height="96">

# BRACU CGPA Calculator
<h2 style="color: red; font-size: 24px;">
🚨 THIS IS THE DEPLOYED VERSION OF THE bracu-cgpa-calculator WEBSITE 🚨
</h2>
<h3 style="color: red;">
DO NOT COPY IT AS IT CONTAINS GOOGLE ANALYTICS AND OTHER PERSONAL CONFIGURATIONS THAT ARE NOT MEANT TO BE COPIED!
</h3>

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat-square&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat-square&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat-square&logo=javascript&logoColor=black)

This is a modern, responsive CGPA calculator specifically designed for BRAC University students.
</div>

## Features

- The CGPA updates as you fill in grades, with no button to press
- Up to 10 courses, with credits you can change for each one
- Shows the semester GPA and the CGPA before rounding
- Tells you the semester GPA you need for a target CGPA
- Works on phones and computers, in light and dark mode, and offline after the first visit

Retakes and repeats are not supported. Use the [Extended CGPA Calculator](https://badhon495.github.io/should-i-retake/) for those.

## Project Structure

```
bracu-cgpa-calculator/
├── index.html     # The page
├── style.css      # Styles
├── script.js      # Calculator
├── sw.js          # Offline support
├── test.js        # Tests for the maths
├── sitemap.xml    # For search engines
├── llms.txt       # Summary for AI assistants
├── fonts/         # Anek Latin (SIL Open Font License)
└── plan.md        # Audit and open items
```

## Getting Started

```bash
git clone https://github.com/badhon495/bracu-cgpa-calculator.git
cd bracu-cgpa-calculator
```

Open `index.html` in a browser. There is nothing to build or install.

Run the tests with `node test.js`.

## How to Use

1. Enter your current CGPA and credits earned, both beside "Cumulative" on your grade sheet. If you have an F you have not retaken, add the credits of that course. In your first semester, enter 0 credits.
2. Choose how many courses you are taking.
3. Change the credits of any course that is not 3.
4. Fill in a grade for each course and read your new CGPA.
5. To aim for a CGPA, enter it under "Reach a target". It shows the semester GPA you need.

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request. For major changes, please open an issue first to discuss what you would like to change.

## License

This project is open source and available under the [MIT License](LICENSE).

---

<div align="center">
  <p>⭐ Star this repo if you found it helpful!</p>
</div>
