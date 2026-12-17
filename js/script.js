// Handle hash without browser auto-scroll: capture initial hash and remove it.
const INITIAL_HASH = window.location.hash || '';
if (INITIAL_HASH) {
    history.replaceState(null, '', window.location.pathname + window.location.search);
}

// Prevent the browser from restoring an old scroll position
if ('scrollRestoration' in history) {
    try {
        history.scrollRestoration = 'manual';
    } catch (e) {
        // ignore
    }
}

// Language switching functionality
const ABOUT_FALLBACK = {
    "en": [
        "I’m a Game & Narrative Designer focused on creating immersive interactive experiences where storytelling, gameplay mechanics, and player agency work together. My work spans narrative systems, branching storytelling, worldbuilding, character development, writing, gameplay and puzzle design, as well as creative direction and team leadership.",
        "I currently lead the design team at Selene Games and direct Smara Bloom, an independent visual novel developed by a multidisciplinary team. These projects allow me to bring narrative and gameplay together while collaborating across disciplines and shaping a cohesive creative vision.",
        "My passion for video games comes from their ability to make us feel, question, and experience stories through our own decisions. I’m particularly drawn to experiences where mechanics and emotion reinforce one another, and I’m open to professional opportunities and creative collaborations in game development."
    ],
    "es": [
        "Soy Game & Narrative Designer, enfocado en crear experiencias interactivas inmersivas donde la narrativa, las mecánicas y las decisiones del jugador trabajan en conjunto. Mi trabajo abarca sistemas narrativos, narrativa ramificada, construcción de mundos, desarrollo de personajes, escritura, diseño de gameplay y puzles, así como dirección creativa y liderazgo de equipos.",
        "Actualmente lidero el equipo de diseño de Selene Games y dirijo Smara Bloom, una novela visual independiente desarrollada por un equipo multidisciplinar. Estos proyectos me permiten integrar narrativa y gameplay, colaborar entre disciplinas y dar forma a una visión creativa coherente.",
        "Mi pasión por los videojuegos nace de su capacidad para hacernos sentir, cuestionar y experimentar historias a través de nuestras propias decisiones. Me interesan especialmente las experiencias en las que las mecánicas y la emoción se refuerzan mutuamente, y estoy abierto a oportunidades profesionales y colaboraciones creativas en el desarrollo de videojuegos."
    ]
};

class LanguageManager {
    constructor() {
        this.currentLang = 'en';
        this.projectDataCache = {};
        this.aboutContent = null;
        this.init();
    }

    init() {
        this.bindEvents();
        this.setLanguage('en');
    }

    bindEvents() {
        const langButtons = document.querySelectorAll('.lang-btn');
        langButtons.forEach(btn => {
            btn.addEventListener('click', (e) => {
                const lang = e.target.id.split('-')[1];
                this.setLanguage(lang);
            });
        });
    }

    setLanguage(lang) {
        this.currentLang = lang;
        
        // Update active button
        document.querySelectorAll('.lang-btn').forEach(btn => {
            btn.classList.remove('active');
            if (btn.id === `lang-${lang}`) {
                btn.classList.add('active');
            }
        });

        // Update text content
        const elements = document.querySelectorAll('[data-en][data-es]');
        elements.forEach(element => {
            const text = element.getAttribute(`data-${lang}`);
            if (text) {
                element.textContent = text;
            }
        });

        // Load external content
        this.loadExternalContent(lang);

        // Store preference
        localStorage.setItem('preferred-language', lang);

        // Update section indicator (mobile subtitle)
        if (window.navigationManager && typeof window.navigationManager.updateSectionIndicator === 'function') {
            window.navigationManager.updateSectionIndicator();
        }
    }

    async loadExternalContent(lang) {
        try {
            await this.populateAboutSection(lang);
            await this.populateProjectCards(lang);
        } catch (error) {
            console.warn('Failed to load external content:', error);
            this.applyAboutFallback(lang);
        }
    }
    async getProjectData(projectId) {
        if (this.projectDataCache[projectId]) {
            return this.projectDataCache[projectId];
        }

        try {
            const cacheBust = `v=${Date.now()}`;
            const response = await fetch(`content/${projectId}.json?${cacheBust}`, { cache: 'no-store' });
            if (response.ok) {
                const data = await response.json();
                this.projectDataCache[projectId] = data;
                return data;
            }
        } catch (error) {
            console.warn(`Failed to load content for project ${projectId}:`, error);
        }

        return null;
    }

    async populateProjectCards(lang) {
        const projectCards = document.querySelectorAll('.project-card[data-project]');

        for (const card of projectCards) {
            const projectId = card.getAttribute('data-project');
            const projectInfo = await this.getProjectData(projectId);

            if (!projectInfo) continue;

            const titleElement = card.querySelector('.project-title');
            const genreElement = card.querySelector('.project-genre');
            const descriptionElement = card.querySelector('.project-description');

            if (titleElement && projectInfo.title?.[lang]) {
                titleElement.textContent = projectInfo.title[lang];
            }
            if (genreElement && projectInfo.genre?.[lang]) {
                genreElement.textContent = projectInfo.genre[lang];
            }
            if (descriptionElement && projectInfo.description?.[lang]) {
                descriptionElement.textContent = projectInfo.description[lang];
            }

            // Collab-specific fields
            const studioElement = card.querySelector('.project-studio');
            const roleElement = card.querySelector('.project-role');
            if (studioElement) {
                if (projectInfo.studio?.[lang]) {
                    studioElement.textContent = projectInfo.studio[lang];
                } else {
                    studioElement.style.display = 'none';
                }
            }
            if (roleElement) {
                if (projectInfo.role?.[lang]) {
                    roleElement.textContent = projectInfo.role[lang];
                } else {
                    roleElement.style.display = 'none';
                }
            }

            // Collab trailer & download links
            const trailerLink = card.querySelector('.collab-trailer-link');
            const downloadLink = card.querySelector('.collab-download-link');
            if (trailerLink) {
                if (projectInfo.trailer && /^https?:\/\//i.test(projectInfo.trailer)) {
                    trailerLink.href = projectInfo.trailer;
                } else {
                    trailerLink.style.display = 'none';
                }
            }
            if (downloadLink) {
                if (projectInfo.download && /^https?:\/\//i.test(projectInfo.download)) {
                    downloadLink.href = projectInfo.download;
                } else {
                    downloadLink.style.display = 'none';
                }
                const labelSpan = downloadLink.querySelector('span');
                if (labelSpan && projectInfo.download_label?.[lang]) {
                    labelSpan.textContent = projectInfo.download_label[lang];
                }
            }
            const websiteLink = card.querySelector('.collab-website-link');
            if (websiteLink) {
                if (projectInfo.website && /^https?:\/\//i.test(projectInfo.website)) {
                    websiteLink.href = projectInfo.website;
                } else {
                    websiteLink.style.display = 'none';
                }
            }

            card.querySelectorAll('[data-project-url]').forEach(anchor => {
                const url = projectInfo[anchor.dataset.projectUrl];
                if (typeof url === 'string' && /^https?:\/\//i.test(url)) {
                    anchor.href = url;
                    anchor.hidden = false;
                } else {
                    anchor.hidden = true;
                }
            });

            // Update overlay links if provided in JSON
            const linkEn = projectInfo.link?.en || '';
            const linkEs = projectInfo.link?.es || '';
            const enAnchor = card.querySelector('.project-overlay .project-link.en-link');
            const esAnchor = card.querySelector('.project-overlay .project-link.es-link');
            const singleAnchor = card.querySelector('.project-overlay .project-link:not(.en-link):not(.es-link)');

            if (enAnchor || esAnchor) {
                if (enAnchor && (linkEn || linkEs)) {
                    enAnchor.href = linkEn || linkEs;
                }
                if (esAnchor && (linkEs || linkEn)) {
                    esAnchor.href = linkEs || linkEn;
                }
            } else if (singleAnchor) {
                if (linkEn || linkEs) {
                    singleAnchor.href = linkEn || linkEs;
                }
            }
        }
    }

    async populateAboutSection(lang) {
        if (!this.aboutContent) {
            try {
                const cacheBust = `v=${Date.now()}`;
                const aboutResponse = await fetch(`content/about.json?${cacheBust}`, { cache: 'no-store' });
                if (aboutResponse.ok) {
                    this.aboutContent = await aboutResponse.json();
                }
            } catch (error) {
                console.warn('Failed to load about content:', error);
            }
        }

        const paragraphs = this.aboutContent?.paragraphs?.[lang];
        if (paragraphs && paragraphs.length) {
            this.setAboutParagraphs(paragraphs);
        } else {
            this.applyAboutFallback(lang);
        }
    }

    setAboutParagraphs(paragraphs = []) {
        const container = document.querySelector('.about-text-container');
        if (!container) return;
        container.replaceChildren(...paragraphs.map((paragraph, index) => {
            const element = document.createElement('p');
            element.className = 'about-text';
            element.id = 'about-paragraph-' + (index + 1);
            element.textContent = paragraph;
            return element;
        }));
    }

    applyAboutFallback(lang) {
        const fallbackParagraphs = ABOUT_FALLBACK[lang];
        if (fallbackParagraphs) {
            this.setAboutParagraphs(fallbackParagraphs);
        }
    }
}

// Tab-based navigation manager
class NavigationManager {
    constructor() {
        this.currentSection = 'games';
        this.init();
    }

    init() {
        this.bindEvents();
        this.setupIntersectionObserver();
        // Set initial active section
        this.switchToSection('games');
    }

    bindEvents() {
        const navTabs = document.querySelectorAll('.nav-tab');
        navTabs.forEach(tab => {
            tab.addEventListener('click', (e) => {
                e.preventDefault();
                const section = tab.getAttribute('data-section');
                this.switchToSection(section);
            });
        });
    }

    switchToSection(sectionId) {
        if (!document.getElementById(sectionId) || !Array.from(document.querySelectorAll('.nav-tab')).some(tab => tab.dataset.section === sectionId)) return;
        // Remove active class from all tabs and sections
        document.querySelectorAll('.nav-tab').forEach(tab => {
            tab.classList.remove('active');
        });
        document.querySelectorAll('.section').forEach(section => {
            section.classList.remove('active');
        });

        // Add active class to current tab and section
        const activeTab = Array.from(document.querySelectorAll('.nav-tab')).find(tab => tab.dataset.section === sectionId);
        const activeSection = document.getElementById(sectionId);

        if (activeTab && activeSection) {
            activeTab.classList.add('active');
            activeSection.classList.add('active');
            this.currentSection = sectionId;

            // Animate section content
            this.animateContent(activeSection);

            // Update URL hash
            history.replaceState(null, null, `#${sectionId}`);

            // Update section indicator
            this.updateSectionIndicator();
        }
    }

    updateSectionIndicator() {
        const indicator = document.querySelector('.section-indicator');
        if (!indicator) return;

        const activeTab = document.querySelector('.nav-tab.active');
        if (activeTab) {
            indicator.textContent = activeTab.textContent.trim();
        }
    }

    animateContent(section) {
        // All animations are now handled by CSS when .active class is added
        // No JavaScript animation interference
    }

    setupIntersectionObserver() {
        // Intersection observer removed - animations handled by CSS only
    }
}

// Initialize managers
let languageManager;
let navigationManager;

document.addEventListener('DOMContentLoaded', () => {
    languageManager = new LanguageManager();
    navigationManager = new NavigationManager();
    // Expose navigation manager so LanguageManager can update the mobile subtitle
    window.navigationManager = navigationManager;
    const navToggle = document.querySelector('.nav-toggle');
    const navTabs = document.querySelectorAll('.nav-tab');
    const licenseButton = document.querySelector('.license-button');

    if (navToggle) {
        const closeNav = () => {
            document.body.classList.remove('nav-open');
            navToggle.setAttribute('aria-expanded', 'false');
        };

        navToggle.addEventListener('click', () => {
            const isOpen = document.body.classList.toggle('nav-open');
            navToggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
        });

        navTabs.forEach(tab => {
            tab.addEventListener('click', () => {
                if (window.innerWidth <= 768) {
                    closeNav();
                }
            });
        });

        window.addEventListener('resize', () => {
            if (window.innerWidth > 768) {
                closeNav();
            }
        });
    }

    // License tooltip toggle (for mobile and desktop click)
    if (licenseButton) {
        licenseButton.addEventListener('click', (e) => {
            // If click comes from the link inside the tooltip, let it behave normally
            if (e.target.closest('.license-tooltip a')) {
                return;
            }

            e.preventDefault();
            const isOpen = licenseButton.classList.toggle('license-open');
            if (!isOpen) {
                licenseButton.blur();
            }
        });

        // Close tooltip when clicking anywhere outside the button
        document.addEventListener('click', (e) => {
            if (!licenseButton.contains(e.target)) {
                licenseButton.classList.remove('license-open');
            }
        });
    }

    // Load preferred language
    const savedLang = localStorage.getItem('preferred-language') || 'en';
    languageManager.setLanguage(savedLang);

    // Keyboard navigation
    document.addEventListener('keydown', (e) => {
        if (e.ctrlKey || e.metaKey) return;
        
        const tabs = document.querySelectorAll('.nav-tab');
        const currentIndex = Array.from(tabs).findIndex(tab => tab.classList.contains('active'));
        let targetIndex;

        if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
            e.preventDefault();
            targetIndex = currentIndex > 0 ? currentIndex - 1 : tabs.length - 1;
        } else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
            e.preventDefault();
            targetIndex = currentIndex < tabs.length - 1 ? currentIndex + 1 : 0;
        } else if (e.key >= '1' && e.key <= String(Math.min(tabs.length, 9))) {
            e.preventDefault();
            const num = parseInt(e.key) - 1;
            if (num < tabs.length) {
                targetIndex = num;
            }
        }
        
        if (targetIndex !== undefined) {
            tabs[targetIndex].click();
        }
    });

    // No hash navigation here; it is handled on window.load using INITIAL_HASH
});

// Add loading state
window.addEventListener('load', () => {
    // Ensure we start at the very top on first paint
    window.scrollTo(0, 0);
    // And once more after any late layout shifts
    setTimeout(() => window.scrollTo(0, 0), 80);

    document.body.classList.add('fully-loaded');
    
    // Trigger animations for visible elements
    const visibleElements = document.querySelectorAll('.project-card, .about-content, .contact-content');
    visibleElements.forEach((el, index) => {
        setTimeout(() => {
            el.classList.add('fade-in');
        }, index * 100);
    });

    // After layout is stable, if there was an initial hash, navigate to that tab
    if (navigationManager && typeof navigationManager.switchToSection === 'function') {
        if (INITIAL_HASH) {
            const sectionId = INITIAL_HASH.substring(1);
            setTimeout(() => {
                navigationManager.switchToSection(sectionId);
            }, 60);
        } else {
            navigationManager.switchToSection('games');
        }
    }
});

// Fiverr icon hover functionality
document.addEventListener('DOMContentLoaded', () => {
    const fiverrIcons = document.querySelectorAll('.fiverr-icon, .fiverr-contact-icon');
    
    fiverrIcons.forEach(icon => {
        const link = icon.closest('a');
        
        link.addEventListener('mouseenter', () => {
            icon.src = 'icons/fiverr-white.svg';
        });
        
        link.addEventListener('mouseleave', () => {
            icon.src = 'icons/fiverr-black.svg';
        });
    });
});

// Export for potential external use
window.LanguageManager = LanguageManager;
window.NavigationManager = NavigationManager;
