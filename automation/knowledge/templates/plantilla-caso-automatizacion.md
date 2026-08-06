# Plantilla — Caso a automatizar (Flujo Playwright Issue Tracker v1.1)

Completar antes de iniciar el flujo (**1 — Preparación del caso de prueba**). Copiar este contenido completado en el chat con el agente.

---

## Caso seleccionado
ID: (formato `CP-###`)
Título:
Aplicación: Issue Tracker (frontend)
Funcionalidad:
Módulo: (ID del catálogo — uno de: auth | projects | issues | labels | activity | comments | search | dashboard | board | shell)
Catálogo: `docs/catalogo-modulos-funcionales.md`
Prioridad:

## Objetivo
Describir el comportamiento que debe comprobarse.

## Precondiciones
- Usuario y permisos / rol:
- Estado del ambiente (frontend + backend levantados):
- Datos que deben existir:
- Ubicación inicial (ruta / pantalla):
- Estado especial requerido:

## Datos de prueba
- Nombre:
- Descripción:
- Valores:
- Opciones:

## Estrategia de datos
- Estado inicial esperado después del restore:
- Datos que ya existen:
- Datos que crea el test:
- Restricciones de unicidad dentro de una ejecución:
- Política fija: QA/el ambiente realiza un **restore obligatorio de BD antes de cada ejecución** (incluidas las tres consecutivas), ejecutando **siempre ambos seeds** en orden `prisma:seed` → `prisma:seed:manual`. No es una decisión por caso. El agente no pregunta ni comenta sobre seeds/restore; si falta un valor funcional (nombre de proyecto, título de issue, texto de búsqueda, etc.), lo pregunta directamente.

## Pasos manuales
1.
2.
3.

## Resultado esperado
Describir el resultado observable que demuestra que el caso pasó.

## Pistas técnicas / UI (opcional pero recomendado)
Incluir cuando el caso ya traiga trazabilidad de producto. Sirve para que el agente planifique la exploración (Etapa 4) sin recorrer la UI a ciegas.

- Archivos de producto a consultar (solo los citados; rutas concretas):
- Endpoints / operaciones relacionados:
- Reglas de negocio / validaciones / permisos / estados detectados:
- Brechas de evidencia (lo que aún no se verificó en instancia):

Regla: el agente puede leer **únicamente** los archivos listados aquí. No implica análisis global del repositorio ni reemplaza la exploración observada.

## Restricciones particulares
Indicar solamente excepciones específicas del caso (otro usuario/rol, login explícito, etc.).
