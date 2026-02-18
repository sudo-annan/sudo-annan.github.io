// ==========================================
// Data-Driven Projects Page
// ==========================================

document.addEventListener('DOMContentLoaded', () => {
    // Load project data and initialize
    loadProjectData();
});

// ==========================================
// Load Project Data from JSON
// ==========================================
async function loadProjectData() {
    try {
        const response = await fetch('../data/projects-data.json');
        const data = await response.json();
        
        // Store data globally
        window.projectsData = data;
        
        // Generate all sections with their grids
        generateCybersecuritySection(data.cybersecurity);
        generateSoftwareSection(data.software);
        generateResearchSection(data.research);
        
        // Wrap each section's grid in a carousel for "All Work" view
        createSectionCarousels();
        
        // Initialize modals
        initializeModals();
        
        // Initialize filters
        initializeFilters();
        
        // Initialize scroll animations
        initializeScrollAnimations();
        
    } catch (error) {
        console.error('Error loading project data:', error);
    }
}

// ==========================================
// Generate Cybersecurity Section
// ==========================================
function generateCybersecuritySection(projects) {
    const container = document.querySelector('.projects-section[data-category="security"] .projects-grid');
    if (!container) return;
    
    container.innerHTML = projects.map(project => createProjectCard(project)).join('');
    
    // Add modals to page
    const modalsContainer = document.querySelector('body');
    projects.forEach(project => {
        modalsContainer.insertAdjacentHTML('beforeend', createProjectModal(project));
    });
}

// ==========================================
// Generate Software Section
// ==========================================
function generateSoftwareSection(projects) {
    const container = document.querySelector('.projects-section[data-category="software"] .projects-grid');
    if (!container) return;
    
    container.innerHTML = projects.map(project => createProjectCard(project)).join('');
    
    // Add modals to page
    const modalsContainer = document.querySelector('body');
    projects.forEach(project => {
        modalsContainer.insertAdjacentHTML('beforeend', createProjectModal(project));
    });
}

// ==========================================
// Generate Research Section
// ==========================================
function generateResearchSection(publications) {
    const container = document.querySelector('.projects-section[data-category="research"] .publications-grid');
    if (!container) return;
    
    container.innerHTML = publications.map(pub => createPublicationCard(pub)).join('');
    
    // Add modals to page
    const modalsContainer = document.querySelector('body');
    publications.forEach(pub => {
        modalsContainer.insertAdjacentHTML('beforeend', createPublicationModal(pub));
    });
}

// ==========================================
// Create Section Carousels for "All Work" View
// ==========================================
function createSectionCarousels() {
    const sections = document.querySelectorAll('.projects-section');
    
    sections.forEach(section => {
        const grid = section.querySelector('.projects-grid, .publications-grid');
        if (!grid) return;
        
        // Create carousel wrapper
        const carouselWrapper = document.createElement('div');
        carouselWrapper.className = 'section-carousel';
        // Show carousel by default since "All Work" tab is active on load
        carouselWrapper.style.display = 'block';
        
        // Create carousel controls
        const prevBtn = document.createElement('button');
        prevBtn.className = 'carousel-nav prev';
        prevBtn.innerHTML = `
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <polyline points="15 18 9 12 15 6"></polyline>
            </svg>
        `;
        
        const nextBtn = document.createElement('button');
        nextBtn.className = 'carousel-nav next';
        nextBtn.innerHTML = `
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <polyline points="9 18 15 12 9 6"></polyline>
            </svg>
        `;
        
        // Create carousel track
        const track = document.createElement('div');
        track.className = 'carousel-track';
        
        // Move all cards from grid to carousel track
        const cards = Array.from(grid.children);
        cards.forEach(card => {
            track.appendChild(card.cloneNode(true));
        });
        
        // Assemble carousel
        carouselWrapper.appendChild(prevBtn);
        carouselWrapper.appendChild(nextBtn);
        carouselWrapper.appendChild(track);
        
        // Insert carousel after grid
        grid.parentNode.insertBefore(carouselWrapper, grid.nextSibling);
        
        // Hide grid by default (show carousel for "All Work")
        grid.style.display = 'none';
        
        // Initialize carousel functionality
        initializeSectionCarousel(carouselWrapper, prevBtn, nextBtn, track);
    });
}

// ==========================================
// Initialize Individual Section Carousel
// ==========================================
function initializeSectionCarousel(wrapper, prevBtn, nextBtn, track) {
    let currentIndex = 0;
    const cards = Array.from(track.children);
    const totalCards = cards.length;
    const cardsPerView = 3;
    const maxIndex = Math.max(0, totalCards - cardsPerView);
    
    function updateCarousel() {
        // Get card width and gap
        if (cards.length === 0) return;
        
        const firstCard = cards[0];
        const cardWidth = firstCard.offsetWidth;
        const gap = 32; // var(--spacing-lg)
        
        // Calculate offset
        const offset = -(currentIndex * (cardWidth + gap));
        track.style.transform = `translateX(${offset}px)`;
        
        // Update button states
        prevBtn.disabled = currentIndex === 0;
        nextBtn.disabled = currentIndex >= maxIndex;
    }
    
    // Previous button
    prevBtn.addEventListener('click', () => {
        if (currentIndex > 0) {
            currentIndex--;
            updateCarousel();
        }
    });
    
    // Next button
    nextBtn.addEventListener('click', () => {
        if (currentIndex < maxIndex) {
            currentIndex++;
            updateCarousel();
        }
    });
    
    // Update on window resize
    let resizeTimeout;
    window.addEventListener('resize', () => {
        clearTimeout(resizeTimeout);
        resizeTimeout = setTimeout(() => {
            updateCarousel();
        }, 250);
    });
    
    // Initial update
    updateCarousel();
}

// ==========================================
// Create Project Card HTML
// ==========================================
function createProjectCard(project) {
    const techTags = project.techShort.map(tech => 
        `<span class="tech-tag">${tech}</span>`
    ).join('');
    
    const githubIcon = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22"></path>
    </svg>`;
    
    return `
        <div class="project-card-detailed" data-category="${project.type.toLowerCase().includes('cyber') ? 'security' : 'software'}">
            <div class="project-header">
                <div class="project-meta">
                    <span class="project-type">${project.type}</span>
                    <span class="project-status">${project.status}</span>
                </div>
                <h3 class="project-title">${project.title}</h3>
                <p class="project-tagline">${project.tagline}</p>
            </div>

            <div class="project-body">
                <p class="project-description-compact">
                    ${project.descriptionShort}
                </p>
                
                <button class="read-more-btn" data-modal="${project.id}-modal">Read More</button>
                
                <div class="project-tech-compact">
                    ${techTags}
                </div>
            </div>

            <div class="project-footer">
                <a href="${project.links.github}" target="_blank" class="project-link">
                    ${githubIcon}
                    View on GitHub
                </a>
            </div>
        </div>
    `;
}

// ==========================================
// Create Project Modal HTML
// ==========================================
function createProjectModal(project) {
    const featuresList = project.features.map(feature => 
        `<li>${feature}</li>`
    ).join('');
    
    const techKeywords = project.technologies.map(tech => 
        `<span class="keyword">${tech}</span>`
    ).join('');
    
    return `
        <div id="${project.id}-modal" class="project-modal">
            <div class="modal-content">
                <button class="modal-close">&times;</button>
                <div class="modal-header">
                    <span class="project-type">${project.type}</span>
                    <h2>${project.title}</h2>
                    <p class="project-tagline">${project.tagline}</p>
                </div>
                
                <div class="modal-body">
                    <h3>Overview</h3>
                    <p>${project.descriptionFull}</p>
                    
                    <h3>Key Features</h3>
                    <ul>${featuresList}</ul>
                    
                    <h3>Technologies</h3>
                    <div class="modal-keywords">
                        ${techKeywords}
                    </div>
                </div>
                
                <div class="modal-footer">
                    <a href="${project.links.github}" target="_blank" class="btn btn-primary">View on GitHub</a>
                </div>
            </div>
        </div>
    `;
}

// ==========================================
// Create Publication Card HTML
// ==========================================
function createPublicationCard(pub) {
    const techTags = pub.techShort.map(tech => 
        `<span class="keyword">${tech}</span>`
    ).join('');
    
    const awardBadge = pub.award ? `<p class="publication-award">${pub.award}</p>` : '';
    const featuredClass = pub.id === 'dissertation' ? 'featured-research' : '';
    
    const documentIcon = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
        <polyline points="14 2 14 8 20 8"></polyline>
    </svg>`;
    
    return `
        <div class="publication-card ${featuredClass}" data-category="research">
            <div class="publication-header">
                <span class="publication-type">${pub.type}</span>
                <h3 class="publication-title">${pub.title}</h3>
                <p class="publication-meta">${pub.meta}</p>
                ${awardBadge}
            </div>

            <div class="publication-body">
                <p class="publication-abstract-compact">
                    ${pub.descriptionShort}
                </p>
                
                <button class="read-more-btn" data-modal="${pub.id}-modal">Read More</button>
                
                <div class="publication-keywords-compact">
                    ${techTags}
                </div>
            </div>

            <div class="publication-footer">
                ${Object.entries(pub.links).map(([key, url]) => {
                    const label = key === 'blog' ? 'Read Full Research Blog' : 
                                  key === 'paper' ? 'Read Paper' : 
                                  'Code Repository';
                    return `<a href="${url}" ${url !== '#' ? 'target="_blank"' : ''} class="publication-link">
                        ${documentIcon}
                        ${label}
                    </a>`;
                }).join('')}
            </div>
        </div>
    `;
}

// ==========================================
// Create Publication Modal HTML
// ==========================================
function createPublicationModal(pub) {
    const achievementsList = pub.achievements.map(achievement => 
        `<li>${achievement}</li>`
    ).join('');
    
    const techKeywords = pub.technologies.map(tech => 
        `<span class="keyword">${tech}</span>`
    ).join('');
    
    const awardBadge = pub.award ? `<p class="publication-award">${pub.award}</p>` : '';
    const impactSection = pub.impact ? `
        <h3>Impact</h3>
        <p>${pub.impact}</p>
    ` : '';
    
    const subtitle = pub.subtitle ? `<p class="modal-subtitle">${pub.subtitle}</p>` : '';
    
    return `
        <div id="${pub.id}-modal" class="project-modal">
            <div class="modal-content">
                <button class="modal-close">&times;</button>
                <div class="modal-header">
                    <span class="publication-type">${pub.type}</span>
                    <h2>${pub.title}</h2>
                    ${subtitle}
                    <p class="publication-meta">${pub.meta}</p>
                    ${awardBadge}
                </div>
                
                <div class="modal-body">
                    <h3>Abstract</h3>
                    <p>${pub.descriptionFull}</p>
                    
                    <h3>Key ${pub.publicationType === 'dissertation' ? 'Achievements' : 'Contributions'}</h3>
                    <ul>${achievementsList}</ul>
                    
                    <h3>Technologies & Tools</h3>
                    <div class="modal-keywords">
                        ${techKeywords}
                    </div>
                    
                    ${impactSection}
                </div>
                
                <div class="modal-footer">
                    ${Object.entries(pub.links).map(([key, url]) => {
                        const label = key === 'blog' ? 'Read Full Research Blog' : 
                                      key === 'paper' ? 'Read Paper' : 
                                      'Code Repository';
                        const btnClass = key === 'blog' || key === 'paper' ? 'btn-primary' : 'btn-secondary';
                        return `<a href="${url}" ${url !== '#' ? 'target="_blank"' : ''} class="btn ${btnClass}">${label}</a>`;
                    }).join('')}
                </div>
            </div>
        </div>
    `;
}

// ==========================================
// Initialize Modal Functionality
// ==========================================
function initializeModals() {
    const readMoreButtons = document.querySelectorAll('.read-more-btn');
    const modals = document.querySelectorAll('.project-modal');
    const modalCloses = document.querySelectorAll('.modal-close');

    // Open modal
    readMoreButtons.forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            const modalId = btn.getAttribute('data-modal');
            const modal = document.getElementById(modalId);
            if (modal) {
                modal.classList.add('active');
                document.body.style.overflow = 'hidden';
            }
        });
    });

    // Close modal
    modalCloses.forEach(closeBtn => {
        closeBtn.addEventListener('click', () => {
            closeBtn.closest('.project-modal').classList.remove('active');
            document.body.style.overflow = 'auto';
        });
    });

    // Close modal on background click
    modals.forEach(modal => {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.classList.remove('active');
                document.body.style.overflow = 'auto';
            }
        });
    });

    // Close modal on Escape key
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            modals.forEach(modal => {
                modal.classList.remove('active');
            });
            document.body.style.overflow = 'auto';
        }
    });
}

// ==========================================
// Initialize Filter Functionality
// ==========================================
function initializeFilters() {
    const filterTabs = document.querySelectorAll('.filter-tab');
    const projectSections = document.querySelectorAll('.projects-section');

    filterTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            const filter = tab.getAttribute('data-filter');
            
            // Update active tab
            filterTabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            
            if (filter === 'all') {
                // Show all sections with carousels
                projectSections.forEach(section => {
                    section.style.display = 'block';
                    
                    // Show carousel, hide grid
                    const carousel = section.querySelector('.section-carousel');
                    const grid = section.querySelector('.projects-grid, .publications-grid');
                    
                    if (carousel) carousel.style.display = 'block';
                    if (grid) grid.style.display = 'none';
                });
            } else {
                // Show only matching section with grid
                projectSections.forEach(section => {
                    const category = section.getAttribute('data-category');
                    
                    if (category === filter) {
                        section.style.display = 'block';
                        
                        // Hide carousel, show grid
                        const carousel = section.querySelector('.section-carousel');
                        const grid = section.querySelector('.projects-grid, .publications-grid');
                        
                        if (carousel) carousel.style.display = 'none';
                        if (grid) grid.style.display = 'grid';
                        
                        // Scroll to section
                        setTimeout(() => {
                            section.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        }, 100);
                        
                        // Animate cards
                        setTimeout(() => {
                            const cards = grid.querySelectorAll('.project-card-detailed, .publication-card');
                            cards.forEach((card, index) => {
                                card.style.opacity = '0';
                                card.style.transform = 'translateY(20px)';
                                setTimeout(() => {
                                    card.style.transition = 'opacity 0.5s ease, transform 0.5s ease';
                                    card.style.opacity = '1';
                                    card.style.transform = 'translateY(0)';
                                }, index * 100);
                            });
                        }, 50);
                    } else {
                        section.style.display = 'none';
                    }
                });
            }
        });
    });
}

// ==========================================
// Initialize Scroll Animations
// ==========================================
function initializeScrollAnimations() {
    const fadeElements = document.querySelectorAll('.projects-section, .cta-section');
    const fadeObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.style.opacity = '1';
                entry.target.style.transform = 'translateY(0)';
            }
        });
    }, {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    });

    fadeElements.forEach(element => {
        element.style.opacity = '0';
        element.style.transform = 'translateY(30px)';
        element.style.transition = 'opacity 0.8s ease, transform 0.8s ease';
        fadeObserver.observe(element);
    });
}
