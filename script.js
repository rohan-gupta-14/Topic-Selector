/**
 * ================================================================
 *  Topic Selector — Vanilla JS Application
 * ================================================================
 *
 *  Workflow:
 *    1. User uploads a .txt file.
 *    2. Each non-empty line is treated as one topic.
 *    3. User enters a number → that index (1-based) is selected.
 *    4. Selected topics are removed so they cannot repeat.
 *    5. When no topics remain, a message is shown.
 *
 *  No external libraries. Uses FileReader API.
 * ================================================================
 */

// ── DOM references ──────────────────────────────────────────────
const fileInput    = document.getElementById('file-input');
const uploadZone   = document.getElementById('upload-zone');
const fileStatus   = document.getElementById('file-status');
const fileName     = document.getElementById('file-name');
const fileCount    = document.getElementById('file-count');
const numberInput  = document.getElementById('number-input');
const selectBtn    = document.getElementById('select-btn');
const message      = document.getElementById('message');
const result       = document.getElementById('result');
const resultTopic  = document.getElementById('result-topic');
const resultMeta   = document.getElementById('result-meta');
const history      = document.getElementById('history');

// ── State ───────────────────────────────────────────────────────
let topics       = [];        // mutable list of remaining topics
let totalLoaded  = 0;         // original count (for display purposes)
let selectionLog = [];        // track picks in order
let usedNumbers  = new Set(); // track numbers already used

// ── Helpers ─────────────────────────────────────────────────────

/**
 * Show or hide an element via its .is-visible class.
 * @param {HTMLElement} el
 * @param {boolean}     show
 */
function toggleVisible(el, show) {
  el.classList.toggle('is-visible', show);
}

/**
 * Display a temporary message inside the message box.
 * Auto-hides after `duration` ms (0 = stays visible).
 * @param {string} text
 * @param {number} duration
 */
function showMessage(text, duration = 0) {
  message.textContent = text;
  toggleVisible(message, true);
  if (duration > 0) {
    setTimeout(() => toggleVisible(message, false), duration);
  }
}

/**
 * Update the remaining-topics counter in the file status bar.
 */
function refreshCount() {
  fileCount.textContent = `${topics.length} remaining`;
  // Update the placeholder to hint at the valid range
  if (topics.length > 0) {
    numberInput.placeholder = `1 – ${topics.length}`;
    numberInput.max = topics.length;
  }
}

// ── File Upload Handler ─────────────────────────────────────────

fileInput.addEventListener('change', function () {
  const file = this.files[0];
  if (!file) return;

  const reader = new FileReader();

  reader.onload = function (e) {
    const raw = e.target.result;

    // Parse: split by newline, trim whitespace, discard blanks
    topics = raw
      .split(/\r?\n/)
      .map(line => line.trim())
      .filter(line => line.length > 0);

    totalLoaded  = topics.length;
    selectionLog = [];
    usedNumbers  = new Set();

    // Update UI with file info
    fileName.textContent = file.name;
    refreshCount();
    toggleVisible(fileStatus, true);

    // Enable the selector controls
    numberInput.disabled = false;
    selectBtn.disabled   = false;
    numberInput.value    = '';
    numberInput.focus();

    // Clear previous result & history
    toggleVisible(result, false);
    toggleVisible(message, false);
    toggleVisible(history, false);
    history.innerHTML = '';

    // Edge case: file had no valid lines
    if (topics.length === 0) {
      showMessage('The uploaded file contains no topics.');
      numberInput.disabled = true;
      selectBtn.disabled   = true;
    }
  };

  reader.onerror = function () {
    showMessage('Failed to read the file. Please try again.', 4000);
  };

  // Read as plain text
  reader.readAsText(file);
});

// ── Drag-and-Drop Visual Feedback ───────────────────────────────

uploadZone.addEventListener('dragover', function (e) {
  e.preventDefault();
  this.classList.add('is-dragover');
});

uploadZone.addEventListener('dragleave', function () {
  this.classList.remove('is-dragover');
});

uploadZone.addEventListener('drop', function (e) {
  e.preventDefault();
  this.classList.remove('is-dragover');

  // Forward the dropped file to the hidden input
  if (e.dataTransfer.files.length > 0) {
    fileInput.files = e.dataTransfer.files;
    fileInput.dispatchEvent(new Event('change'));
  }
});

// ── Topic Selection Handler ─────────────────────────────────────

function selectTopic() {
  // Hide any prior message
  toggleVisible(message, false);

  // Guard: no topics left
  if (topics.length === 0) {
    showMessage('No more topics available.');
    numberInput.disabled = true;
    selectBtn.disabled   = true;
    toggleVisible(result, false);
    return;
  }

  const raw = numberInput.value.trim();

  // Validate: non-empty, numeric
  if (raw === '') {
    showMessage('Please enter a number.', 3000);
    return;
  }

  const num = parseInt(raw, 10);

  if (isNaN(num) || num < 1) {
    showMessage('Enter a positive whole number.', 3000);
    return;
  }

  // If the number exceeds the remaining count, show message
  if (num > topics.length) {
    showMessage(
      `Only ${topics.length} topic${topics.length !== 1 ? 's' : ''} remaining. Enter a number between 1 and ${topics.length}.`,
      4000
    );
    return;
  }

  // Check if this number was already used in a previous selection
  if (usedNumbers.has(num)) {
    showMessage(
      `Number ${num} is already selected. Choose a different number.`,
      3000
    );
    return;
  }

  // ── Select topic at (num - 1) index ──
  const index = num - 1;
  const chosen = topics[index];

  // Remove from the list so it cannot be selected again
  topics.splice(index, 1);

  // Track selection
  selectionLog.push({ topic: chosen, number: num });
  usedNumbers.add(num);

  // Display the result
  resultTopic.textContent = chosen;
  resultMeta.textContent  = `Selected #${selectionLog.length} of ${totalLoaded} — ${topics.length} remaining`;
  toggleVisible(result, true);

  // Prepend to history list
  const item = document.createElement('div');
  item.className = 'history__item';
  item.innerHTML = `
    <span class="history__topic" title="${chosen.replace(/"/g, '&quot;')}">${chosen}</span>
    <span class="history__index">#${selectionLog.length}</span>
  `;
  history.prepend(item);
  toggleVisible(history, true);

  // Refresh counter and clear input for next pick
  refreshCount();
  numberInput.value = '';
  numberInput.focus();

  // If that was the last one, disable inputs
  if (topics.length === 0) {
    showMessage('No more topics available.');
    numberInput.disabled = true;
    selectBtn.disabled   = true;
  }
}

// Button click
selectBtn.addEventListener('click', selectTopic);

// Enter key in the number input
numberInput.addEventListener('keydown', function (e) {
  if (e.key === 'Enter') {
    e.preventDefault();
    selectTopic();
  }
});
