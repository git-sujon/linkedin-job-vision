// Fixed Content script for LinkedIn Job Info Extractor
// console.log('LinkedIn Job Vision content script loaded');

// Helper function to get CSRF token
function getCSRFToken() {
    try {
        // Method 1: From JSESSIONID cookie
        const jsessionId = document.cookie.match(/JSESSIONID="?([^";]+)/);
        if (jsessionId) {
            return jsessionId[1].replace(/"/g, '');
        }
        
        // Method 2: From meta tag
        const csrfMeta = document.querySelector('meta[name="csrf-token"]');
        if (csrfMeta) {
            return csrfMeta.content;
        }
        
        // Method 3: From script tags
        const scripts = document.querySelectorAll('script');
        for (const script of scripts) {
            if (script.textContent && script.textContent.includes('csrfToken')) {
                const match = script.textContent.match(/"csrfToken":"([^"]+)"/);
                if (match) return match[1];
            }
        }
        
        // Method 4: From window object (sometimes LinkedIn stores it there)
        if (typeof window !== 'undefined' && window.navigator && window.navigator.userAgent) {
            const pageSource = document.documentElement.innerHTML;
            const csrfMatch = pageSource.match(/"csrfToken":"([^"]+)"/);
            if (csrfMatch) return csrfMatch[1];
        }
        
        // console.log('CSRF token not found');
        return '';
    } catch (error) {
        console.error('Error getting CSRF token:', error);
        return '';
    }
}

// Function to extract job ID from current URL
function getCurrentJobId() {
    const url = window.location.href;
    // console.log('Extracting job ID from URL:', url);
    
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
            // console.log('Found job ID:', match[1]);
            return match[1];
        }
    }
    
    // console.log('No job ID found in URL');
    return null;
}

// Function to fetch job data from LinkedIn API
async function fetchJobDataFromAPI(jobId) {
    // console.log('Attempting to fetch job data from API for job ID:', jobId);
    
    // Try multiple API endpoints
    const apiUrls = [
        `https://www.linkedin.com/voyager/api/jobs/jobPostings/${jobId}?decorationId=com.linkedin.voyager.deco.jobs.web.shared.WebFullJobPosting-65`,
        `https://www.linkedin.com/voyager/api/jobs/jobPostings/${jobId}?decorationId=com.linkedin.voyager.deco.jobs.web.shared.WebFullJobPosting-14`,
        `https://www.linkedin.com/voyager/api/jobs/jobPostings/${jobId}`
    ];
    
    const csrfToken = getCSRFToken();
    // console.log('Using CSRF token:', csrfToken ? 'Found' : 'Not found');
    
    for (const apiUrl of apiUrls) {
        try {
            // console.log('Trying API URL:', apiUrl);
            
            const response = await fetch(apiUrl, {
                method: 'GET',
                credentials: 'include',
                headers: {
                    'accept': 'application/vnd.linkedin.normalized+json+2.1',
                    'x-li-lang': 'en_US',
                    'x-restli-protocol-version': '2.0.0',
                    'x-requested-with': 'XMLHttpRequest',
                    ...(csrfToken && { 'csrf-token': csrfToken })
                }
            });
            
            // console.log('API response status:', response.status);
            
            if (response.ok) {
                const data = await response.json();
                // console.log('Successfully fetched data from API:', data);
                return data;
            } else {
                // console.log(`API call failed with status: ${response.status}`);
            }
        } catch (error) {
            console.error('Error fetching from API URL:', apiUrl, error);
        }
    }
    
    // console.log('All API attempts failed, falling back to DOM parsing');
    return null;
}

// Enhanced DOM parsing function
function parseJobInfoFromDOM() {
    // console.log('Parsing job info from DOM...');
    
    try {
        const jobInfo = {
            data: {},
            included: []
        };

        // Wait for dynamic content to load
        const waitForElement = (selector, timeout = 5000) => {
            return new Promise((resolve) => {
                if (document.querySelector(selector)) {
                    resolve(document.querySelector(selector));
                    return;
                }

                const observer = new MutationObserver(() => {
                    if (document.querySelector(selector)) {
                        observer.disconnect();
                        resolve(document.querySelector(selector));
                    }
                });

                observer.observe(document.body, {
                    childList: true,
                    subtree: true
                });

                setTimeout(() => {
                    observer.disconnect();
                    resolve(null);
                }, timeout);
            });
        };

        // Job title - comprehensive selectors
        const titleSelectors = [
            '.job-details-jobs-unified-top-card__job-title h1',
            '.jobs-unified-top-card__job-title h1 a',
            '.jobs-unified-top-card__job-title h1',
            '.jobs-unified-top-card__job-title a',
            '.t-24.t-bold.inline',
            '[data-job-id] h1',
            '.job-details-jobs-unified-top-card__job-title a',
            'h1[data-test-id="job-title"]',
            '.artdeco-entity-lockup__title'
        ];
        
        let title = 'N/A';
        for (const selector of titleSelectors) {
            const element = document.querySelector(selector);
            if (element && element.textContent.trim()) {
                title = element.textContent.trim();
                // console.log('Found title:', title);
                break;
            }
        }
        jobInfo.data.title = title;

        // Company name - comprehensive selectors
        const companySelectors = [
            '.job-details-jobs-unified-top-card__company-name a',
            '.job-details-jobs-unified-top-card__company-name span',
            '.jobs-unified-top-card__company-name a',
            '.jobs-unified-top-card__company-name span',
            '.job-detail-company-name',
            '[data-test-id="job-details-company-name"]',
            '.artdeco-entity-lockup__subtitle'
        ];
        
        let companyName = 'N/A';
        for (const selector of companySelectors) {
            const element = document.querySelector(selector);
            if (element && element.textContent.trim()) {
                companyName = element.textContent.trim();
                // console.log('Found company:', companyName);
                break;
            }
        }
        
        jobInfo.included.push({
            name: companyName,
            $type: 'com.linkedin.voyager.organization.Company'
        });

        // Location - find location info
        const locationSelectors = [
            '.job-details-jobs-unified-top-card__bullet',
            '.jobs-unified-top-card__bullet',
            '.job-details-jobs-unified-top-card__primary-description-container span',
            '[data-test-id="job-details-location"]'
        ];
        
        let location = 'N/A';
        for (const selector of locationSelectors) {
            const elements = document.querySelectorAll(selector);
            for (const element of elements) {
                const text = element.textContent.trim();
                // Skip if it looks like applicant count or other non-location info
                if (text && !text.includes('applicant') && !text.includes('application') && 
                    !text.includes('view') && text.length > 2) {
                    location = text;
                    // console.log('Found location:', location);
                    break;
                }
            }
            if (location !== 'N/A') break;
        }
        jobInfo.data.formattedLocation = location;

        // Employment type
        const insights = document.querySelectorAll([
            '.job-details-jobs-unified-top-card__job-insight span',
            '.jobs-unified-top-card__job-insight span',
            '.job-details-jobs-unified-top-card__job-insight',
            '.jobs-unified-top-card__job-insight'
        ].join(', '));
        
        let employmentType = 'N/A';
        for (const insight of insights) {
            const text = insight.textContent.trim().toLowerCase();
            if (text.includes('full-time') || text.includes('part-time') || 
                text.includes('contract') || text.includes('internship') ||
                text.includes('freelance') || text.includes('temporary')) {
                employmentType = insight.textContent.trim();
                // console.log('Found employment type:', employmentType);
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
                    // console.log('Found applies:', applies);
                    break;
                }
            }
        }
        jobInfo.data.applies = applies;

        // Description
        const descriptionSelectors = [
            '.job-details-jobs-unified-top-card__job-description',
            '.jobs-description-content__text',
            '.jobs-box__html-content',
            '[data-test-id="job-description"]',
            '.jobs-description__content'
        ];
        
        let description = 'No description available';
        for (const selector of descriptionSelectors) {
            const element = document.querySelector(selector);
            if (element && element.textContent.trim()) {
                description = element.textContent.trim();
                // console.log('Found description length:', description.length);
                break;
            }
        }
        jobInfo.data.description = { text: description };

        // Check for remote work
        const remoteKeywords = ['remote', 'work from home', 'wfh', 'work remotely', 'remote work'];
        const fullText = (document.body.textContent || '').toLowerCase();
        const isRemote = remoteKeywords.some(keyword => fullText.includes(keyword));
        jobInfo.data.workRemoteAllowed = isRemote;
        // console.log('Remote work allowed:', isRemote);

        // Posted date - try to find posting date
        const timeSelectors = [
            'time[datetime]',
            '.job-details-jobs-unified-top-card__posted-date',
            '[data-test-id="posted-date"]'
        ];
        
        for (const selector of timeSelectors) {
            const timeElement = document.querySelector(selector);
            if (timeElement) {
                const datetime = timeElement.getAttribute('datetime') || timeElement.textContent;
                if (datetime) {
                    try {
                        jobInfo.data.listedAt = new Date(datetime).getTime();
                        // console.log('Found posted date:', new Date(datetime));
                        break;
                    } catch (e) {
                        // console.log('Could not parse date:', datetime);
                    }
                }
            }
        }

        // Try to find salary information in the text
        const salaryPatterns = [
            /\$[\d,]+\s*-\s*\$[\d,]+/g,
            /\$[\d,]+k?\s*(?:per|\/)\s*(?:year|month|hour)/gi,
            /[\d,]+k?\s*-\s*[\d,]+k?\s*(?:per|\/)\s*(?:year|month|hour)/gi
        ];
        
        for (const pattern of salaryPatterns) {
            const matches = fullText.match(pattern);
            if (matches && matches.length > 0) {
                // Store first salary match found
                jobInfo.data.salaryText = matches[0];
                // console.log('Found salary info:', matches[0]);
                break;
            }
        }

        // Get current URL for apply link
        jobInfo.data.jobPostingUrl = window.location.href;

        // console.log('Final scraped job info:', jobInfo);
        return jobInfo;
        
    } catch (error) {
        console.error('Error scraping DOM:', error);
        return null;
    }
}

// Main function to get job data
async function getJobData() {
    // console.log('Getting job data...');
    
    const jobId = getCurrentJobId();
    // console.log('Current job ID:', jobId);
    
    let jobData = null;
    
    if (jobId) {
        // Try API first
        // console.log('Attempting API fetch...');
        jobData = await fetchJobDataFromAPI(jobId);
    }
    
    if (!jobData) {
        // Fallback to DOM parsing
        // console.log('API failed or no job ID, trying DOM parsing...');
        jobData = parseJobInfoFromDOM();
    }
    
    if (!jobData) {
        console.error('Failed to get job data from both API and DOM');
        return null;
    }
    
    return jobData;
}

// Listen for messages from popup
if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.onMessage) {
    chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
        // console.log('Received message:', request);
        
        if (request.action === 'getJobData') {
            // console.log('Processing getJobData request...');
            
            getJobData().then(data => {
                // console.log('Sending response:', data);
                sendResponse(data);
            }).catch(error => {
                console.error('Error getting job data:', error);
                sendResponse(null);
            });
            
            return true; // Indicates we will send a response asynchronously
        }
        
        return false;
    });
}

// Utility function to wait for page to be ready
function waitForPageReady() {
    return new Promise((resolve) => {
        if (document.readyState === 'complete') {
            resolve();
            return;
        }
        
        const checkReady = () => {
            if (document.readyState === 'complete') {
                resolve();
            } else {
                setTimeout(checkReady, 100);
            }
        };
        
        checkReady();
    });
}

// Auto-inject job data overlay (optional feature - commented out by default)
function createJobInfoOverlay(jobData) {
    if (!jobData || document.getElementById('linkedin-job-overlay')) return;
    
    const job = jobData.data || jobData;
    const company = jobData.included?.find(item => 
        item.$type === 'com.linkedin.voyager.organization.Company' || 
        item.name
    );
    
    let salaryInfo = job.salaryText || 'Not specified';
    if (job.salaryInsights?.compensationBreakdown?.[0]) {
        const salary = job.salaryInsights.compensationBreakdown[0];
        const currency = salary.currencyCode || 'USD';
        const period = salary.payPeriod?.toLowerCase() || 'yearly';
        salaryInfo = `${currency} ${salary.minSalary?.toLocaleString()} - ${salary.maxSalary?.toLocaleString()} per ${period}`;
    }
    
    const overlay = document.createElement('div');
    overlay.id = 'linkedin-job-overlay';
    overlay.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        width: 320px;
        background: white;
        border: 2px solid #0a66c2;
        border-radius: 12px;
        padding: 16px;
        box-shadow: 0 8px 24px rgba(0,0,0,0.15);
        z-index: 9999;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        font-size: 14px;
        line-height: 1.4;
        max-height: 80vh;
        overflow-y: auto;
    `;
    
    overlay.innerHTML = `
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; padding-bottom: 12px; border-bottom: 1px solid #eee;">
            <h3 style="margin: 0; color: #0a66c2; font-size: 16px; font-weight: 600;">✨ Quick Info</h3>
            <button onclick="this.parentElement.parentElement.remove()" style="border: none; background: none; font-size: 20px; cursor: pointer; color: #666; padding: 4px; border-radius: 4px;" onmouseover="this.style.background='#f0f0f0'" onmouseout="this.style.background='none'">&times;</button>
        </div>
        <div style="margin-bottom: 8px;"><strong>📍 Location:</strong> ${job.formattedLocation || job.location || 'N/A'}</div>
        <div style="margin-bottom: 8px;"><strong>🏢 Company:</strong> ${company?.name || job.companyName || 'N/A'}</div>
        <div style="margin-bottom: 8px;"><strong>💼 Type:</strong> ${job.formattedEmploymentStatus || job.employmentType || 'N/A'}</div>
        <div style="margin-bottom: 8px;"><strong>💰 Salary:</strong> ${salaryInfo}</div>
        <div style="margin-bottom: 8px;"><strong>📊 Applications:</strong> ${(job.applies || 0).toLocaleString()}</div>
        <div style="margin-bottom: 8px;"><strong>👀 Views:</strong> ${(job.views || 0).toLocaleString()}</div>
        ${job.workRemoteAllowed ? '<div style="background: linear-gradient(45deg, #10b981, #059669); color: white; padding: 6px 12px; border-radius: 16px; text-align: center; font-size: 12px; margin-top: 12px; font-weight: 500;">🌍 Remote Work Available</div>' : ''}
    `;
    
    document.body.appendChild(overlay);
    // console.log('Job info overlay created');
}

// Initialize when page loads
(async function initialize() {
    await waitForPageReady();
    // console.log('LinkedIn Job Vision content script initialized and ready');
    
    // Optional: Auto-show overlay after page loads (uncomment if desired)
    /*
    setTimeout(async () => {
        if (getCurrentJobId()) {
            const jobData = await getJobData();
            if (jobData) {
                createJobInfoOverlay(jobData);
            }
        }
    }, 3000);
    */
})();

// Export functions for testing (if needed)
if (typeof window !== 'undefined') {
    window.linkedinJobVision = {
        getJobData,
        getCurrentJobId,
        parseJobInfoFromDOM,
        fetchJobDataFromAPI
    };
}