const Components = {
  // Renders assistance request cards depending on the user's role and task status
  requestCard(req, role, currentUserId, actions = {}) {
    const isOwner = req.seniorId === currentUserId;
    const isAssigned = req.helperId === currentUserId;
    const sosBadge = req.sosTriggered 
      ? `<span class="badge badge-danger blink">⚠️ SOS ACTIVE</span>` 
      : (req.sosResolved ? `<span class="badge badge-success">✓ SOS Resolved</span>` : '');

    let statusText = req.status.toUpperCase();
    if (req.status === 'matched') statusText = 'ASSIGNED';
    if (req.status === 'in_progress') statusText = 'IN PROGRESS';

    let statusClass = 'status-pending';
    if (req.status === 'matched') statusClass = 'status-matched';
    if (req.status === 'in_progress') statusClass = 'status-progress';
    if (req.status === 'completed') statusClass = 'status-completed';

    // Formulate date and time
    const eventDate = new Date(req.datetime).toLocaleString([], {
      dateStyle: 'medium',
      timeStyle: 'short'
    });

    let actionButtons = '';

    if (role === 'senior' && isOwner) {
      if (req.status === 'pending') {
        actionButtons = `
          <button class="btn btn-primary btn-sm" onclick="App.showAiMatches('${req.id}')">⚖️ Match Helper (Rule-Based)</button>
          <button class="btn btn-danger-outline btn-sm" onclick="App.cancelRequest('${req.id}')">Cancel Request</button>
        `;
      } else if (req.status === 'matched') {
        actionButtons = `
          <div class="helper-info-bubble">
             <strong>Helper:</strong> ${req.helperName} <br/>
             <span class="text-sm">Assigned & en route.</span>
          </div>
          <div class="btn-group">
            <button class="btn btn-success btn-sm" onclick="App.updateStatus('${req.id}', 'in_progress')">Start Task</button>
            <button class="btn btn-danger btn-sm" onclick="App.triggerEmergency('${req.id}')">🚨 SOS EMERGENCY</button>
          </div>
        `;
      } else if (req.status === 'in_progress') {
        actionButtons = `
          <div class="timer-simulation">
            <span class="pulse-dot"></span> In Progress (${req.duration} hrs expected)
          </div>
          <div class="btn-group">
            <button class="btn btn-success btn-sm" onclick="App.updateStatus('${req.id}', 'completed')">Mark Completed</button>
            <button class="btn btn-danger btn-sm" onclick="App.triggerEmergency('${req.id}')">🚨 SOS EMERGENCY</button>
          </div>
        `;
      } else if (req.status === 'completed' && req.helperRating === null) {
        actionButtons = `
          <button class="btn btn-accent btn-sm" onclick="App.showFeedbackModal('${req.id}')">⭐ Rate Helper & Review</button>
        `;
      } else if (req.status === 'completed' && req.helperRating !== null) {
        actionButtons = `
          <div class="review-submitted">
            <span>Rating: ${'★'.repeat(req.helperRating)}${'☆'.repeat(5-req.helperRating)}</span>
            <p class="review-text">"${req.helperReview || ''}"</p>
          </div>
        `;
      }
    } else if (role === 'helper') {
      if (req.status === 'pending') {
        actionButtons = `
          <button class="btn btn-primary btn-sm btn-block" onclick="App.acceptTask('${req.id}')">Accept Assistance Task</button>
        `;
      } else if (isAssigned) {
        if (req.status === 'matched') {
          actionButtons = `
            <div class="task-assigned-banner">✓ You are assigned to this task</div>
            <div class="btn-group">
              <button class="btn btn-success btn-sm" onclick="App.updateStatus('${req.id}', 'in_progress')">Commence Work</button>
              <button class="btn btn-danger btn-sm" onclick="App.triggerEmergency('${req.id}')">🚨 SOS EMERGENCY</button>
            </div>
          `;
        } else if (req.status === 'in_progress') {
          actionButtons = `
            <div class="timer-simulation active">
              <span class="spinner"></span> Task ongoing...
            </div>
            <div class="btn-group">
              <button class="btn btn-success btn-sm" onclick="App.updateStatus('${req.id}', 'completed')">Complete Task & Claim Points</button>
              <button class="btn btn-danger btn-sm" onclick="App.triggerEmergency('${req.id}')">🚨 SOS EMERGENCY</button>
            </div>
          `;
        } else if (req.status === 'completed' && req.seniorRating === null) {
          actionButtons = `
            <button class="btn btn-accent btn-sm" onclick="App.showFeedbackModal('${req.id}')">⭐ Rate Senior & Feedback</button>
          `;
        } else if (req.status === 'completed' && req.seniorRating !== null) {
          actionButtons = `
            <div class="review-submitted">
              <span>Rating: ${'★'.repeat(req.seniorRating)}${'☆'.repeat(5-req.seniorRating)}</span>
              <p class="review-text">"${req.seniorReview || ''}"</p>
            </div>
          `;
        }
      }
    } else if (role === 'admin') {
      let sosAction = '';
      if (req.sosTriggered) {
        sosAction = `
          <button class="btn btn-success btn-sm btn-block" style="margin-top: 10px;" onclick="App.resolveEmergency('${req.id}')">
            Resolve SOS Emergency Flag
          </button>
        `;
      }
      
      actionButtons = `
        <div class="admin-details">
          <strong>Senior:</strong> ${req.seniorName} <br/>
          <strong>Helper:</strong> ${req.helperName || 'Not Assigned'}
          ${sosAction}
        </div>
      `;
    }

    // Category SVG tags
    let categoryIcon = '📋';
    if (req.category === 'hospital') categoryIcon = '🏥';
    if (req.category === 'digital') categoryIcon = '💻';
    if (req.category === 'errands') categoryIcon = '🛒';

    return `
      <div class="card request-card status-${req.status} ${req.sosTriggered ? 'border-sos' : ''}" id="card-${req.id}">
        <div class="card-header">
          <span class="category-icon-tag">${categoryIcon} ${req.category.toUpperCase()}</span>
          <span class="status-badge ${statusClass}">${statusText}</span>
        </div>
        <div class="card-body">
          <h3 class="card-title">${req.title}</h3>
          <p class="card-desc">${req.description}</p>
          
          <div class="task-meta-grid">
            <div class="meta-item">
              <span class="meta-label">📅 Date & Time</span>
              <span class="meta-val">${eventDate}</span>
            </div>
            <div class="meta-item">
              <span class="meta-label">⌛ Duration</span>
              <span class="meta-val">${req.duration} Hours</span>
            </div>
            <div class="meta-item">
              <span class="meta-label">🪙 Reward Points</span>
              <span class="meta-val highlight-points">+${req.points} Points</span>
            </div>
            <div class="meta-item">
              <span class="meta-label">📍 Location</span>
              <span class="meta-val truncate-text">${req.location}</span>
            </div>
          </div>
          ${sosBadge}
        </div>
        <div class="card-footer">
          ${actionButtons}
        </div>
      </div>
    `;
  },

  // Renders the helper profile statistics including level, XP progress, and badges
  helperStatPanel(stats) {
    const xpNeededForNextLevel = 250;
    const progressPercent = Math.min(((stats.xp % xpNeededForNextLevel) / xpNeededForNextLevel) * 100, 100);
    const xpLeft = xpNeededForNextLevel - (stats.xp % xpNeededForNextLevel);

    const badgeIcons = {
      "First Steps": "🔰",
      "Hospital Hero": "🏥",
      "Companionship Pro": "❤️",
      "Level 2 Achiever": "🎖️",
      "Level 3 Achiever": "👑"
    };

    const badgesHtml = stats.badges.map(b => `
      <div class="badge-item" title="${b}">
        <span class="badge-icon">${badgeIcons[b] || '🏅'}</span>
        <span class="badge-name">${b}</span>
      </div>
    `).join('');

    return `
      <div class="stats-panel card">
        <div class="stats-header">
          <div class="level-indicator">
            <span class="level-num">${stats.level}</span>
            <span class="level-label">LEVEL</span>
          </div>
          <div class="xp-progress-container">
            <div class="xp-text">
              <span>XP: <strong>${stats.xp}</strong></span>
              <span>Next Level: ${xpLeft} XP left</span>
            </div>
            <div class="progress-bar-outer">
              <div class="progress-bar-inner" style="width: ${progressPercent}%"></div>
            </div>
          </div>
        </div>
        
        <div class="stats-grid">
          <div class="stat-box">
            <span class="stat-count">${stats.points}</span>
            <span class="stat-label">🪙 Earned Points</span>
          </div>
          <div class="stat-box">
            <span class="stat-count">${stats.hoursCompleted} hrs</span>
            <span class="stat-label">⏱️ Help Provided</span>
          </div>
        </div>

        <div class="badges-section">
          <h4>Unlocked Badges (${stats.badges.length})</h4>
          <div class="badges-carousel">
            ${badgesHtml || '<p class="text-muted">No badges unlocked yet. Complete tasks to earn achievements!</p>'}
          </div>
        </div>
      </div>
    `;
  },

  // Modal displaying potential helpers ranked by compatibility score
  aiMatchModal(matches, requestId) {
    if (matches.length === 0) {
      return `<p class="text-muted text-center py-4">No verified helpers available nearby at this time.</p>`;
    }

    const matchesHtml = matches.map((m, index) => {
      // Color-coding based on match score
      let scoreColor = 'score-low';
      if (m.matchScore >= 80) scoreColor = 'score-high';
      else if (m.matchScore >= 60) scoreColor = 'score-med';

      const detailsExpandedId = `breakdown-${m.helperId}`;

      return `
        <div class="ai-match-item">
          <div class="ai-match-primary">
            <div class="match-rank-badge">#${index + 1}</div>
            <div class="helper-brief">
              <h5>${m.helperName}</h5>
              <div class="helper-rating-distance">
                <span>⭐ ${m.averageRating} Rating</span>
                <span>•</span>
                <span>📍 ${m.distanceKm} km away</span>
              </div>
            </div>
            <div class="match-score-badge ${scoreColor}">
              <span class="score-percentage">${m.matchScore}%</span>
              <span class="score-label">MATCH</span>
            </div>
          </div>
          
          <div class="ai-match-tags">
            ${m.specialties.map(s => `<span class="mini-tag">${s}</span>`).join('')}
          </div>

          <div class="ai-match-explanation">
            <button class="btn-link btn-xs" onclick="document.getElementById('${detailsExpandedId}').classList.toggle('hidden')">
              ⚙️ Match Breakdown Details ▾
            </button>
            <div id="${detailsExpandedId}" class="ai-breakdown-details hidden">
              <ul>
                <li>📍 Distance Score: <strong>${m.breakdown.distance}/40</strong> (${m.distanceKm} km)</li>
                <li>🎯 Specialty Alignment: <strong>${m.breakdown.specialty}/30</strong></li>
                <li>⭐ Trust rating: <strong>${m.breakdown.rating}/20</strong> (${m.averageRating} average)</li>
                <li>⏱️ Completed Hours: <strong>${m.breakdown.experience}/10</strong></li>
              </ul>
            </div>
          </div>

          <button class="btn btn-primary btn-sm btn-block" onclick="App.assignHelper('${requestId}', '${m.helperId}')">
            Select & Notify ${m.helperName}
          </button>
        </div>
      `;
    }).join('');

    return `
      <div class="ai-matches-list">
        <div class="ai-header-banner">
          ⚙️ <strong>AgeBridge Rule-Based Matchmaking Engine</strong> has ranked verified helpers nearby using distance calculations, specialty alignment, and rating history.
        </div>
        ${matchesHtml}
      </div>
    `;
  },

  // Modal template for rating and reviews submission
  feedbackModal(requestId) {
    return `
      <form id="feedback-form" onsubmit="App.submitFeedbackForm(event, '${requestId}')">
        <div class="form-group">
          <label>How was your experience? (1 to 5 Stars)</label>
          <div class="star-rating-input">
            <input type="radio" id="star5" name="rating" value="5" required /><label for="star5" title="5 stars">★</label>
            <input type="radio" id="star4" name="rating" value="4" /><label for="star4" title="4 stars">★</label>
            <input type="radio" id="star3" name="rating" value="3" /><label for="star3" title="3 stars">★</label>
            <input type="radio" id="star2" name="rating" value="2" /><label for="star2" title="2 stars">★</label>
            <input type="radio" id="star1" name="rating" value="1" /><label for="star1" title="1 star">★</label>
          </div>
        </div>
        
        <div class="form-group">
          <label for="feedback-comment">Write a review (Parsed by keyword scanner for safety audits)</label>
          <textarea id="feedback-comment" rows="4" placeholder="Enter comments here... (e.g. He was very respectful and arrived on time!)" required></textarea>
        </div>

        <button type="submit" class="btn btn-accent btn-block">Submit Review</button>
      </form>
    `;
  },

  // Renders logs of feedback flagged as negative or containing potential safety issues
  adminReportCard(item) {
    return `
      <div class="card admin-report-card">
        <div class="report-header">
          <span class="badge badge-danger">⚠️ SAFETY FLAG</span>
          <span class="report-id">ID: ${item.feedbackId}</span>
        </div>
        <div class="report-body">
          <p class="report-reason"><strong>Rule-Based Flag Reason:</strong> ${item.flagReason}</p>
          <div class="report-comment-block">
            <span class="comment-quote">“${item.comment}”</span>
          </div>
          <div class="report-meta-grid">
            <div><strong>From:</strong> ${item.sender}</div>
            <div><strong>To:</strong> ${item.recipient}</div>
            <div><strong>Rating:</strong> ${item.rating} / 5</div>
            <div><strong>Sentiment Heuristic Score:</strong> ${item.sentimentScore}</div>
          </div>
        </div>
        <div class="report-actions">
          <button class="btn btn-danger btn-sm" onclick="App.resolveAdminReport('${item.feedbackId}', 'restrict')">Suspend/Warn User</button>
          <button class="btn btn-secondary-outline btn-sm" onclick="App.resolveAdminReport('${item.feedbackId}', 'dismiss')">Dismiss Flag</button>
        </div>
      </div>
    `;
  }
};
