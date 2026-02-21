// ==============================================
//  NRL FAN HUB — JAVASCRIPT
//  Three responsibilities:
//    1. Fetch & display all 17 NRL team cards
//    2. Fetch & display match scores by round
//       (with refresh button + round selector)
//    3. Run the Player Guessing Game
// ==============================================


// -----------------------------------------------
//  PART 1: NRL TEAMS
//
//  We hard-code the 17 teams here with their
//  confirmed Wikimedia Commons logo URLs.
//  This is more reliable than an API for logos
//  since the NRL website blocks external fetches.
// -----------------------------------------------

const NRL_TEAMS = [
  { name: 'Brisbane Broncos',         logo: 'https://upload.wikimedia.org/wikipedia/en/a/ad/Brisbane_Broncos_logo.svg' },
  { name: 'Canberra Raiders',         logo: 'https://upload.wikimedia.org/wikipedia/en/4/44/Canberra_Raiders_Logo.svg' },
  { name: 'Canterbury Bulldogs',      logo: 'https://upload.wikimedia.org/wikipedia/en/c/c6/Canterbury-Bankstown_Bulldogs_logo_2026.svg' },
  { name: 'Cronulla Sharks',          logo: 'https://upload.wikimedia.org/wikipedia/en/7/7c/Cronulla-Sutherland_Sharks_logo.svg' },
  { name: 'Dolphins',                 logo: 'https://upload.wikimedia.org/wikipedia/en/a/ae/Dolphins_%28NRL%29_Logo.svg' },
  { name: 'Gold Coast Titans',        logo: 'https://upload.wikimedia.org/wikipedia/en/7/78/Gold_Coast_Titans_logo.svg' },
  { name: 'Manly Sea Eagles',         logo: 'https://upload.wikimedia.org/wikipedia/en/e/e1/Manly_Warringah_Sea_Eagles_logo.png' },
  { name: 'Melbourne Storm',          logo: 'https://upload.wikimedia.org/wikipedia/en/f/f6/Melbourne_Storm_Logo.svg' },
  { name: 'Newcastle Knights',        logo: 'https://upload.wikimedia.org/wikipedia/en/a/ae/Newcastle_Knights_logo.svg' },
  { name: 'North Queensland Cowboys', logo: 'https://upload.wikimedia.org/wikipedia/en/d/d0/North_Queensland_Cowboys_logo.svg' },
  { name: 'NZ Warriors',             logo: 'https://upload.wikimedia.org/wikipedia/en/d/de/2015_New_Zealand_Warriors_logo.png' },
  { name: 'Parramatta Eels',          logo: 'https://upload.wikimedia.org/wikipedia/en/4/46/Parramatta_Eels_logo.svg' },
  { name: 'Penrith Panthers',         logo: 'https://upload.wikimedia.org/wikipedia/en/a/a1/Penrith_Panthers_logo_%282000-2012%29.svg' },
  { name: 'South Sydney Rabbitohs',   logo: 'https://upload.wikimedia.org/wikipedia/en/a/ac/South_Sydney_Rabbitohs_Logo.svg' },
  { name: 'St George Illawarra',      logo: 'https://upload.wikimedia.org/wikipedia/en/b/bc/St._George_Illawarra_Dragons_logo.svg' },
  { name: 'Sydney Roosters',          logo: 'https://upload.wikimedia.org/wikipedia/en/8/8c/Sydney_Roosters_logo.svg' },
  { name: 'Wests Tigers',             logo: 'https://upload.wikimedia.org/wikipedia/en/3/33/Wests_Tigers_Logo_2020.webp' },
];

function renderTeams() {
  const grid = document.getElementById('teams-grid');
  grid.innerHTML = ''; // Clear skeleton loaders

  NRL_TEAMS.forEach(function(team) {
    const card = document.createElement('div');
    card.className = 'team-card';

    // Build initials as fallback in case logo fails to load
    const initials = team.name
      .split(' ')
      .map(function(w) { return w[0]; })
      .join('')
      .slice(0, 3)
      .toUpperCase();

    card.innerHTML = `
      <div class="team-logo-wrap">
        <img
          src="${team.logo}"
          alt="${team.name} logo"
          onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';"
        />
        <div class="team-initials" style="display:none">${initials}</div>
      </div>
      <div class="team-name">${team.name}</div>
    `;

    grid.appendChild(card);
  });
}


// -----------------------------------------------
//  PART 2: SCORES — using the official NRL draw API
//
//  URL pattern:
//    https://www.nrl.com/draw/data?competition=111&season=2025&round=ROUND
//
//  "competition=111" means NRL Premiership
//  "round" can be a number (1–27) or finals slug
//
//  The NRL API blocks direct browser requests (CORS policy), so we
//  route all requests through a free CORS proxy (corsproxy.io).
//
//  The Refresh button re-fetches the same round.
//  The Round selector lets you browse any round.
// -----------------------------------------------

// Helper: wrap any URL in the CORS proxy
function proxyUrl(targetUrl) {
  return 'https://corsproxy.io/?url=' + encodeURIComponent(targetUrl);
}

let currentRound = null; // Tracks which round is loaded

async function loadScores(round) {
  currentRound = round;
  const list = document.getElementById('scores-list');
  const updatedEl = document.getElementById('scores-updated');

  list.innerHTML = '<p class="status-text">Loading…</p>';

  // Spin the refresh icon while loading
  const refreshBtn = document.getElementById('refresh-btn');
  refreshBtn.classList.add('spinning');

  try {
    const nrlUrl = `https://www.nrl.com/draw/data?competition=111&season=2025&round=${round}`;
    const url = proxyUrl(nrlUrl);
    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const data = await response.json();
    const fixtures = data.fixtures || [];

    if (fixtures.length === 0) {
      list.innerHTML = '<p class="status-text">No fixtures found for this round.</p>';
      return;
    }

    list.innerHTML = '';

    fixtures.forEach(function(fixture) {
      const home = fixture.homeTeam;
      const away = fixture.awayTeam;
      const state = fixture.matchState; // e.g. "FullTime", "PreMatch"
      const isCompleted = state === 'FullTime' || fixture.matchMode === 'Post';

      // Format kickoff time nicely if available
      const kickoff = fixture.clock && fixture.clock.kickOffTimeLong
        ? new Date(fixture.clock.kickOffTimeLong)
        : null;
      const dateStr = kickoff
        ? kickoff.toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short' })
        : '';

      const card = document.createElement('div');
      card.className = 'score-card' + (isCompleted ? '' : ' upcoming');

      let scoreHtml;
      if (isCompleted) {
        scoreHtml = `<div class="score-result">${home.score} – ${away.score}</div>`;
      } else {
        const timeStr = kickoff
          ? kickoff.toLocaleTimeString('en-AU', { hour: '2-digit', minute: '2-digit' })
          : 'TBC';
        scoreHtml = `<div class="score-result">${dateStr} · ${timeStr}</div>`;
      }

      card.innerHTML = `
        <div class="score-team home">${home.nickName}</div>
        <div class="score-centre">
          ${scoreHtml}
          <div class="score-meta">${fixture.venue || ''}</div>
        </div>
        <div class="score-team away">${away.nickName}</div>
      `;

      list.appendChild(card);
    });

    // Show last-updated timestamp
    const now = new Date();
    updatedEl.textContent = 'Updated ' + now.toLocaleTimeString('en-AU', { hour: '2-digit', minute: '2-digit' });

  } catch (error) {
    list.innerHTML = `<p class="status-text">⚠️ Scores temporarily unavailable. <a href="https://www.nrl.com/draw/" target="_blank" style="color:var(--gold)">View on NRL.com →</a></p>`;
    console.error('Scores error:', error);
  } finally {
    // Always stop the spinner
    refreshBtn.classList.remove('spinning');
  }
}

// Re-fetches the same round (called by Refresh button)
function refreshScores() {
  const select = document.getElementById('round-select');
  loadScores(select.value);
}

// Detect the current NRL round automatically at startup
async function detectCurrentRound() {
  try {
    // We try a range of rounds and pick the one marked isCurrentRound
    // Or fall back to the latest round with completed games
    for (let r = 27; r >= 1; r--) {
      const nrlUrl = `https://www.nrl.com/draw/data?competition=111&season=2025&round=${r}`;
      const resp = await fetch(proxyUrl(nrlUrl));
      if (!resp.ok) continue;
      const data = await resp.json();
      const fixtures = data.fixtures || [];
      if (fixtures.length === 0) continue;

      // If any fixture is marked current, or any is FullTime, this is relevant
      const hasCurrent = fixtures.some(function(f) { return f.isCurrentRound; });
      const hasCompleted = fixtures.some(function(f) { return f.matchState === 'FullTime'; });

      if (hasCurrent || hasCompleted) {
        // Set the dropdown to this round
        const select = document.getElementById('round-select');
        select.value = String(r);
        return r;
      }
    }
  } catch (e) {
    console.warn('Could not detect current round:', e);
  }
  return 1; // Default to Round 1
}

// Startup: detect current round, then load it
async function initScores() {
  const round = await detectCurrentRound();
  loadScores(String(round));
}


// -----------------------------------------------
//  PART 3: PLAYER GUESSING GAME
//
//  Each player has FIVE clues shown upfront:
//    - position      : what they play
//    - debut         : NRL debut year
//    - tries         : career NRL tries (approx)
//    - rep           : representative honours
//    - premierships  : grand final wins
//
//  Plus one hidden clue (club) revealed after guess.
//
//  Matching is flexible: last name alone counts.
// -----------------------------------------------

const PLAYERS = [
  {
    name: 'Cameron Smith',
    team: 'Melbourne Storm',
    position: 'Hooker',
    debut: 2002,
    tries: 42,
    rep: 'Australia / QLD',
    premierships: 3,
    // No freely licensed photo available; silhouette shown
    photo: null
  },
  {
    name: 'Johnathan Thurston',
    team: 'North Queensland Cowboys',
    position: 'Halfback',
    debut: 2002,
    tries: 125,
    rep: 'Australia / QLD',
    premierships: 1,
    photo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/d/d6/Johnathan_Thurston.jpg/330px-Johnathan_Thurston.jpg'
  },
  {
    name: 'Billy Slater',
    team: 'Melbourne Storm',
    position: 'Fullback',
    debut: 2003,
    tries: 207,
    rep: 'Australia / QLD',
    premierships: 3,
    photo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/6/62/BillyS.jpg/330px-BillyS.jpg'
  },
  {
    name: 'Andrew Johns',
    team: 'Newcastle Knights',
    position: 'Halfback',
    debut: 1993,
    tries: 100,
    rep: 'Australia / NSW',
    premierships: 1,
    photo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c2/Andrew_Johns.jpg/330px-Andrew_Johns.jpg'
  },
  {
    name: 'Daly Cherry-Evans',
    team: 'Manly Sea Eagles',
    position: 'Halfback',
    debut: 2011,
    tries: 68,
    rep: 'Australia / QLD',
    premierships: 1,
    photo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/3/3b/Daly_Cherry-Evans_Kangaroos.jpg/330px-Daly_Cherry-Evans_Kangaroos.jpg'
  },
  {
    name: 'James Tedesco',
    team: 'Sydney Roosters',
    position: 'Fullback',
    debut: 2012,
    tries: 113,
    rep: 'Australia / NSW',
    premierships: 2,
    photo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/8/80/Tedesco_pre-game_2021_RLWC_Final.jpg/330px-Tedesco_pre-game_2021_RLWC_Final.jpg'
  },
  {
    name: 'Nathan Cleary',
    team: 'Penrith Panthers',
    position: 'Halfback',
    debut: 2018,
    tries: 48,
    rep: 'Australia / NSW',
    premierships: 4,
    photo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/5e/Nathan_Cleary_post_match_2021_RLWC_Final.jpg/330px-Nathan_Cleary_post_match_2021_RLWC_Final.jpg'
  },
  {
    name: 'Ryan Papenhuyzen',
    team: 'Melbourne Storm',
    position: 'Fullback',
    debut: 2019,
    tries: 47,
    rep: 'Australia / VIC',
    premierships: 1,
    photo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/2/26/Ryan_Papenhuyzen.jpg/330px-Ryan_Papenhuyzen.jpg'
  },
  {
    name: 'Kalyn Ponga',
    team: 'Newcastle Knights',
    position: 'Fullback',
    debut: 2017,
    tries: 54,
    rep: 'Australia / QLD',
    premierships: 0,
    photo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/e/e9/Kalyn_Ponga.jpg/330px-Kalyn_Ponga.jpg'
  },
  {
    name: 'Latrell Mitchell',
    team: 'South Sydney Rabbitohs',
    position: 'Centre / Fullback',
    debut: 2017,
    tries: 82,
    rep: 'Australia / NSW',
    premierships: 1,
    photo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/9/91/Latrell_Mitchell_Kangaroos.jpg/330px-Latrell_Mitchell_Kangaroos.jpg'
  },
  {
    name: 'Tom Trbojevic',
    team: 'Manly Sea Eagles',
    position: 'Fullback',
    debut: 2014,
    tries: 105,
    rep: 'Australia / NSW',
    premierships: 0,
    photo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/7/7a/Tom%2BTrboje.jpg/330px-Tom%2BTrboje.jpg'
  },
  {
    name: 'Josh Addo-Carr',
    team: 'Canterbury Bulldogs',
    position: 'Wing',
    debut: 2016,
    tries: 163,
    rep: 'Australia / NSW',
    premierships: 1,
    photo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/ad/Josh_Addo-Carr_Kangaroos.jpg/330px-Josh_Addo-Carr_Kangaroos.jpg'
  },
  {
    name: 'David Fifita',
    team: 'Gold Coast Titans',
    position: 'Second Row',
    debut: 2018,
    tries: 52,
    rep: 'Australia / QLD',
    premierships: 1,
    // No freely licensed photo available; silhouette shown
    photo: null
  },
  {
    name: 'Damien Cook',
    team: 'South Sydney Rabbitohs',
    position: 'Hooker',
    debut: 2012,
    tries: 68,
    rep: 'Australia / NSW',
    premierships: 1,
    photo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/f/f2/Damien_Cook.jpg/330px-Damien_Cook.jpg'
  },
  {
    name: 'Payne Haas',
    team: 'Brisbane Broncos',
    position: 'Prop',
    debut: 2018,
    tries: 21,
    rep: 'Australia / QLD',
    premierships: 0,
    photo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/aa/Payne_Haas.jpg/330px-Payne_Haas.jpg'
  },
  {
    name: 'Jarome Luai',
    team: 'Penrith Panthers',
    position: 'Five-eighth',
    debut: 2019,
    tries: 37,
    rep: 'Samoa',
    premierships: 4,
    photo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/52/Jarome_Luai_post_2021_RLWC_Final.jpg/330px-Jarome_Luai_post_2021_RLWC_Final.jpg'
  },
  {
    name: 'Harry Grant',
    team: 'Melbourne Storm',
    position: 'Hooker',
    debut: 2018,
    tries: 28,
    rep: 'Australia / QLD',
    premierships: 1,
    photo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/19/Harry_Grant_post_match.jpg/330px-Harry_Grant_post_match.jpg'
  },
  {
    name: 'Isaah Yeo',
    team: 'Penrith Panthers',
    position: 'Lock',
    debut: 2015,
    tries: 43,
    rep: 'Australia / NSW',
    premierships: 4,
    photo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/56/Isaah_Yeo_pre-game_2021_RLWC_Final.jpg/330px-Isaah_Yeo_pre-game_2021_RLWC_Final.jpg'
  },
  {
    name: 'Greg Inglis',
    team: 'South Sydney Rabbitohs',
    position: 'Centre / Fullback',
    debut: 2005,
    tries: 217,
    rep: 'Australia / QLD',
    premierships: 2,
    photo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/43/Greg_Inglis_Australia.jpg/330px-Greg_Inglis_Australia.jpg'
  },
  {
    name: 'Benji Marshall',
    team: 'Wests Tigers',
    position: 'Halfback',
    debut: 2003,
    tries: 87,
    rep: 'New Zealand',
    premierships: 1,
    photo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/3/34/Benji_Marshall_CNZM_%28cropped%29.jpg/330px-Benji_Marshall_CNZM_%28cropped%29.jpg'
  },
];

// --- Game state ---
let currentPlayer = null;
let usedIndices = [];
let scoreCorrect = 0;
let scoreTotal = 0;

function startGame() {
  // If we've shown every player, reset the used list
  if (usedIndices.length >= PLAYERS.length) {
    usedIndices = [];
  }

  // Pick a random player not yet used this cycle
  let idx;
  do {
    idx = Math.floor(Math.random() * PLAYERS.length);
  } while (usedIndices.includes(idx));

  usedIndices.push(idx);
  currentPlayer = PLAYERS[idx];

  // Fill in all clue values
  document.getElementById('clue-position').textContent     = currentPlayer.position;
  document.getElementById('clue-debut').textContent        = currentPlayer.debut;
  document.getElementById('clue-tries').textContent        = currentPlayer.tries + ' tries';
  document.getElementById('clue-rep').textContent          = currentPlayer.rep;
  document.getElementById('clue-premierships').textContent =
    currentPlayer.premierships === 0
      ? 'None'
      : currentPlayer.premierships + (currentPlayer.premierships === 1 ? ' 🏆' : ' 🏆');

  // Club clue — hidden (dimmed) until after guess
  document.getElementById('clue-team').textContent = currentPlayer.team;
  const clubBox = document.getElementById('clue-club-box');
  clubBox.classList.remove('revealed');

  // Photo — set src and blur it (handle players with no available photo)
  const photo = document.getElementById('player-photo');
  const overlay = document.getElementById('photo-overlay');
  const photoWrap = document.getElementById('photo-wrap');

  if (currentPlayer.photo) {
    photo.src = currentPlayer.photo;
    photo.style.display = 'block';
    photo.className = 'player-photo blurred';
    overlay.textContent = '?';
  } else {
    // No photo available — show initials in the circle
    photo.src = '';
    photo.style.display = 'none';
    const initials = currentPlayer.name.split(' ').map(function(w) { return w[0]; }).join('');
    overlay.textContent = initials;
  }
  overlay.style.display = 'flex';

  // Reset input & controls
  const input = document.getElementById('guess-input');
  input.value = '';
  input.disabled = false;
  input.focus();

  const guessBtn = document.getElementById('guess-btn');
  guessBtn.disabled = false;

  const feedback = document.getElementById('feedback');
  feedback.className = 'feedback hidden';
  feedback.textContent = '';

  document.getElementById('next-btn').className = 'next-btn hidden';
}

function submitGuess() {
  if (!currentPlayer) return;

  const input = document.getElementById('guess-input');
  const raw = input.value.trim();
  if (!raw) return;

  const guess = raw.toLowerCase();
  const answer = currentPlayer.name.toLowerCase();

  // Accept: full name, last name only, or first name only
  const lastName = answer.split(' ').pop();
  const firstName = answer.split(' ')[0];
  const isCorrect =
    guess === answer ||
    guess === lastName ||
    guess === firstName ||
    answer.includes(guess) && guess.length >= 4; // at least 4 chars for partials

  scoreTotal++;
  if (isCorrect) scoreCorrect++;

  // Update score display
  document.getElementById('score-correct').textContent = scoreCorrect;
  document.getElementById('score-total').textContent = scoreTotal;

  // Reveal photo and club clue
  const photo = document.getElementById('player-photo');
  const overlay = document.getElementById('photo-overlay');
  if (currentPlayer.photo) {
    photo.className = 'player-photo revealed';
    overlay.style.display = 'none'; // Hide the "?" overlay so revealed photo shows clearly
  } else {
    // No photo — keep initials showing, just change overlay colour to gold
    overlay.style.color = '#f5a623';
  }
  document.getElementById('clue-club-box').classList.add('revealed');

  // Show feedback
  const feedback = document.getElementById('feedback');
  if (isCorrect) {
    feedback.textContent = `✅ Correct! That's ${currentPlayer.name}!`;
    feedback.className = 'feedback correct';
  } else {
    feedback.textContent = `❌ The answer was ${currentPlayer.name}.`;
    feedback.className = 'feedback incorrect';
  }

  // Lock input
  input.disabled = true;
  document.getElementById('guess-btn').disabled = true;

  // Show next button
  document.getElementById('next-btn').className = 'next-btn';
}

function nextPlayer() { startGame(); }

// Enter key submits
document.addEventListener('keydown', function(e) {
  if (e.key === 'Enter' && !document.getElementById('guess-btn').disabled) {
    submitGuess();
  }
});


// -----------------------------------------------
//  PART 4: FANTASY SCOUT — The Minute Man
//
//  Pipeline data: players worth monitoring before
//  they become relevant. Rendered as cards in the
//  Pipeline tab of the Scout section.
// -----------------------------------------------

const PIPELINE = [
  {
    name: 'Brandon Smith',
    team: 'South Sydney Rabbitohs · HOK/MID',
    price: '$300k',
    trigger: 'Team list confirmed',
    alert: 'watch',
    note: 'Elite hooker priced off a quiet 2025 at the Roosters where minutes were restricted. Joins Souths in a clear starting role. At his best he\'s a 60–70 pt hooker. $300k for that ceiling is one of the most compelling bets in the competition.'
  },
  {
    name: 'Jack Cole',
    team: 'Penrith Panthers · HLF',
    price: '$300k',
    trigger: 'Cleary injury news',
    alert: 'monitor',
    note: 'Primary backup halfback at the reigning semi-finalists. Priced at $300k. Nathan Cleary has a history of managing niggles — one Cleary soreness and Cole is a top-10 scorer for that round. Have him ready, not in your team.'
  },
  {
    name: 'Harrison Graham',
    team: 'Newcastle Knights · HOK',
    price: '$300k',
    trigger: 'Crossland minutes watch',
    alert: 'monitor',
    note: 'Moved from the Dolphins to Newcastle. Phoenix Crossland is the incumbent at $498k but has a modest scoring floor. Graham is priced as the backup — if Crossland misses any time, his 80-minute workrate makes him a strong scorer per minute.'
  },
  {
    name: 'Zac Laybutt',
    team: 'North Queensland Cowboys · CTR',
    price: '$373k',
    trigger: 'Wins Round 1 starting spot',
    alert: 'watch',
    note: 'Young centre competing for a starting role. Cowboys have no bye until Round 15 — a player who locks down the centre job early gets a long uninterrupted run to build price. Pure team-list dependent. If he starts Round 1, he\'s a genuine buy.'
  },
  {
    name: 'Tyran Wishart',
    team: 'Melbourne Storm · HLF',
    price: '$398k',
    trigger: 'Hughes absence or role change',
    alert: 'monitor',
    note: 'In a Storm system that generates stats for halves. Per-minute numbers are consistently better than his price suggests, but Jahrome Hughes absorbs the dominant scoring role. Wishart becomes genuinely relevant the moment Hughes misses extended time.'
  },
  {
    name: 'Dion Teaupa',
    team: 'Gold Coast Titans · HLF',
    price: '$322k',
    trigger: 'Confirmed starting spot',
    alert: 'watch',
    note: 'Listed as halfback at $322k in a Titans system with Alexander Brimson and Lachlan Ilias also competing. High reserve grade PPM when given the ball. Pure wait-and-see — but if the starting role clarifies in his favour, this price is very low for a playmaking halfback.'
  }
];

function renderPipeline() {
  const grid = document.getElementById('pipeline-grid');
  if (!grid) return;

  grid.innerHTML = '';

  PIPELINE.forEach(function(player, i) {
    const card = document.createElement('div');
    card.className = 'pipeline-card';

    card.innerHTML = `
      <div class="pipeline-rank">${i + 1}</div>
      <div class="pipeline-info">
        <div class="pipeline-name">${player.name}</div>
        <div class="pipeline-team">${player.team}</div>
        <div class="pipeline-note">${player.note}</div>
      </div>
      <div class="pipeline-right">
        <div class="pipeline-price">${player.price}</div>
        <div class="pipeline-trigger">Watch for: ${player.trigger}</div>
        <div>
          <span class="pipeline-alert alert-${player.alert}">
            ${player.alert === 'watch' ? 'Active watch' : 'Monitor'}
          </span>
        </div>
      </div>
    `;

    grid.appendChild(card);
  });
}

// Switch between Scout tabs (Cheapie / Undervalued / Pipeline)
function showScoutTab(tab, btn) {
  // Hide all content panels
  document.querySelectorAll('.scout-content').forEach(function(el) {
    el.classList.add('hidden');
  });

  // Deactivate all tabs
  document.querySelectorAll('.scout-tab').forEach(function(el) {
    el.classList.remove('active');
  });

  // Show selected panel and activate tab
  document.getElementById('scout-' + tab).classList.remove('hidden');
  btn.classList.add('active');
}


// -----------------------------------------------
//  STARTUP — runs when the page finishes loading
// -----------------------------------------------
renderTeams();   // Draw all 17 team cards immediately (no API needed)
initScores();    // Auto-detect current NRL round and load scores
startGame();     // Start the player guessing game
renderPipeline(); // Populate the fantasy scout pipeline
