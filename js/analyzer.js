/**
 * CodeAudit-AI - Motor de Auditoría Estática y Heurística en Navegador
 * Implementado para la publicación de investigación académica.
 * Autor: Gabriel Alessandro Cabana Cazani (SI806U - UNI)
 */

class CodeAuditEngine {
    constructor() {
        this.aiConfidenceWeights = {
            stepComments: 25,
            highTypeHints: 20,
            docstringDensity: 20,
            textbookNaming: 15,
            humanMarkersReduction: -35
        };
    }

    analyze(code, language = 'python') {
        const lines = code.split('\n');
        const totalLines = lines.length;
        const nonBlankLines = lines.filter(l => l.trim().length > 0).length;

        const findings = [];
        let penaltyPoints = 0;

        // 1. Detección de Indicios de IA (Heurísticas Transparentes)
        const aiMetrics = this._detectAIHeuristics(code, lines);

        // 2. Detección Estática de Errores Reales (Determinista)
        const syntaxErrors = this._detectSyntaxAndNameErrors(code, lines);
        findings.push(...syntaxErrors.findings);
        penaltyPoints += syntaxErrors.penalty;

        // 3. Seguridad y Riesgos Críticos
        const securityIssues = this._detectSecurityVulnerabilities(code, lines);
        findings.push(...securityIssues.findings);
        penaltyPoints += securityIssues.penalty;

        // 4. Malas Prácticas y Deuda Técnica
        const qualityIssues = this._detectQualityIssues(code, lines);
        findings.push(...qualityIssues.findings);
        penaltyPoints += qualityIssues.penalty;

        // 5. Cálculo del Índice de Calidad Oficial (Fórmula Ponderada por Densidad)
        // Índice = max(0, 100 - (Puntos_Penalización / (max(50, Líneas) / 50)))
        const lineFactor = Math.max(50, totalLines) / 50;
        const qualityScore = Math.max(0, Math.min(100, Math.round(100 - (penaltyPoints / lineFactor))));

        return {
            totalLines,
            nonBlankLines,
            qualityScore,
            aiMetrics,
            findings: findings.sort((a, b) => b.severityWeight - a.severityWeight),
            metrics: {
                criticalErrors: findings.filter(f => f.severity === 'CRITICAL').length,
                securityRisks: findings.filter(f => f.severity === 'SECURITY').length,
                badPractices: findings.filter(f => f.severity === 'WARNING').length,
                infoNotes: findings.filter(f => f.severity === 'INFO').length,
                cyclomaticComplexity: qualityIssues.maxComplexity,
                nestingDepth: qualityIssues.maxNesting
            }
        };
    }

    _detectAIHeuristics(code, lines) {
        let stepCount = 0;
        let typeHintCount = 0;
        let docstringLines = 0;
        let humanMarkersCount = 0;
        let inDocstring = false;

        const stepRegex = /#\s*(step\s*\d+|paso\s*\d+|aquí\s+calculamos|primero\s+inicializamos|definimos|finalmente\s+retornamos)/i;
        const typeHintRegex = /def\s+[a-zA-Z0-9_]+\s*\([^)]*:[^)]*\)\s*->/i;
        const humanMarkerRegex = /#\s*(todo|fixme|hack|revisar\s+despues|ojo|parche|temp)/i;

        lines.forEach(line => {
            const trimmed = line.trim();

            if (trimmed.startsWith('"""') || trimmed.startsWith("'''")) {
                inDocstring = !inDocstring;
                docstringLines++;
            } else if (inDocstring) {
                docstringLines++;
            }

            if (stepRegex.test(trimmed)) stepCount++;
            if (typeHintRegex.test(trimmed)) typeHintCount++;
            if (humanMarkerRegex.test(trimmed)) humanMarkersCount++;
        });

        let aiScore = 15; // base neutral
        const reasons = [];

        if (stepCount >= 2) {
            aiScore += Math.min(30, stepCount * 12);
            reasons.push(`Comentarios explicativos paso a paso detectados (${stepCount} ocurrencias). Patrón recurrente en LLMs instructivos.`);
        }

        if (typeHintCount >= 2) {
            aiScore += 20;
            reasons.push(`Anotaciones de tipo exhaustivas en firmas (${typeHintCount} funciones). Típico de código generado con prompts de alta especificación.`);
        }

        const docstringRatio = docstringLines / Math.max(1, lines.length);
        if (docstringRatio > 0.15) {
            aiScore += 20;
            reasons.push(`Alta densidad de documentación y docstrings estructurados (${Math.round(docstringRatio * 100)}% de líneas).`);
        }

        if (humanMarkersCount > 0) {
            aiScore -= (humanMarkersCount * 25);
            reasons.push(`Marcadores informales humanos detectados (#TODO, #FIXME, #hack). Reducen fuertemente la probabilidad de IA.`);
        }

        aiScore = Math.max(5, Math.min(95, aiScore));

        let classification = 'Baja probabilidad de IA (Autoría predominante humana)';
        let badgeColor = 'emerald';
        if (aiScore >= 65) {
            classification = 'Alta probabilidad de generación por IA';
            badgeColor = 'purple';
        } else if (aiScore >= 40) {
            classification = 'Indicios mixtos / Posible asistencia de IA';
            badgeColor = 'amber';
        }

        return {
            probability: aiScore,
            classification,
            badgeColor,
            reasons: reasons.length ? reasons : ['Estructura estándar de código sin marcadores distintivos extremos.']
        };
    }

    _detectSyntaxAndNameErrors(code, lines) {
        const findings = [];
        let penalty = 0;

        // 1. Variables usadas sin declarar (NameError común en alucinaciones)
        const definedVars = new Set(['self', 'cls', 'print', 'range', 'len', 'enumerate', 'int', 'str', 'float', 'dict', 'list', 'set', 'tuple', 'True', 'False', 'None', 'Exception', 'open']);
        const importedModules = new Set();

        lines.forEach((line, idx) => {
            const lineNum = idx + 1;
            const trimmed = line.trim();

            // Imports
            const importMatch = trimmed.match(/^import\s+([a-zA-Z0-9_]+)/);
            if (importMatch) importedModules.add(importMatch[1]);
            const fromMatch = trimmed.match(/^from\s+[a-zA-Z0-9_.]+\s+import\s+([a-zA-Z0-9_,\s]+)/);
            if (fromMatch) {
                fromMatch[1].split(',').forEach(s => importedModules.add(s.trim()));
            }

            // Defs y asignaciones
            const defMatch = trimmed.match(/^def\s+([a-zA-Z0-9_]+)\s*\(([^)]*)\)/);
            if (defMatch) {
                definedVars.add(defMatch[1]);
                defMatch[2].split(',').forEach(param => {
                    const cleanParam = param.split(':')[0].trim();
                    if (cleanParam) definedVars.add(cleanParam);
                });
            }

            const assignMatch = trimmed.match(/^([a-zA-Z0-9_]+)\s*=/);
            if (assignMatch) definedVars.add(assignMatch[1]);

            // Detección de uso de módulo no importado (ej. json.dumps sin import json, os.getenv sin import os)
            const moduleUsage = trimmed.match(/\b(os|sys|json|math|re|requests|subprocess|datetime)\.[a-zA-Z0-9_]+/);
            if (moduleUsage && !importedModules.has(moduleUsage[1])) {
                findings.push({
                    line: lineNum,
                    codeSnippet: trimmed,
                    type: 'NameError (Módulo no importado)',
                    category: 'ERROR_REAL',
                    severity: 'CRITICAL',
                    severityWeight: 10,
                    description: `Se utiliza el módulo '${moduleUsage[1]}' sin haber sido importado en el archivo. Esto lanzará NameError en tiempo de ejecución.`,
                    recommendation: `Agregar 'import ${moduleUsage[1]}' al inicio del archivo.`
                });
                penalty += 15;
            }

            // División entre cero directa o latente
            if (/\/\s*0(?:\.0+)?(?!\d)/.test(trimmed)) {
                findings.push({
                    line: lineNum,
                    codeSnippet: trimmed,
                    type: 'ZeroDivisionError',
                    category: 'ERROR_REAL',
                    severity: 'CRITICAL',
                    severityWeight: 10,
                    description: 'División constante entre cero detectada. Causa parada abrupta del hilo de ejecución.',
                    recommendation: 'Validar el denominador mediante una condición preventiva antes de dividir.'
                });
                penalty += 15;
            }

            // Faltan dos puntos en bloques de control
            if (/^(if|for|while|def|class|elif|else|try|except|finally)\b/.test(trimmed) && !trimmed.endsWith(':') && !trimmed.includes('#')) {
                findings.push({
                    line: lineNum,
                    codeSnippet: trimmed,
                    type: 'SyntaxError',
                    category: 'ERROR_REAL',
                    severity: 'CRITICAL',
                    severityWeight: 10,
                    description: 'Falta el delimitador de bloque ":" al final de la sentencia de control de flujo.',
                    recommendation: 'Añadir dos puntos ":" al final de la línea.'
                });
                penalty += 15;
            }
        });

        return { findings, penalty };
    }

    _detectSecurityVulnerabilities(code, lines) {
        const findings = [];
        let penalty = 0;

        lines.forEach((line, idx) => {
            const lineNum = idx + 1;
            const trimmed = line.trim();

            // SQL Injection por formateo de cadenas
            if (/(execute|cursor\.execute)\s*\(\s*(f["']|["'].*%|\.format)/i.test(trimmed) || 
                (trimmed.includes('SELECT') && (trimmed.includes('f"') || trimmed.includes("f'")))) {
                findings.push({
                    line: lineNum,
                    codeSnippet: trimmed,
                    type: 'Inyección SQL (CWE-89)',
                    category: 'SEGURIDAD',
                    severity: 'SECURITY',
                    severityWeight: 9,
                    description: 'Concatenación o interpolación directa de valores en consulta SQL. Permite manipulación no autorizada de la base de datos.',
                    recommendation: 'Utilizar consultas parametrizadas (ej: cursor.execute("SELECT ... WHERE id = %s", (id_val,)))'
                });
                penalty += 12;
            }

            // Llamada peligrosa a eval() o exec()
            if (/\b(eval|exec)\s*\(/.test(trimmed)) {
                findings.push({
                    line: lineNum,
                    codeSnippet: trimmed,
                    type: 'Ejecución de Código Arbitrario (CWE-95 / eval)',
                    category: 'SEGURIDAD',
                    severity: 'SECURITY',
                    severityWeight: 9,
                    description: 'Uso de la función dinámica eval/exec. Si procesa entradas de usuario, permite ejecución remota de comandos (RCE).',
                    recommendation: 'Reemplazar con parsers seguros como ast.literal_eval() o mapeos tipados.'
                });
                penalty += 12;
            }

            // Claves o Secretos en duro
            if (/(api_key|secret_key|password|jwt_secret|token)\s*=\s*["'][a-zA-Z0-9_\-\.]{12,}["']/i.test(trimmed)) {
                findings.push({
                    line: lineNum,
                    codeSnippet: trimmed.replace(/(["'])[a-zA-Z0-9_\-\.]{8,}(["'])/, '$1••••••••••••$2'),
                    type: 'Credenciales en Código Fuente (CWE-798)',
                    category: 'SEGURIDAD',
                    severity: 'SECURITY',
                    severityWeight: 9,
                    description: 'Se detectó una clave secreta o token embebido directamente en el código fuente.',
                    recommendation: 'Extraer el secreto a variables de entorno utilizando os.getenv() o archivos .env protegidos.'
                });
                penalty += 12;
            }
        });

        return { findings, penalty };
    }

    _detectQualityIssues(code, lines) {
        const findings = [];
        let penalty = 0;
        let maxComplexity = 1;
        let maxNesting = 0;

        let currentFunc = null;
        let currentFuncComplexity = 1;
        let currentFuncStart = 0;

        lines.forEach((line, idx) => {
            const lineNum = idx + 1;
            const trimmed = line.trim();

            // Medir indentación (anidamiento)
            const indentMatch = line.match(/^(\s+)/);
            const indentSpaces = indentMatch ? indentMatch[1].replace(/\t/g, '    ').length : 0;
            const nestingLevel = Math.floor(indentSpaces / 4);
            if (nestingLevel > maxNesting) maxNesting = nestingLevel;

            if (nestingLevel >= 4 && (trimmed.startsWith('if') || trimmed.startsWith('for') || trimmed.startsWith('while'))) {
                findings.push({
                    line: lineNum,
                    codeSnippet: trimmed,
                    type: 'Anti-patrón Flecha (Arrow Anti-Pattern)',
                    category: 'CALIDAD_CODIGO',
                    severity: 'WARNING',
                    severityWeight: 5,
                    description: `Nivel de anidamiento excesivo (${nestingLevel} niveles). Incrementa la carga cognitiva y propensión a errores lógicos.`,
                    recommendation: 'Aplicar cláusulas de guarda (early returns) o extraer funciones auxiliares para aplanar el flujo.'
                });
                penalty += 5;
            }

            // Detección de funciones y complejidad ciclomática de McCabe
            const defMatch = trimmed.match(/^def\s+([a-zA-Z0-9_]+)/);
            if (defMatch) {
                if (currentFunc && currentFuncComplexity > 7) {
                    this._reportComplexity(findings, currentFunc, currentFuncStart, currentFuncComplexity);
                    penalty += currentFuncComplexity > 12 ? 8 : 4;
                }
                currentFunc = defMatch[1];
                currentFuncStart = lineNum;
                currentFuncComplexity = 1;
            } else if (currentFunc) {
                if (/\b(if|elif|for|while|except|and|or)\b/.test(trimmed)) {
                    currentFuncComplexity++;
                }
                if (currentFuncComplexity > maxComplexity) {
                    maxComplexity = currentFuncComplexity;
                }
            }

            // Cláusulas except desnudas
            if (/^except\s*:/.test(trimmed)) {
                findings.push({
                    line: lineNum,
                    codeSnippet: trimmed,
                    type: 'Bare Except (Captura Genérica Peligrosa)',
                    category: 'CALIDAD_CODIGO',
                    severity: 'WARNING',
                    severityWeight: 5,
                    description: 'Un bloque "except:" sin especificar clase intercepta interrupciones del sistema como KeyboardInterrupt y SystemExit.',
                    recommendation: 'Capturar excepciones específicas (ej: except ValueError:) o al menos except Exception:.'
                });
                penalty += 4;
            }
        });

        if (currentFunc && currentFuncComplexity > 7) {
            this._reportComplexity(findings, currentFunc, currentFuncStart, currentFuncComplexity);
            penalty += currentFuncComplexity > 12 ? 8 : 4;
        }

        return { findings, penalty, maxComplexity, maxNesting };
    }

    _reportComplexity(findings, funcName, lineNum, complexity) {
        findings.push({
            line: lineNum,
            codeSnippet: `def ${funcName}(...):`,
            type: 'Complejidad Ciclomática Alta (McCabe)',
            category: 'CALIDAD_CODIGO',
            severity: complexity > 12 ? 'CRITICAL' : 'WARNING',
            severityWeight: complexity > 12 ? 8 : 5,
            description: `La función '${funcName}' presenta una complejidad ciclomática de ${complexity} (umbral recomendado: <= 7). Presenta demasiados caminos lógicos independientes.`,
            recommendation: 'Descomponer la función en módulos de menor granularidad aplicando el Principio de Responsabilidad Única (SRP).'
        });
    }
}

// Casos de prueba predeterminados para la demostración interactiva
const DEMO_CASES = {
    ia_bad_practices: {
        title: "Caso 1: Código Típico de IA (Vulnerabilidades, Complejidad y Marcadores)",
        description: "Código generado con prompts que incluye docstrings extensos y tipado perfecto, pero esconde fallos de seguridad (SQLi, eval), NameError y alta complejidad.",
        code: `"""
Módulo de Procesamiento de Transacciones y Gestión de Usuarios.
Diseñado para la validación y cálculo de balances financieros.
"""
from typing import Dict, List, Any, Optional

# Step 1: Inicializamos el cálculo de bonificaciones
def procesar_transaccion_financiera(datos_usuario: Dict[str, Any], monto_base: float) -> Optional[float]:
    """
    Calcula el balance y ejecuta la consulta de registro en la base de datos.
    """
    # Step 2: Validamos el estado y anidamos verificaciones
    if datos_usuario:
        if "id" in datos_usuario:
            if monto_base > 0:
                if datos_usuario.get("activo") == True:
                    # Arrow Anti-pattern profundo (Nivel 4)
                    print("Usuario verificado correctamente")
                    
                    # Error Real Crítico: os no ha sido importado
                    registro_id = os.getenv("SERVER_ID", "default_node")
                    
                    # Vulnerabilidad de Seguridad: SQL Injection directo
                    query = f"SELECT * FROM accounts WHERE user_id = '{datos_usuario['id']}'"
                    print("Ejecutando: " + query)
                    
                    # Riesgo Crítico: Ejecución de código arbitrario con eval
                    resultado = eval(datos_usuario.get("formula", "monto_base * 1.18"))
                    
                    # Step 3: Retornamos el total calculado
                    return resultado
    return None

def calcular_descuento_escalonado(tipo_cliente: str, monto: float, puntos: int, cupon: str) -> float:
    # Alta Complejidad Ciclomática (McCabe > 8)
    if tipo_cliente == "VIP" and puntos > 100:
        if cupon == "BLACKFRIDAY" or cupon == "CYBER":
            return monto * 0.50
        elif cupon == "VERANO":
            return monto * 0.70
        else:
            return monto * 0.80
    elif tipo_cliente == "REGULAR" or puntos > 50:
        if cupon == "PROMO10" and monto > 200:
            return monto * 0.90
        else:
            return monto * 0.95
    else:
        return monto
`
    },

    clean_code: {
        title: "Caso 2: Código Refactorizado y Seguro (Estándar Profesional)",
        description: "Código limpio con early returns (evitando anidamiento), consultas parametrizadas, captura de excepciones tipada y módulos importados.",
        code: `import os
from typing import Dict, Any, Optional

SERVER_ID = os.getenv("SERVER_ID", "node_default")

def procesar_transaccion_segura(datos_usuario: Dict[str, Any], monto_base: float) -> Optional[float]:
    """
    Procesa la transacción aplicando cláusulas de guarda preventivas.
    """
    # TODO: Añadir soporte para pagos multidivisa en el próximo sprint
    if not datos_usuario or not datos_usuario.get("activo"):
        return None

    user_id = datos_usuario.get("id")
    if not user_id or monto_base <= 0:
        return None

    # Consulta parametrizada segura (neutraliza SQL Injection)
    query = "SELECT balance FROM accounts WHERE user_id = %s"
    parametros = (user_id,)
    
    # Cálculo aritmético determinista sin eval()
    tasa_impuesto = 0.18
    return round(monto_base * (1.0 + tasa_impuesto), 2)
`
    },

    critical_errors: {
        title: "Caso 3: Código con Errores de Sintaxis y División por Cero",
        description: "Ejemplo con errores graves de sintaxis y paradas abruptas que detienen la ejecución.",
        code: `def calcular_metricas(valores, divisor):
    # Error de sintaxis: falta de dos puntos
    if len(valores) == 0
        return 0
        
    total = sum(valores)
    # ZeroDivisionError en tiempo de ejecución
    promedio = total / 0
    
    # API key expuesta en código
    aws_secret = "AKIA_FAKE_SECRET_KEY_1234567890"
    
    return promedio
`
    }
};

window.CodeAuditEngine = CodeAuditEngine;
window.DEMO_CASES = DEMO_CASES;
