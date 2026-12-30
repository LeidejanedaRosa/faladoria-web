# Checklist da landing page

Critério de qualidade para construir e revisar as seções da landing. Saiu do `CLAUDE.md` em
2026-12-30 (ver `docs/DECISIONS.md`): só é preciso quando a landing está em trabalho.

> Fontes: [Flow Ninja (2025)](https://www.flow.ninja/blog/landing-page-checklist),
> [Prismic (2026)](https://prismic.io/blog/landing-page-optimization-best-practices),
> [Leadfeeder (2026)](https://www.leadfeeder.com/blog/landing-pages-convert/)

## Estrutura da página

| Seção                | Elementos obrigatórios                                                                        |
| -------------------- | --------------------------------------------------------------------------------------------- |
| Hero                 | Título forte (5 a 8 palavras), subtítulo voltado ao benefício, visual de qualidade, CTA claro |
| Problema             | Dores do público, descrição do problema, conexão emocional                                    |
| Solução              | Apresentação do produto, benefícios principais, diferenciais                                  |
| Prova social         | Depoimentos, avaliações, logos, dados e estatísticas                                          |
| CTA antes do rodapé  | Botão bem visível, texto voltado ao benefício, senso de urgência                              |
| Perguntas frequentes | Perguntas comuns, respostas curtas, formato organizado (acordeão)                             |
| Rodapé               | Contato, copyright, links legais, redes sociais                                               |

## Texto e conteúdo

- Proposta de valor clara no título (no máximo 5 a 8 palavras)
- Benefícios antes de funcionalidades
- Linguagem de ação, com verbos fortes
- Curto e fácil de escanear (títulos H1 a H3, listas)
- Sem enrolação e sem jargão
- O texto do anúncio bate com o da página (message match)
- AIDA: atenção, interesse, desejo, ação

## CTA

- Verbo de ação forte, com o benefício no texto
- Visualmente destacado (cores de alto contraste)
- Acima da dobra
- Vários CTAs são permitidos (mesmo destino)
- Tamanho para o celular (alvo de toque de 48px no mínimo, regra do projeto)
- Opcional: urgência, escassez, garantias, prova social perto do CTA

## UX e usabilidade

- Estilo visual coeso, com hierarquia clara
- Bom uso do espaço em branco
- Pouca navegação (foco no objetivo principal)
- Poucos campos de formulário (rótulo acima do campo, validação em linha)
- Design responsivo
- Erros com mensagens úteis
- Leitura em F ou em Z
- No máximo 3 cores principais na paleta

## Acessibilidade (WCAG 2.2)

- Indicador de foco em todo elemento interativo
- Ordem de tabulação lógica
- Links de pular conteúdo (skip links)
- HTML semântico
- Texto alternativo em toda imagem
- Atributos ARIA onde fazem falta
- Contraste de cor segundo a WCAG
- Fonte mínima legível (16px no celular)
- Suporte ao ajuste de fonte pela pessoa

## SEO técnico

- Carregamento em menos de 3 segundos (ideal: menos de 2)
- Core Web Vitals: LCP < 2,5s, CLS < 0,1, INP < 200ms
- Imagens otimizadas (WebP, lazy loading, atributos `width`/`height`)
- CSS e JS minificados
- URLs claras e descritivas
- `title` com menos de 60 caracteres e palavras-chave
- `meta description` com cerca de 160 caracteres e palavras-chave
- Dados estruturados (JSON-LD) para rich snippets
- Sitemap e `robots.txt` configurados
- Links internos com texto âncora que descreve o destino

## Erros comuns a evitar

- Menu de navegação extenso na landing
- Links externos desnecessários (vazam tráfego)
- Paredes de texto sem respiro visual
- Excesso de informação
- Seções sem transição
- CTA sem benefício claro
- Ignorar a experiência no celular
