# DualDev Academy

Plataforma educacional interativa para aprender programação na prática diretamente no navegador, com 5 trilhas (100 exercícios guiados), editor inteligente com auto-tab, Playground Livre com visualização web ao vivo, telemetria local (JSON) e conformidade com a LGPD (Política de Privacidade e gerenciamento de cookies).

## Link público do projeto
https://pontooi.github.io/DualDev/

## Trilhas de Aprendizagem
- **Java:** Fundamentos, métodos, estruturas de repetição, arrays e classes (20 lições).
- **Python:** Sintaxe limpa, condicionais, laços, listas e funções (20 lições).
- **JavaScript:** ES6+, arrays, funções modernas e manipulação de objetos (20 lições).
- **HTML5:** Estruturação semântica, formulários e acessibilidade web (20 lições).
- **CSS3:** Box Model, Flexbox, Grid, cores e responsividade (20 lições).

## Estrutura
- `index.html` — Ponto de entrada com SEO On-Page, Open Graph e Schema.org
- `src/pages/AccessGatePage.tsx` — Portal de entrada e credenciais com classificação etária
- `src/pages/HomePage.tsx` — Tela inicial personalizada por trilha
- `src/pages/AcademiaPage.tsx` — Ambiente de estudo com teoria, editor e verificador automático
- `src/pages/PlaygroundPage.tsx` — Laboratório livre com execução e visualização web ao vivo
- `src/pages/ConquistasPage.tsx` — Sistema de XP, níveis, missões e insígnias
- `src/pages/SobrePage.tsx` — Catálogo de snippets e preferências de privacidade
- `src/components/PrivacyPolicyModal.tsx` — Política de Privacidade adaptada (LGPD)
- `src/components/CookieConsent.tsx` — Banner e customização de cookies (essenciais vs. opcionais)
- `src/components/TelemetryWidget.tsx` — Telemetria local com exportação/importação em JSON
- `src/components/VideoFeedbackSection.tsx` — Vídeo de apresentação (Canva) e formulário de avaliação (Google Forms)
- `guia_dualdev_pdf.txt` — Texto estruturado para geração do guia em PDF
- `melhorias_dualdev.txt` — Estratégia de conteúdo, personas, jornada e SEO

## Tecnologias
React 19, TypeScript, Vite, Tailwind CSS, HTML5, CSS3, LocalStorage API, GitHub Actions & GitHub Pages.

## Repositório
https://github.com/Pontooi/DualDev

## Entrega
Enviar o link deste repositório no relatório:
