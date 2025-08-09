// Fixed Popup script for LinkedIn Job Vision
document.addEventListener('DOMContentLoaded', async () => {
    updateStatus('Connecting', 'analyzing');
    
    try {
        // Get the active tab
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        
        // Check if we're on LinkedIn
        if (!tab.url.includes('linkedin.com/jobs')) {
            updateStatus('Wrong Page', 'error');
            showError('Please navigate to a LinkedIn job page first!');
            return;
        }

        updateStatus('Scanning', 'analyzing');

        // Extract job ID from URL
        const jobId = extractJobId(tab.url);
        console.log('Extracted Job ID:', jobId);
        
        if (!jobId) {
            updateStatus('No Job Found', 'error');
            showError('Could not extract job ID from URL. Make sure you\'re on a specific job page.');
            return;
        }

        updateStatus('Loading', 'analyzing');

        // First, inject the content script if it's not already there
        try {
            await chrome.scripting.executeScript({
                target: { tabId: tab.id },
                files: ['content.js']
            });
        } catch (injectionError) {
            console.log('Content script might already be injected:', injectionError);
        }

        // Wait a bit for the content script to be ready
        await new Promise(resolve => setTimeout(resolve, 500));
        updateStatus('Extracting', 'analyzing');

        // Try to get job data using content script messaging
        const jobData = await new Promise((resolve, reject) => {
            const timeout = setTimeout(() => {
                reject(new Error('Timeout waiting for job data'));
            }, 10000);

            chrome.tabs.sendMessage(tab.id, { action: 'getJobData' }, (response) => {
                clearTimeout(timeout);
                if (chrome.runtime.lastError) {
                    console.error('Runtime error:', chrome.runtime.lastError);
                    reject(new Error(chrome.runtime.lastError.message));
                } else {
                    resolve(response);
                }
            });
        });

        if (jobData) {
            updateStatus('Success', 'success');
            displayJobInfo(jobData);
        } else {
            updateStatus('Trying Backup', 'analyzing');
            // Fallback: try direct DOM scraping
            console.log('API failed, trying DOM scraping fallback...');
            const domResults = await chrome.scripting.executeScript({
                target: { tabId: tab.id },
                function: scrapeJobDataFromDOM
            });

            if (domResults[0].result) {
                updateStatus('Success', 'success');
                displayJobInfo(domResults[0].result);
            } else {
                updateStatus('Failed', 'error');
                showError('Could not fetch job data. Please make sure you\'re logged in to LinkedIn and on a job details page.');
            }
        }
    } catch (error) {
        console.error('Error in popup:', error);
        updateStatus('Error', 'error');
        showError(`An error occurred: ${error.message}. Please try refreshing the page and opening the extension again.`);
    }
});

function updateStatus(text, state) {
    const statusSpan = document.querySelector('.status-indicator span');
    const header = document.querySelector('.header');
    
    if (statusSpan) {
        statusSpan.textContent = text;
    }
    
    if (header) {
        // Remove existing state classes
        header.classList.remove('analyzing', 'success', 'error');
        // Add new state class
        if (state) {
            header.classList.add(state);
        }
    }
}

function extractJobId(url) {
    console.log('Extracting job ID from URL:', url);
    
    // More comprehensive patterns for LinkedIn job URLs
    const patterns = [
        /\/jobs\/view\/(\d+)/,
        /\/jobs\/collections\/[^\/]+\/\?currentJobId=(\d+)/,
        /\/jobs\/collections\/recommended\/\?currentJobId=(\d+)/,
        /\/jobs\/search\/\?currentJobId=(\d+)/,
        /currentJobId=(\d+)/,
        /jobId=(\d+)/,
        /\/jobs\/(\d+)\//
    ];
    
    for (const pattern of patterns) {
        const match = url.match(pattern);
        if (match) {
            console.log('Found job ID:', match[1]);
            return match[1];
        }
    }
    
    console.log('No job ID found in URL');
    return null;
}

// Fallback function to scrape job data directly from DOM
function scrapeJobDataFromDOM() {
    console.log('Scraping job data from DOM...');
    
    try {
        const jobInfo = {
            data: {},
            included: []
        };

        // Job title - try multiple selectors
        const titleSelectors = [
            '.job-details-jobs-unified-top-card__job-title h1',
            '.jobs-unified-top-card__job-title h1 a',
            '.jobs-unified-top-card__job-title h1',
            '.t-24.t-bold.inline',
            '[data-job-id] h1'
        ];
        
        let title = 'N/A';
        for (const selector of titleSelectors) {
            const element = document.querySelector(selector);
            if (element) {
                title = element.textContent.trim();
                break;
            }
        }
        jobInfo.data.title = title;

        // Company name
        const companySelectors = [
            '.job-details-jobs-unified-top-card__company-name a',
            '.job-details-jobs-unified-top-card__company-name span',
            '.jobs-unified-top-card__company-name a',
            '.job-detail-company-name'
        ];
        
        let companyName = 'N/A';
        for (const selector of companySelectors) {
            const element = document.querySelector(selector);
            if (element) {
                companyName = element.textContent.trim();
                break;
            }
        }
        
        jobInfo.included.push({
            name: companyName,
            $type: 'com.linkedin.voyager.organization.Company'
        });

        // Location
        const locationSelectors = [
            '.job-details-jobs-unified-top-card__bullet',
            '.jobs-unified-top-card__bullet',
            '.job-details-jobs-unified-top-card__primary-description-container span'
        ];
        
        let location = 'N/A';
        for (const selector of locationSelectors) {
            const element = document.querySelector(selector);
            if (element && !element.textContent.includes('applicant')) {
                location = element.textContent.trim();
                break;
            }
        }
        jobInfo.data.formattedLocation = location;

        // Employment type - look for job insights
        const insights = document.querySelectorAll('.job-details-jobs-unified-top-card__job-insight span, .jobs-unified-top-card__job-insight span');
        let employmentType = 'N/A';
        for (const insight of insights) {
            const text = insight.textContent.trim().toLowerCase();
            if (text.includes('full-time') || text.includes('part-time') || text.includes('contract') || text.includes('internship')) {
                employmentType = insight.textContent.trim();
                break;
            }
        }
        jobInfo.data.formattedEmploymentStatus = employmentType;

        // Application count
        const appliesSelectors = [
            '.job-details-jobs-unified-top-card__applicant-count',
            '[data-test-id="applicant-count"]',
            '.jobs-unified-top-card__applicant-count'
        ];
        
        let applies = 0;
        for (const selector of appliesSelectors) {
            const element = document.querySelector(selector);
            if (element) {
                const text = element.textContent.trim();
                const match = text.match(/(\d+)/);
                if (match) {
                    applies = parseInt(match[1]);
                    break;
                }
            }
        }
        jobInfo.data.applies = applies;

        // Description
        const descriptionSelectors = [
            '.job-details-jobs-unified-top-card__job-description',
            '.jobs-description-content__text',
            '.jobs-box__html-content'
        ];
        
        let description = 'No description available';
        for (const selector of descriptionSelectors) {
            const element = document.querySelector(selector);
            if (element) {
                description = element.textContent.trim();
                break;
            }
        }
        jobInfo.data.description = { text: description };

        // Check for remote work
        const remoteKeywords = ['remote', 'work from home', 'wfh'];
        const fullText = document.body.textContent.toLowerCase();
        jobInfo.data.workRemoteAllowed = remoteKeywords.some(keyword => fullText.includes(keyword));

        // Posted date - try to find it
        const timeElements = document.querySelectorAll('time, .job-details-jobs-unified-top-card__posted-date');
        if (timeElements.length > 0) {
            const timeElement = timeElements[0];
            const datetime = timeElement.getAttribute('datetime') || timeElement.textContent;
            if (datetime) {
                jobInfo.data.listedAt = new Date(datetime).getTime();
            }
        }

        console.log('Scraped job info:', jobInfo);
        return jobInfo;
        
    } catch (error) {
        console.error('Error scraping DOM:', error);
        return null;
    }
}

function displayJobInfo(jobData) {
    console.log('Displaying job info:', jobData);
    const contentDiv = document.getElementById('content');
    
    if (!jobData || (!jobData.data && !jobData.title)) {
        showError('Invalid job data received');
        return;
    }
    
    // Handle both API format and DOM scraped format
    const job = jobData.data || jobData;
    const company = jobData.included?.find(item => 
        item.$type === 'com.linkedin.voyager.organization.Company' || 
        item.name
    );
    
    // Extract key information with fallbacks
    const title = job.title || 'N/A';
    const companyName = company?.name || job.companyName || 'N/A';
    const location = job.formattedLocation || job.location || 'N/A';
    const employmentType = job.formattedEmploymentStatus || job.employmentType || 'N/A';
    const isRemote = job.workRemoteAllowed || false;
    const applies = job.applies || 0;
    const views = job.views || 0;
    const description = job.description?.text || job.description || 'No description available';
    
    // Salary information
    let salaryInfo = 'Not specified';
    if (job.salaryInsights?.compensationBreakdown?.[0]) {
        const salary = job.salaryInsights.compensationBreakdown[0];
        const currency = salary.currencyCode || 'USD';
        const period = salary.payPeriod?.toLowerCase() || 'yearly';
        salaryInfo = `${currency} ${salary.minSalary?.toLocaleString()} - ${salary.maxSalary?.toLocaleString()} per ${period}`;
    }
    
    // Apply URL
    const applyUrl = job.applyMethod?.companyApplyUrl || job.jobPostingUrl || window.location.href;
    
    // Format posted date
    const postedDate = job.listedAt ? new Date(job.listedAt).toLocaleDateString() : 'N/A';
    
    // Format expiry date and check if expired
    let expiryInfo = '';
    let isExpired = false;
    if (job.expireAt) {
        const expiryDate = new Date(job.expireAt);
        const now = new Date();
        isExpired = expiryDate < now;
        expiryInfo = expiryDate.toLocaleDateString();
    }
    
    // Extract skills from description
    const skills = extractSkills(description);
    
    contentDiv.innerHTML = `
        <div class="job-info">
            <div class="job-header">
                <div class="job-title">${title}</div>
                <div class="company-name">
                    <div class="company-icon">${companyName.charAt(0).toUpperCase()}</div>
                    ${companyName}
                </div>
                <div class="job-meta">
                    ${isRemote ? '<span class="meta-badge remote-badge">🌍 Remote</span>' : ''}
                    <span class="meta-badge type-badge">👔 ${employmentType}</span>
                    ${expiryInfo ? `<span class="meta-badge ${isExpired ? 'expired' : 'expire-badge'}">${isExpired ? '⚠️ Expired' : '⏰ Expires ' + expiryInfo}</span>` : ''}
                </div>
            </div>
            
            <div class="info-grid">
                <div class="info-row">
                    <div class="info-icon">📍</div>
                    <span class="label">Location</span>
                    <span class="value location">${location}</span>
                </div>
                
                <div class="info-row">
                    <div class="info-icon">💰</div>
                    <span class="label">Salary</span>
                    <span class="value salary">${salaryInfo}</span>
                </div>
                
                <div class="info-row">
                    <div class="info-icon">📅</div>
                    <span class="label">Posted</span>
                    <span class="value">${postedDate}</span>
                </div>
            </div>
            
            ${skills.length > 0 ? `
            <div class="skills-section">
                <div class="section-title">
                    <span>🛠️</span>
                    Required Skills
                </div>
                <div class="skills-grid">
                    ${skills.map(skill => `<span class="skill-tag">${skill}</span>`).join('')}
                </div>
            </div>
            ` : ''}
            
            ${applies > 0 || views > 0 ? `
            <div class="stats-grid">
                <div class="stat-card">
                    <span class="stat-number">${applies.toLocaleString()}</span>
                    <div class="stat-label">Applications</div>
                </div>
                <div class="stat-card">
                    <span class="stat-number">${views.toLocaleString()}</span>
                    <div class="stat-label">Views</div>
                </div>
                <div class="stat-card">
                    <span class="stat-number">${views > 0 ? Math.round((applies / views) * 100) : 0}%</span>
                    <div class="stat-label">Apply Rate</div>
                </div>
            </div>
            ` : ''}
            
            <button class="apply-btn ${isExpired ? 'disabled' : ''}" ${isExpired ? 'disabled' : ''} onclick="window.open('${applyUrl}', '_blank')">
                ${isExpired ? '❌ Application Closed' : applyUrl !== window.location.href ? '🚀 Apply Now' : '📋 View on LinkedIn'}
            </button>
        </div>
        
        <div class="description-section">
            <div class="section-title">
                <span>📄</span>
                Job Description
            </div>
            <div class="description">${formatDescription(description.substring(0, 500))}${description.length > 500 ? '...' : ''}</div>
        </div>
    `;
}

// Enhanced skill extraction function
function extractSkills(description) {
    const commonSkills = [
        // Programming Languages
        'javascript', 'js', 'typescript', 'python', 'java', 'c#', 'c++', 'php', 'ruby', 'go', 'rust', 'swift', 'kotlin', 'scala',
        
        // Web Technologies
        'html', 'css', 'sass', 'scss', 'less', 'html5', 'css3', 'bootstrap', 'tailwind', 'tailwindcss',
        
        // Frontend Frameworks/Libraries
        'react', 'reactjs', 'vue', 'vuejs', 'angular', 'angularjs', 'svelte', 'jquery', 'backbone', 'ember',
        
        // Backend Frameworks
        'nodejs', 'node.js', 'express', 'expressjs', 'django', 'flask', 'spring', 'laravel', 'rails', 'asp.net', 'fastapi',
        
        // Mobile Development
        'react native', 'react-native', 'flutter', 'ionic', 'xamarin', 'cordova', 'phonegap',
        
        // Databases
        'sql', 'mysql', 'postgresql', 'mongodb', 'redis', 'elasticsearch', 'sqlite', 'oracle', 'cassandra', 'dynamodb',
        
        // Cloud & DevOps
        'aws', 'azure', 'gcp', 'docker', 'kubernetes', 'jenkins', 'gitlab', 'github', 'terraform', 'ansible',
        
        // Tools & Technologies
        'git', 'webpack', 'vite', 'babel', 'npm', 'yarn', 'pip', 'maven', 'gradle', 'rest', 'api', 'graphql',
        
        // Testing
        'jest', 'cypress', 'selenium', 'junit', 'mocha', 'chai', 'pytest',
        
        // Other
        'agile', 'scrum', 'jira', 'confluence', 'figma', 'sketch', 'photoshop', 'illustrator'
    ];
    
    const text = description.toLowerCase();
    const foundSkills = new Set();
    
    // Extract skills mentioned in the text
    commonSkills.forEach(skill => {
        const patterns = [
            new RegExp(`\\b${skill.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'gi'),
            new RegExp(`${skill.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[.,;]`, 'gi')
        ];
        
        patterns.forEach(pattern => {
            if (pattern.test(text)) {
                foundSkills.add(skill.toUpperCase().replace(/[.-]/g, ' '));
            }
        });
    });
    
    // Special cases for compound skills
    if (text.includes('react native') || text.includes('react-native')) {
        foundSkills.add('REACT NATIVE');
        foundSkills.delete('REACT');
        foundSkills.delete('NATIVE');
    }
    
    if (text.includes('node.js') || text.includes('nodejs')) {
        foundSkills.add('NODE.JS');
        foundSkills.delete('JS');
    }
    
    return Array.from(foundSkills).slice(0, 12); // Limit to 12 skills for UI
}

// Format description for better readability
function formatDescription(description) {
    return description
        .replace(/\n\n+/g, '<br><br>')
        .replace(/\n/g, ' ')
        .replace(/•/g, '<br>•')
        .replace(/Requirements:/gi, '<br><strong>Requirements:</strong>')
        .replace(/Responsibilities:/gi, '<br><strong>Responsibilities:</strong>')
        .replace(/Qualifications:/gi, '<br><strong>Qualifications:</strong>')
        .replace(/Benefits:/gi, '<br><strong>Benefits:</strong>');
}

function showError(message) {
    const contentDiv = document.getElementById('content');
    contentDiv.innerHTML = `
        <div class="error">
            <strong>⚠️ Error:</strong><br>
            ${message}
        </div>
        <div style="text-align: center; color: rgba(255,255,255,0.8); font-size: 12px; margin-top: 12px;">
            <p>Troubleshooting tips:</p>
            <ul style="text-align: left; margin: 8px 0;">
                <li>Make sure you're logged in to LinkedIn</li>
                <li>Navigate to a specific job posting</li>
                <li>Refresh the page and try again</li>
                <li>Check if you're on the correct job URL format</li>
            </ul>
        </div>
    `;
}