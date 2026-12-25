/**
 * Filomena Propaganda - Minimalista
 * JavaScript Interatividade
 */

function initAll() {
    // Mobile Menu
    initMobileMenu();

    // Scroll Animations
    initScrollAnimations();
    
    // Parallax Effects
    initParallax();

    // Hero Showcase Cycle Animation (com pausa inteligente no hover)
    initHeroShowcaseCycle();

    // Counter Animation
    initCounters();

    // Anti-spam + campos limpos no RD (antes do handler de envio)
    initFormGuard();

    // Form Handler
    initForm();

    // Smooth Scroll
    initSmoothScroll();

    // Sticky Stacking Cards
    initStickyStackCards();

    // 3D Process Cards
    init3dProcessCards();
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAll);
} else {
    initAll();
}
document.addEventListener('astro:page-load', initAll);

// ==========================================
// MOBILE MENU
// ==========================================
function initMobileMenu() {
    const toggle = document.getElementById('menu-toggle');
    const menu = document.getElementById('nav-menu');

    if (!toggle || toggle.dataset.initialized === 'true') return;
    toggle.dataset.initialized = 'true';

    toggle.addEventListener('click', (e) => {
        e.stopPropagation();
        menu?.classList.toggle('show');
        toggle.classList.toggle('active');
    });

    // Close menu on link click
    menu?.querySelectorAll('.nav__link').forEach(link => {
        link.addEventListener('click', () => {
            menu.classList.remove('show');
            toggle.classList.remove('active');
        });
    });

    // Close menu on click outside
    document.addEventListener('click', (e) => {
        if (menu?.classList.contains('show') && !menu.contains(e.target) && !toggle.contains(e.target)) {
            menu.classList.remove('show');
            toggle.classList.remove('active');
        }
    });
}

// ==========================================
// SCROLL ANIMATIONS
// ==========================================
function initScrollAnimations() {
    const elements = document.querySelectorAll('.fade-in');

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');
            }
        });
    }, {
        threshold: 0,
        rootMargin: '200px 0px 500px 0px'
    });

    elements.forEach(el => observer.observe(el));
}

// ==========================================
// PARALLAX ANIMATION
// ==========================================
function initParallax() {
    const parallaxElements = document.querySelectorAll('.parallax-text-bg');
    if (!parallaxElements.length) return;

    window.addEventListener('scroll', () => {
        const scrolled = window.scrollY;
        
        // Usar requestAnimationFrame para animação ultra-suave
        window.requestAnimationFrame(() => {
            parallaxElements.forEach(el => {
                const speed = parseFloat(el.getAttribute('data-speed')) || 0.2;
                const xPos = -(scrolled * speed);
                el.style.transform = `translateY(-50%) translateX(${xPos}px)`;
            });
        });
    }, { passive: true }); // passive: true melhora performance do scroll
}

// ==========================================
// COUNTER ANIMATION
// ==========================================
function initCounters() {
    const counters = document.querySelectorAll('[data-count]');

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                animateCounter(entry.target);
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.5 });

    counters.forEach(counter => observer.observe(counter));
}

function animateCounter(element) {
    const target = parseInt(element.dataset.count);
    const duration = 2000;
    const start = performance.now();

    function update(currentTime) {
        const elapsed = currentTime - start;
        const progress = Math.min(elapsed / duration, 1);

        // Easing
        const eased = 1 - Math.pow(1 - progress, 3);
        const current = Math.floor(eased * target);

        element.textContent = current.toLocaleString('pt-BR');

        if (progress < 1) {
            requestAnimationFrame(update);
        }
    }

    requestAnimationFrame(update);
}

// ==========================================
// FORM GUARD (anti-spam + RD Station limpo)
// ==========================================
// O script do RD Station lê o formulário no clique do botão, antes do nosso
// handler, e só envia se form.checkValidity() for true. Por isso:
// 1. Campos internos do Web3Forms perdem o `name` (o RD ignora campo sem nome)
//    e voltam para o envio pelo evento `formdata`.
// 2. Robô e golpe deixam o formulário inválido: o RD não recebe nada e o
//    navegador não dispara o submit.
const FORM_MIN_FILL_MS = 3000;
const SPAM_MESSAGE_PATTERN = /business (manager|portfolio|suite)|view[- ]only access|meta ads setup|management fees|vilarisarchive/i;
const W3F_FIELDS = ['access_key', 'subject', 'from_name'];

function initFormGuard() {
    document.querySelectorAll('form[action*="web3forms"]:not([data-guard])').forEach(form => {
        form.setAttribute('data-guard', 'true');
        form.dataset.guardStart = String(Date.now());

        W3F_FIELDS.forEach(field => {
            const input = form.querySelector(`input[name="${field}"]`);
            if (!input) return;
            input.dataset.w3f = field;
            input.removeAttribute('name');
        });

        const honeypot = form.querySelector('#b_website');
        if (honeypot) honeypot.removeAttribute('name');

        // Devolve os campos internos ao FormData (Web3Forms) e dá rótulo
        // legível à mensagem no e-mail.
        form.addEventListener('formdata', (e) => {
            form.querySelectorAll('[data-w3f]').forEach(input => e.formData.set(input.dataset.w3f, input.value));
            const msg = e.formData.get('cf_mensagem');
            if (msg !== null) {
                e.formData.delete('cf_mensagem');
                e.formData.set('Mensagem', msg);
            }
            Object.entries(window.filomenaOrigem || {}).forEach(([campo, valor]) => {
                if (valor) e.formData.set(campo, valor);
            });
        });
    });
}

function checkFormGuard(form) {
    const honeypot = form.querySelector('#b_website');
    const tooFast = Date.now() - Number(form.dataset.guardStart || 0) < FORM_MIN_FILL_MS;
    const isBot = tooFast || Boolean(honeypot && honeypot.value);
    // Campo oculto: o navegador bloqueia o envio sem mostrar aviso.
    if (honeypot) honeypot.setCustomValidity(isBot ? 'spam' : '');

    const message = form.querySelector('textarea');
    if (message) {
        const isScam = SPAM_MESSAGE_PATTERN.test(message.value);
        message.setCustomValidity(isScam ? 'Não foi possível enviar esta mensagem. Fale com a gente pelo WhatsApp.' : '');
    }
}

// Fase de captura no document: roda antes do listener do RD no botão.
// Enter no campo também gera clique no botão de envio.
document.addEventListener('click', (e) => {
    const btn = e.target.closest && e.target.closest('button[type="submit"], input[type="submit"]');
    const form = btn && btn.form;
    if (form && form.hasAttribute('data-guard')) checkFormGuard(form);
}, true);

// ==========================================
// FORM HANDLER
// ==========================================
function initForm() {
    const forms = document.querySelectorAll('.contact__form:not([data-form-init="true"])');

    forms.forEach(form => {
        form.setAttribute('data-form-init', 'true');

        // Se o formulário tiver seu próprio handler inline específico (ex: contato.astro), não duplica o envio
        if (form.getAttribute('data-custom-handler') === 'true') return;

        form.addEventListener('submit', (e) => {
            e.preventDefault();

            // Honeypot check
            const honeypot = form.querySelector('input[name="b_website"]');
            if (honeypot && honeypot.value) {
                console.warn('Spam detected via honeypot field.');
                const btn = form.querySelector('button[type="submit"]');
                const originalText = btn.textContent;
                btn.textContent = 'Enviando...';
                btn.disabled = true;
                setTimeout(() => {
                    btn.textContent = 'Enviado com sucesso!';
                    btn.style.background = '#22c55e';
                    setTimeout(() => {
                        form.reset();
                        btn.textContent = originalText;
                        btn.style.background = '';
                        btn.disabled = false;
                    }, 3000);
                }, 1000);
                return;
            }

            const btn = form.querySelector('button[type="submit"]');
            const originalText = btn ? btn.textContent : 'Enviar';

            if (btn) {
                btn.textContent = 'Enviando...';
                btn.disabled = true;
            }

            // Envio via Web3Forms
            fetch(form.action || 'https://api.web3forms.com/submit', {
                method: 'POST',
                body: new FormData(form),
                headers: { 'Accept': 'application/json' }
            })
                .then(res => res.json().catch(() => ({ success: res.ok })))
                .then(data => {
                    if (!(data.success || data.ok)) throw new Error('falha');

                    if (btn) {
                        btn.textContent = 'Enviado com sucesso!';
                        btn.style.background = '#22c55e';
                    }
                    form.reset();

                    // Dispara eventos de conversão para GA4, GTM e Meta Pixel
                    try {
                        const formId = form.getAttribute('id') || form.getAttribute('name') || 'formulario_contato';
                        
                        window.dataLayer = window.dataLayer || [];
                        window.dataLayer.push({
                            event: 'generate_lead',
                            form_name: formId,
                            page: window.location.pathname
                        });

                        if (window.gtag) {
                            window.gtag('event', 'generate_lead', {
                                event_category: 'Formulário',
                                event_label: window.location.pathname,
                                value: 1
                            });
                        }

                        if (window.fbq) {
                            window.fbq('track', 'Lead', {
                                content_name: formId,
                                page: window.location.pathname,
                                value: 1,
                                currency: 'BRL'
                            });
                        }
                    } catch (trackErr) {
                        console.error('Erro ao disparar evento de conversão:', trackErr);
                    }

                    setTimeout(() => {
                        if (btn) {
                            btn.textContent = originalText;
                            btn.style.background = '';
                            btn.disabled = false;
                        }
                    }, 3000);
                })
                .catch(() => {
                    if (btn) {
                        btn.textContent = 'Erro ao enviar. Tente o WhatsApp';
                        btn.style.background = '#ef4444';
                        setTimeout(() => {
                            btn.textContent = originalText;
                            btn.style.background = '';
                            btn.disabled = false;
                        }, 4000);
                    }
                });
        });
    });
}

// ==========================================
// SMOOTH SCROLL
// ==========================================
function initSmoothScroll() {
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            const href = this.getAttribute('href');
            if (href === '#') return;

            const target = document.querySelector(href);
            if (target) {
                e.preventDefault();
                const headerHeight = document.querySelector('.header')?.offsetHeight || 0;
                const targetPosition = target.getBoundingClientRect().top + window.scrollY - headerHeight;

                window.scrollTo({
                    top: targetPosition,
                    behavior: 'smooth'
                });
            }
        });
    });
}

// ==========================================
// PORTFOLIO MODAL
// ==========================================
function initPortfolioModal() {
    const modal = document.getElementById('projectModal');
    const modalFrame = document.getElementById('modalFrame');
    const modalTitle = document.getElementById('modalTitle');
    const modalLink = document.getElementById('modalLink');
    const closeBtn = document.getElementById('closeModal');
    const backdrop = document.querySelector('.project-modal__backdrop');

    // Cards que abrem o modal
    const portfolioCards = document.querySelectorAll('.portfolio-card[data-project]');

    portfolioCards.forEach(card => {
        card.style.cursor = 'pointer';
        card.addEventListener('click', () => {
            const projectId = card.dataset.project;
            const title = card.dataset.title;

            // Configura o modal
            modalTitle.textContent = title;
            modalFrame.src = `https://www.behance.net/embed/project/${projectId}?ilo0=1`;
            if (modalLink) {
                modalLink.href = `https://www.behance.net/gallery/${projectId}`;
            }

            // Abre o modal
            modal.classList.add('active');
            document.body.style.overflow = 'hidden';
        });
    });

    // Fechar modal
    function closeModal() {
        modal.classList.remove('active');
        document.body.style.overflow = '';
        modalFrame.src = '';
    }

    closeBtn?.addEventListener('click', closeModal);
    backdrop?.addEventListener('click', closeModal);

    // Fechar com ESC
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && modal.classList.contains('active')) {
            closeModal();
        }
    });
}

// Inicializa o modal se existir na página
document.addEventListener('astro:page-load', () => {
    if (document.getElementById('projectModal')) {
        initPortfolioModal();
    }

    // Service cards modal
    initServiceCards();
});

// ==========================================
// SERVICE CARDS MODAL
// ==========================================
function initServiceCards() {
    const cards = document.querySelectorAll('.service-card, .service-card-h');
    const modal = document.getElementById('serviceModal');
    if (!cards.length || !modal) return;

    const closeBtn = document.getElementById('closeServiceModal');
    const backdrop = modal.querySelector('.service-modal__backdrop');
    const titleEl = document.getElementById('serviceModalTitle');
    const descEl = document.getElementById('serviceModalDescription');
    const listEl = document.getElementById('serviceModalList');

    // Dados dos serviços
    const servicesData = {
        branding: {
            title: 'Branding & Identidade',
            description: 'Desenvolvemos identidades visuais completas que traduzem a essência da sua marca. Nossa equipe cria desde o logotipo até o manual completo de aplicação, garantindo consistência em todos os pontos de contato com seu público.',
            features: [
                'Criação e redesign de logotipos',
                'Manual de identidade visual completo',
                'Naming e desenvolvimento de taglines',
                'Papelaria e materiais corporativos',
                'Design de embalagens',
                'Aplicação em mídias digitais e offline'
            ]
        },
        marketing: {
            title: 'Marketing Digital',
            description: 'Criamos estratégias digitais personalizadas que conectam sua marca ao público certo. Utilizamos dados e criatividade para gerar resultados mensuráveis e construir presença online sólida.',
            features: [
                'Campanhas Google Ads e Meta Ads',
                'SEO e otimização para buscadores',
                'Gestão completa de redes sociais',
                'E-mail marketing e automação',
                'Inbound marketing e conteúdo',
                'Análise de métricas e relatórios'
            ]
        },
        audiovisual: {
            title: 'Produção Audiovisual',
            description: 'Produzimos conteúdo audiovisual de alta qualidade que conta a história da sua marca de forma envolvente. Da concepção ao produto final, cuidamos de cada detalhe.',
            features: [
                'Vídeos institucionais e corporativos',
                'Comerciais para TV e plataformas digitais',
                'Conteúdo para redes sociais',
                'Fotografia publicitária e de produtos',
                'Motion graphics e animações',
                'Cobertura de eventos'
            ]
        },
        midia: {
            title: 'Planejamento de Mídia',
            description: 'Desenvolvemos estratégias de mídia integradas que maximizam o alcance e a eficiência das suas campanhas. Selecionamos os melhores canais para atingir seu público-alvo.',
            features: [
                'Mídia offline (TV, rádio, outdoor)',
                'Mídia programática e display',
                'Planejamento de investimento',
                'Análise de ROI e performance',
                'Relatórios detalhados',
                'Otimização contínua de campanhas'
            ]
        },
        criacao: {
            title: 'Criação',
            description: 'Desenvolvemos campanhas criativas e materiais gráficos impactantes que comunicam sua mensagem de forma eficaz. Nossa equipe combina estratégia e criatividade para resultados memoráveis.',
            features: [
                'Campanhas publicitárias',
                'Design de peças gráficas',
                'Materiais promocionais',
                'Comunicação visual',
                'Criação de conteúdo',
                'Direção de arte'
            ]
        },
        consultoria: {
            title: 'Consultoria',
            description: 'Oferecemos análise estratégica e consultoria personalizada para otimizar suas ações de comunicação e marketing. Identificamos oportunidades e desenvolvemos planos de ação eficientes.',
            features: [
                'Diagnóstico de marca',
                'Análise de mercado e concorrência',
                'Planejamento estratégico',
                'Análise de dados e métricas',
                'Recomendações de investimento',
                'Otimização de resultados'
            ]
        }
    };

    function openModal(serviceKey) {
        const data = servicesData[serviceKey];
        if (!data) return;

        titleEl.textContent = data.title;
        descEl.textContent = data.description;
        listEl.innerHTML = data.features.map(f => `<li>${f}</li>`).join('');

        modal.classList.add('active');
        document.body.style.overflow = 'hidden';
    }

    function closeModal() {
        modal.classList.remove('active');
        document.body.style.overflow = '';
    }

    cards.forEach(card => {
        card.addEventListener('click', () => {
            const serviceKey = card.dataset.service;
            openModal(serviceKey);
        });
    });

    closeBtn?.addEventListener('click', closeModal);
    backdrop?.addEventListener('click', closeModal);

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && modal.classList.contains('active')) {
            closeModal();
        }
    });
}

// ==========================================
// SERVICE DETAILS INLINE
// ==========================================
function initServiceDetails() {
    const cards = document.querySelectorAll('.service-card');
    const details = document.getElementById('serviceDetails');
    if (!cards.length || !details) return;

    const closeBtn = document.getElementById('closeServiceDetails');
    const numEl = document.getElementById('serviceDetailsNum');
    const titleEl = document.getElementById('serviceDetailsTitle');
    const descEl = document.getElementById('serviceDetailsDescription');
    const listEl = document.getElementById('serviceDetailsList');

    // Dados dos serviços
    const servicesData = {
        branding: {
            num: '01',
            title: 'Branding & Identidade',
            description: 'Desenvolvemos identidades visuais completas que traduzem a essência da sua marca. Nossa equipe cria desde o logotipo até o manual completo de aplicação, garantindo consistência em todos os pontos de contato com seu público.',
            features: [
                'Criação e redesign de logotipos',
                'Manual de identidade visual completo',
                'Naming e desenvolvimento de taglines',
                'Papelaria e materiais corporativos',
                'Design de embalagens',
                'Aplicação em mídias digitais e offline'
            ]
        },
        marketing: {
            num: '02',
            title: 'Marketing Digital',
            description: 'Criamos estratégias digitais personalizadas que conectam sua marca ao público certo. Utilizamos dados e criatividade para gerar resultados mensuráveis.',
            features: [
                'Campanhas Google Ads e Meta Ads',
                'SEO e otimização para buscadores',
                'Gestão completa de redes sociais',
                'E-mail marketing e automação',
                'Inbound marketing e conteúdo',
                'Análise de métricas e relatórios'
            ]
        },
        audiovisual: {
            num: '03',
            title: 'Produção Audiovisual',
            description: 'Produzimos conteúdo audiovisual de alta qualidade que conta a história da sua marca de forma envolvente. Da concepção ao produto final, cuidamos de cada detalhe.',
            features: [
                'Vídeos institucionais e corporativos',
                'Comerciais para TV e plataformas digitais',
                'Conteúdo para redes sociais',
                'Fotografia publicitária e de produtos',
                'Motion graphics e animações',
                'Cobertura de eventos'
            ]
        },
        midia: {
            num: '04',
            title: 'Planejamento de Mídia',
            description: 'Desenvolvemos estratégias de mídia integradas que maximizam o alcance e a eficiência das suas campanhas.',
            features: [
                'Mídia offline (TV, rádio, outdoor)',
                'Mídia programática e display',
                'Planejamento de investimento',
                'Análise de ROI e performance',
                'Relatórios detalhados',
                'Otimização contínua de campanhas'
            ]
        },
        criacao: {
            num: '05',
            title: 'Criação',
            description: 'Desenvolvemos campanhas criativas e materiais gráficos impactantes que comunicam sua mensagem de forma eficaz.',
            features: [
                'Campanhas publicitárias',
                'Design de peças gráficas',
                'Materiais promocionais',
                'Comunicação visual',
                'Criação de conteúdo',
                'Direção de arte'
            ]
        },
        consultoria: {
            num: '06',
            title: 'Consultoria',
            description: 'Oferecemos análise estratégica e consultoria personalizada para otimizar suas ações de comunicação e marketing.',
            features: [
                'Diagnóstico de marca',
                'Análise de mercado e concorrência',
                'Planejamento estratégico',
                'Análise de dados e métricas',
                'Recomendações de investimento',
                'Otimização de resultados'
            ]
        }
    };

    let activeCard = null;

    function showDetails(serviceKey, card) {
        const data = servicesData[serviceKey];
        if (!data) return;

        // Remove active de card anterior
        if (activeCard) activeCard.classList.remove('active');

        // Marca card atual
        card.classList.add('active');
        activeCard = card;

        // Preenche dados
        numEl.textContent = data.num;
        titleEl.textContent = data.title;
        descEl.textContent = data.description;
        listEl.innerHTML = data.features.map(f => `<li>${f}</li>`).join('');

        // Mostra detalhes
        details.classList.add('active');

        // Scroll suave para os detalhes
        setTimeout(() => {
            details.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 100);
    }

    function hideDetails() {
        details.classList.remove('active');
        if (activeCard) {
            activeCard.classList.remove('active');
            activeCard = null;
        }
    }

    cards.forEach(card => {
        card.addEventListener('click', () => {
            const serviceKey = card.dataset.service;
            if (activeCard === card && details.classList.contains('active')) {
                hideDetails();
            } else {
                showDetails(serviceKey, card);
            }
        });
    });

    closeBtn?.addEventListener('click', hideDetails);

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && details.classList.contains('active')) {
            hideDetails();
        }
    });
}

// Inicializa detalhes de serviço
document.addEventListener('astro:page-load', () => {
    initServiceDetails();
});

// ==========================================
// HERO PORTFOLIO SHOWCASE (CYCLE COM PAUSA INTELIGENTE)
// ==========================================
function initHeroShowcaseCycle() {
    const showcase = document.getElementById('hero-showcase');
    if (!showcase || window.innerWidth <= 768) return;

    const cards = Array.from(showcase.querySelectorAll('.showcase-card'));
    if (cards.length < 3) return;

    // Limpa intervalo anterior
    if (window.showcaseCycleInterval) {
        clearInterval(window.showcaseCycleInterval);
        window.showcaseCycleInterval = null;
    }

    let isHovered = false;

    // Pausa a rotação automática quando o usuário está com o mouse sobre os cards
    showcase.addEventListener('mouseenter', () => {
        isHovered = true;
    });

    showcase.addEventListener('mouseleave', () => {
        isHovered = false;
    });

    // Estado inicial dos cards
    cards.forEach((card, idx) => {
        card.classList.remove('pos-1', 'pos-2', 'pos-3', 'pos-hidden', 'pos-swapping-out');
        if (idx === 0) card.classList.add('pos-1');
        else if (idx === 1) card.classList.add('pos-2');
        else if (idx === 2) card.classList.add('pos-3');
        else card.classList.add('pos-hidden');
    });

    // Lista dinâmica de posições
    let positions = ['pos-1', 'pos-2', 'pos-3'];
    while (positions.length < cards.length) {
        positions.push('pos-hidden');
    }

    const intervalId = setInterval(() => {
        // NÃO avança se o usuário estiver com o mouse em cima inspecionando o case!
        if (isHovered) return;

        const cardPos3 = cards.find(card => card.classList.contains('pos-3'));
        
        if (cardPos3) {
            cardPos3.classList.add('pos-swapping-out');
            
            setTimeout(() => {
                cardPos3.classList.remove('pos-swapping-out');
                
                positions.push(positions.shift());

                cards.forEach((card, idx) => {
                    card.classList.remove('pos-1', 'pos-2', 'pos-3', 'pos-hidden');
                    card.classList.add(positions[idx]);
                });
            }, 400);
        } else {
            positions.push(positions.shift());
            cards.forEach((card, idx) => {
                card.classList.remove('pos-1', 'pos-2', 'pos-3', 'pos-hidden');
                card.classList.add(positions[idx]);
            });
        }
    }, 4500);

    window.showcaseCycleInterval = intervalId;
}

// Clear interval before page changes to prevent memory leaks in SPA routing
document.addEventListener('astro:before-preparation', () => {
    if (window.showcaseCycleInterval) {
        clearInterval(window.showcaseCycleInterval);
        window.showcaseCycleInterval = null;
    }
});

// ==========================================
// REMOVE DUPLICATE FLOATING WIDGETS (RD STATION)
// ==========================================
(function() {
    function purgeDuplicateRdWidgets() {
        const selectors = [
            'div[id^="popup-"]',
            '.rdstation-popup-position-bottom_right',
            '.bricks--floating--button',
            '[id*="rd-floating_button"]',
            '#bricks-component-o7uQqDwEXNI9Ajks_S0Eag-wrapper',
            '.floating-button'
        ];
        document.querySelectorAll(selectors.join(', ')).forEach(el => {
            el.remove();
        });
    }

    if (typeof window !== 'undefined') {
        purgeDuplicateRdWidgets();
        if (typeof MutationObserver !== 'undefined') {
            const obs = new MutationObserver(() => {
                purgeDuplicateRdWidgets();
            });
            obs.observe(document.documentElement, { childList: true, subtree: true });
        }
        document.addEventListener('DOMContentLoaded', purgeDuplicateRdWidgets);
        document.addEventListener('astro:page-load', purgeDuplicateRdWidgets);
    }
})();

// ==========================================
// STICKY STACKING CARDS INTERACTION
// ==========================================
function initStickyStackCards() {
    const cards = document.querySelectorAll('.sticky-card');
    if (!cards.length) return;

    let ticking = false;

    function updateCards() {
        const viewportHeight = window.innerHeight;

        cards.forEach((card, i) => {
            const rect = card.getBoundingClientRect();
            const topOffset = parseFloat(window.getComputedStyle(card).top) || 105;
            
            // Verifica se o card atingiu o topo fixo (sticky)
            const isPinned = rect.top <= (topOffset + 4);
            
            if (isPinned) {
                card.classList.add('is-active');
            } else {
                card.classList.remove('is-active');
            }

            // Verifica se o próximo card está sobrepondo este (criando a pilha)
            const nextCard = cards[i + 1];
            if (nextCard) {
                const nextRect = nextCard.getBoundingClientRect();
                const nextTopOffset = parseFloat(window.getComputedStyle(nextCard).top) || (topOffset + 20);
                if (nextRect.top <= nextTopOffset + 15) {
                    card.classList.add('is-stacked');
                } else {
                    card.classList.remove('is-stacked');
                }
            }
        });

        ticking = false;
    }

    function onScroll() {
        if (!ticking) {
            window.requestAnimationFrame(updateCards);
            ticking = true;
        }
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    updateCards();
}

// ==========================================
// 3D PROCESS CARDS & TILT INTERACTION
// ==========================================
function init3dProcessCards() {
    const cards = document.querySelectorAll('.card-3d');
    if (!cards.length) return;

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('is-revealed');
            }
        });
    }, {
        threshold: 0.15,
        rootMargin: '0px 0px -40px 0px'
    });

    cards.forEach(card => {
        observer.observe(card);

        card.addEventListener('mousemove', (e) => {
            if (!card.classList.contains('is-revealed')) return;
            const rect = card.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            const centerX = rect.width / 2;
            const centerY = rect.height / 2;
            const rotateX = ((y - centerY) / centerY) * -6;
            const rotateY = ((x - centerX) / centerX) * 6;

            card.style.setProperty('--mouse-x', `${(x / rect.width) * 100}%`);
            card.style.setProperty('--mouse-y', `${(y / rect.height) * 100}%`);
            card.style.transform = `translate3d(0, -6px, 20px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;
        });

        card.addEventListener('mouseleave', () => {
            if (card.classList.contains('is-revealed')) {
                card.style.transform = 'translate3d(0, 0, 0) rotateX(0deg) rotateY(0deg)';
            } else {
                card.style.transform = '';
            }
        });
    });
}

// ==========================================
// COOKIE BANNER DISMISSAL
// ==========================================
document.addEventListener('click', (e) => {
    const btn = e.target.closest('.cc-btn, .cc-dismiss, .cc-allow, .cc-ALLOW, .cc-DENY');
    if (btn) {
        const banner = btn.closest('.cc-window');
        if (banner) {
            banner.classList.add('cc-dismissed');
            setTimeout(() => {
                banner.style.display = 'none';
            }, 350);
        }
    }
});



