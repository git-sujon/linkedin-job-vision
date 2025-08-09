# 🎯 LinkedIn Job Vision

**AI-powered LinkedIn job insights at your fingertips**

LinkedIn Job Vision is a Chrome extension that extracts and displays comprehensive job information from LinkedIn job postings in a beautiful, easy-to-read format. Get instant insights about salary, skills, application stats, and more without scrolling through lengthy job descriptions.

![Extension Preview](screenshots/preview.png)

## ✨ Features

### 📊 **Comprehensive Job Analysis**
- **Job Details**: Title, company, location, employment type
- **Salary Information**: Extracted from job descriptions and LinkedIn data
- **Application Stats**: Number of applicants, views, and apply rate
- **Skills Detection**: AI-powered extraction of required technical skills
- **Remote Work Indicator**: Automatic detection of remote work opportunities
- **Application Deadline**: Shows expiry dates and expired job warnings

### 🎨 **Modern Interface**
- Beautiful glassmorphism design with gradient backgrounds
- Real-time status updates with animated indicators
- Responsive layout optimized for quick scanning
- Dark mode friendly with high contrast ratios

### 🚀 **Smart Extraction**
- **Dual-Method Approach**: API fetching with DOM scraping fallback
- **Multiple LinkedIn Formats**: Works with all LinkedIn job page variations
- **Real-time Processing**: Live status updates during data extraction
- **Error Handling**: Comprehensive error messages and troubleshooting tips

### 🛠️ **Technical Skills Recognition**
Automatically detects 100+ technical skills including:
- **Languages**: JavaScript, Python, Java, C#, TypeScript, etc.
- **Frameworks**: React, Angular, Vue, Django, Spring, Laravel, etc.
- **Databases**: MySQL, PostgreSQL, MongoDB, Redis, etc.
- **Cloud/DevOps**: AWS, Azure, Docker, Kubernetes, etc.
- **Tools**: Git, Webpack, Jenkins, Jira, Figma, etc.

## 🚀 Installation

### Method 1: Chrome Web Store (Recommended)
1. Visit the [Chrome Web Store page](link-when-published)
2. Click "Add to Chrome"
3. Confirm installation
4. Navigate to any LinkedIn job page and click the extension icon

### Method 2: Developer Mode (Manual Installation)
1. Download or clone this repository
2. Open Chrome and go to `chrome://extensions/`
3. Enable "Developer mode" in the top right
4. Click "Load unpacked" and select the extension folder
5. The extension will appear in your toolbar

## 📖 How to Use

1. **Navigate to LinkedIn**: Go to any LinkedIn job posting page
   - `https://www.linkedin.com/jobs/view/[job-id]`
   - `https://www.linkedin.com/jobs/collections/recommended/?currentJobId=[job-id]`

2. **Open the Extension**: Click the JobVision icon in your Chrome toolbar

3. **View Insights**: The extension will automatically extract and display:
   - Job title and company information
   - Location and employment type
   - Salary information (when available)
   - Required skills and technologies
   - Application statistics
   - Job description summary

4. **Take Action**: Use the "Apply Now" button to go directly to the application page

## 📱 Screenshots

| Feature | Screenshot |
|---------|------------|
| Main Interface | ![Main Interface](screenshots/main-interface.png) |
| Skills Detection | ![Skills Detection](screenshots/skills-detection.png) |
| Application Stats | ![Application Stats](screenshots/application-stats.png) |
| Error Handling | ![Error Handling](screenshots/error-handling.png) |

## 🔧 Technical Details

### Architecture
- **Manifest V3**: Latest Chrome extension API
- **Content Script**: Extracts data from LinkedIn pages
- **Background Script**: Manages API communications
- **Popup Interface**: Displays extracted information

### Data Extraction Methods
1. **LinkedIn API**: Attempts to fetch structured data from LinkedIn's internal APIs
2. **DOM Scraping**: Fallback method using CSS selectors and text parsing
3. **Pattern Recognition**: Advanced regex patterns for salary and skill extraction

### Browser Compatibility
- ✅ Chrome 88+
- ✅ Edge 88+ (Chromium-based)
- ✅ Brave Browser
- ⚠️ Firefox (planned for future release)

## 🛠️ Development

### Prerequisites
- Node.js 16+ (for development tools)
- Chrome Browser
- Basic knowledge of JavaScript/HTML/CSS

### Setup
```bash
git clone https://github.com/yourusername/linkedin-job-vision.git
cd linkedin-job-vision
npm install  # if using build tools
```

### File Structure
```
linkedin-job-vision/
├── manifest.json          # Extension configuration
├── popup.html             # Main interface
├── popup.js              # Popup logic and UI handling
├── content.js            # LinkedIn page content extraction
├── icons/                # Extension icons (16px, 32px, 48px, 128px)
├── screenshots/          # Documentation images
└── README.md            # This file
```

### Testing
1. Load the extension in developer mode
2. Navigate to various LinkedIn job pages
3. Test the extraction on different job formats
4. Check console logs for debugging information

## 🐛 Troubleshooting

### Common Issues

**"Could not extract job ID from URL"**
- Ensure you're on a specific job page, not the job search results
- Look for URLs containing `/jobs/view/` or `currentJobId=`

**"Could not fetch job data"**
- Make sure you're logged into LinkedIn
- Try refreshing the LinkedIn page
- Check if LinkedIn has updated their page structure

**Extension doesn't appear**
- Verify the extension is enabled in `chrome://extensions/`
- Try reloading the extension or restarting Chrome
- Check if you're on a supported LinkedIn URL

**No skills detected**
- This is normal for some job postings
- The extension looks for 100+ common technical skills
- Skills must be explicitly mentioned in the job description

### Debug Mode
1. Right-click on the extension popup
2. Select "Inspect" to open developer tools
3. Check the console for detailed error messages
4. Report issues with console logs included

## 🤝 Contributing

We welcome contributions! Please see our contributing guidelines:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

### Development Guidelines
- Follow ES6+ JavaScript standards
- Use semantic HTML and accessible CSS
- Test on multiple LinkedIn page formats
- Update documentation for new features

## 📄 Privacy Policy

LinkedIn Job Vision:
- **Does NOT collect personal data**
- **Does NOT store job information**
- **Does NOT track user behavior**
- **Only accesses public LinkedIn job postings**
- **Works entirely locally in your browser**

All data extraction happens locally in your browser. No information is sent to external servers.

## 📜 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🎯 Roadmap

### Version 2.0 (Planned)
- [ ] Firefox support
- [ ] Salary comparison with market data
- [ ] Job recommendation engine
- [ ] Export to CSV/PDF functionality
- [ ] Integration with job tracking tools

### Version 1.1 (In Development)
- [ ] Enhanced skill detection
- [ ] Company information and reviews
- [ ] Job posting age and freshness indicators
- [ ] Improved error handling and user feedback

## 📞 Support

- **Issues**: [GitHub Issues](https://github.com/yourusername/linkedin-job-vision/issues)
- **Email**: support@jobvision-extension.com
- **Documentation**: [Wiki](https://github.com/yourusername/linkedin-job-vision/wiki)

## 🌟 Acknowledgments

- Icons provided by [Lucide Icons](https://lucide.dev/)
- UI inspiration from modern design systems
- Special thanks to the open-source community

---

**⭐ If you find this extension helpful, please consider giving it a star on GitHub and leaving a review on the Chrome Web Store!**

Made with ❤️ for the developer community