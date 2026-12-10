import './playtestFeedback.css';

const FORM_URL = 'https://docs.google.com/forms/d/e/1FAIpQLSeiUA8dWFiNBpxf7U-G1hXAgESrm42X-nrL5Ek73BS9Lq5tNg/viewform';

// Mount once beside the application. Reset and Generate only replace map
// sessions, leaving the browsing context that holds testers' notes in place.
export function mountPlaytestFeedback(doc) {
  const panel = doc.createElement('aside');
  panel.id = 'playtest-feedback';
  panel.setAttribute('aria-labelledby', 'feedback-title');
  panel.innerHTML = `
    <div class="feedback-heading">
      <h2 id="feedback-title">Playtest feedback</h2>
      <a href="${FORM_URL}" target="_blank" rel="noopener noreferrer">Open feedback form</a>
    </div>
    <iframe title="Assignment 6 playtest feedback form" src="${FORM_URL}?embedded=true"></iframe>
  `;
  const jump = doc.createElement('a');
  jump.href = '#playtest-feedback';
  jump.className = 'feedback-jump';
  jump.textContent = 'Feedback';
  doc.querySelector('.workspace-tools').append(jump);
  doc.body.classList.add('assignment-playtest');
  doc.querySelector('#app').after(panel);
}
