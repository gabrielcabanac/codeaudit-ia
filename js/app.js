/**
 * CodeAudit-AI - Lógica de Interfaz y Playground
 * Autor: Gabriel Alessandro Cabana Cazani
 */

document.addEventListener('DOMContentLoaded', () => {
    const engine = new window.CodeAuditEngine();
    const demoCases = window.DEMO_CASES;

    // Elementos DOM
    const codeArea = document.getElementById('code-input-area');
    const analyzeBtn = document.getElementById('btn-run-analysis');
    const caseSelect = document.getElementById('case-select');
    const caseDescription = document.getElementById('case-description');

    // Elementos de Resultados
    const qualityScoreElem = document.getElementById('res-quality-score');
    const scoreProgressBar = document.getElementById('score-progress-bar');
    const aiConfidenceElem = document.getElementById('res-ai-confidence');
    const aiClassificationElem = document.getElementById('res-ai-classification');
    const aiReasonsContainer = document.getElementById('res-ai-reasons');
    const findingsListContainer = document.getElementById('findings-list-container');
    const findingsCountBadge = document.getElementById('findings-count-badge');

    // Contadores de métricas
    const countCritical = document.getElementById('metric-critical');
    const countSecurity = document.getElementById('metric-security');
    const countWarnings = document.getElementById('metric-warnings');
    const countComplexity = document.getElementById('metric-complexity');

    // Inicializar con el Caso 1
    if (caseSelect && demoCases) {
        codeArea.value = demoCases.ia_bad_practices.code;
        caseDescription.textContent = demoCases.ia_bad_practices.description;

        caseSelect.addEventListener('change', (e) => {
            const selectedKey = e.target.value;
            if (demoCases[selectedKey]) {
                codeArea.value = demoCases[selectedKey].code;
                caseDescription.textContent = demoCases[selectedKey].description;
                runAnalysis();
            }
        });
    }

    if (analyzeBtn) {
        analyzeBtn.addEventListener('click', () => {
            runAnalysis();
        });
    }

    function runAnalysis() {
        const sourceCode = codeArea.value;
        const result = engine.analyze(sourceCode);

        // Actualizar Índice de Calidad
        animateValue(qualityScoreElem, parseInt(qualityScoreElem.textContent) || 0, result.qualityScore, 600);
        scoreProgressBar.style.width = `${result.qualityScore}%`;
        
        if (result.qualityScore >= 80) {
            scoreProgressBar.className = 'h-full bg-emerald-500 rounded-full transition-all duration-500';
            qualityScoreElem.className = 'text-4xl font-extrabold text-emerald-600';
        } else if (result.qualityScore >= 50) {
            scoreProgressBar.className = 'h-full bg-amber-500 rounded-full transition-all duration-500';
            qualityScoreElem.className = 'text-4xl font-extrabold text-amber-600';
        } else {
            scoreProgressBar.className = 'h-full bg-red-500 rounded-full transition-all duration-500';
            qualityScoreElem.className = 'text-4xl font-extrabold text-red-600';
        }

        // Actualizar Indicios de IA
        aiConfidenceElem.textContent = `${result.aiMetrics.probability}%`;
        aiClassificationElem.textContent = result.aiMetrics.classification;
        
        aiReasonsContainer.innerHTML = '';
        result.aiMetrics.reasons.forEach(reason => {
            const li = document.createElement('li');
            li.className = 'flex items-start text-xs text-slate-600 space-x-2';
            li.innerHTML = `<span class="text-indigo-500 font-bold">•</span><span>${reason}</span>`;
            aiReasonsContainer.appendChild(li);
        });

        // Actualizar Contadores de métricas
        countCritical.textContent = result.metrics.criticalErrors;
        countSecurity.textContent = result.metrics.securityRisks;
        countWarnings.textContent = result.metrics.badPractices;
        countComplexity.textContent = result.metrics.cyclomaticComplexity;

        // Actualizar Lista de Hallazgos
        findingsCountBadge.textContent = `${result.findings.length} detectados`;
        findingsListContainer.innerHTML = '';

        if (result.findings.length === 0) {
            findingsListContainer.innerHTML = `
                <div class="text-center py-10 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                    <div class="text-emerald-500 text-3xl mb-2">✓</div>
                    <p class="font-medium text-slate-700">¡Excelente calidad de código!</p>
                    <p class="text-xs text-slate-500 mt-1">No se detectaron errores críticos ni vulnerabilidades de seguridad conocidas.</p>
                </div>
            `;
            return;
        }

        result.findings.forEach((finding, index) => {
            const card = document.createElement('div');
            card.className = 'p-4 rounded-xl border transition-all duration-200 bg-white hover:border-slate-300';
            
            let badgeClass = 'badge-info';
            let iconText = 'INFO';
            if (finding.severity === 'CRITICAL') {
                badgeClass = 'badge-critical';
                iconText = 'CRÍTICO';
            } else if (finding.severity === 'SECURITY') {
                badgeClass = 'badge-security';
                iconText = 'SEGURIDAD';
            } else if (finding.severity === 'WARNING') {
                badgeClass = 'badge-warning';
                iconText = 'ADVERTENCIA';
            }

            card.innerHTML = `
                <div class="flex items-center justify-between mb-2">
                    <div class="flex items-center space-x-2">
                        <span class="badge-tag ${badgeClass}">${iconText}</span>
                        <span class="text-xs font-mono text-slate-500">Línea ${finding.line}</span>
                        <span class="font-semibold text-slate-800 text-sm">${finding.type}</span>
                    </div>
                </div>
                <p class="text-xs text-slate-600 mb-2 leading-relaxed">${finding.description}</p>
                <div class="bg-slate-900 text-slate-200 p-2 rounded text-xs font-mono mb-2 overflow-x-auto">
                    <code>${escapeHtml(finding.codeSnippet)}</code>
                </div>
                <div class="flex items-start text-xs bg-slate-50 p-2.5 rounded border border-slate-200 text-slate-700">
                    <span class="font-semibold text-blue-600 mr-1 shrink-0">Sugerencia:</span>
                    <span>${finding.recommendation}</span>
                </div>
            `;
            findingsListContainer.appendChild(card);
        });
    }

    // Animación de contador numérico
    function animateValue(elem, start, end, duration) {
        if (start === end) {
            elem.textContent = end;
            return;
        }
        const range = end - start;
        let current = start;
        const increment = end > start ? 1 : -1;
        const stepTime = Math.abs(Math.floor(duration / (range || 1)));
        const timer = setInterval(() => {
            current += increment;
            elem.textContent = current;
            if (current === end) {
                clearInterval(timer);
            }
        }, Math.max(stepTime, 10));
    }

    function escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    // Barra de Progreso de Lectura
    window.addEventListener('scroll', () => {
        const winScroll = document.body.scrollTop || document.documentElement.scrollTop;
        const height = document.documentElement.scrollHeight - document.documentElement.clientHeight;
        const scrolled = (winScroll / height) * 100;
        const progressBar = document.getElementById('reading-progress');
        if (progressBar) {
            progressBar.style.width = scrolled + '%';
        }
    });

    // Copiar código al portapapeles
    window.copySnippet = function(elemId) {
        const el = document.getElementById(elemId);
        if (el) {
            navigator.clipboard.writeText(el.innerText).then(() => {
                alert('¡Código copiado al portapapeles!');
            });
        }
    };

    // Ejecutar análisis inicial al cargar
    setTimeout(runAnalysis, 300);
});
