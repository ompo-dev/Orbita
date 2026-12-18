# Órbita

Aplicativo de demonstração para iPhone com círculos, lugares, missões e reprodução de percursos na região de Porto Alegre. Abre direto no círculo Família. O mapa, os trajetos, as fotos de exemplo e as fontes acompanham o aplicativo.

## Experimentar

1. Toque em uma foto para abrir o perfil, enviar uma mensagem local ou consultar o histórico. A alça do painel aceita toque e arraste.
2. Use dois dedos ou dois toques para ampliar o mapa. Em Camadas, alterne entre Dia, Noite e a aparência do sistema. A bandeira mostra a missão e a linha rosa indica o trajeto.
3. Selecione Pessoas, Pets, Itens, Locais ou Agenda. Experimente o código local `PRAIA7` para entrar em um círculo temporário.
4. Abra Direção e reproduza um percurso. Em Proteção, escolha um contato fictício para testar a contagem regressiva. Em Assinatura, altere o plano de demonstração.
5. Em Ajustes, use Restaurar demonstração para voltar ao estado inicial. Essa ação apaga as alterações locais do mock.

## Limites da demonstração

- As posições e as atividades são fictícias. O app não solicita GPS, não sincroniza contas e não rastreia dispositivos. Os botões de ligação e os alertas mostram simulações locais.
- SOS e acidente são testes de interface. Não há monitoramento de segurança, chamada de emergência, detecção por sensores ou envio externo.
- O mapa tem cobertura regional e quatro recortes detalhados. Os seis trajetos de referência podem ser reproduzidos em ambos os sentidos. A reprodução não serve como orientação para dirigir.
- Os planos de demonstração alteram o período do histórico e os limites para cadastrar locais. Não existem cobrança ou assinatura na App Store.

## Desenvolvimento

Use Node.js 24 e npm. A instalação respeita o arquivo de versões e as configurações do projeto.

```sh
npm ci
npm run typecheck
npm test
npm run web
```

A validação web automatizada usa um perfil descartável do Edge e um servidor em loopback. Para usar outro navegador Chromium instalado, ajuste a variável `BROWSER_CHANNEL`.

```sh
npx expo export --platform web --output-dir dist/web
node scripts/smoke.mjs
```

## IPA local no Windows

O empacotador precisa de Python 3, Node.js, Git e uma cópia do TNDev em `../TNDev` com o commit `762ffb8` e a base sem assinatura `.expo/repack/base-762ffb8.ipa`. São aceitos os argumentos `--tndev` e `--base` para outras pastas. O script exige o SHA-256 original da base e compara as versões nativas, incluindo Hermes, antes de gerar os recursos.

```sh
python scripts/build-local.py
```

A saída fica em `.output/Orbita-1.0.0-mock-unsigned.ipa`. O arquivo JSON ao lado contém os hashes e os resultados da verificação. O empacotador gera o bytecode Hermes, o manifesto e os recursos no PC. Usa o executável e os frameworks previamente compilados do TNDev 0.4.2 (20), com identidade de aplicativo própria e OTA desativado. A base inclui módulos nativos que a demonstração não usa. O IPA requer assinatura antes da instalação.

Para compilar todos os módulos de novo com Xcode no macOS, use `npx expo run:ios --configuration Release`. Ao adicionar bibliotecas nativas ou mudar de SDK será preciso compilar uma nova base.

## Estrutura

| Pasta | Responsabilidade |
| --- | --- |
| `src/app` | Rotas do Expo Router e quatro abas |
| `src/components` | Vidro, ícones, painéis, formulários e mapa |
| `src/domains` | Regras de círculo, histórico, mensagens, privacidade e projeção geográfica |
| `src/data` | SQLite no iOS, armazenamento do navegador na web e rotas locais |
| `src/store` | Estado do Zustand e persistência antes de publicar alterações |
| `scripts` | Geração dos mapas, identidade visual, testes web e IPA local |

Os dados cartográficos já estão incluídos. Para atualizar os recortes, use `npm run atlas` com conexão e cURL. O processo lê a área fixa de demonstração, guarda as respostas em `.cache` e desenha as duas paletas. Não envie coordenadas privadas para os serviços de demonstração.

## Créditos

- [OpenFreeMap](https://openfreemap.org/) e [OpenMapTiles](https://openmaptiles.org/). Dados © [colaboradores do OpenStreetMap](https://www.openstreetmap.org/copyright), [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Percursos calculados com [OSRM](https://project-osrm.org/). [Corrigir o mapa](https://www.openstreetmap.org/fixthemap).
- Fotos de perfis de demonstração do [Random User Generator](https://randomuser.me/photos/), identificadores women/44, women/68, men/32 e men/75. Os nomes, trajetos e eventos de demonstração não descrevem as pessoas das fotos.
- Poppins por Indian Type Foundry, distribuída pelo pacote Expo Google Fonts. Ícones SF Symbols no iOS e Lucide na web.
- [Componentes, versões e origem do código](docs/REUSE.md). A licença do código não substitui as licenças de dados, mapas, retratos ou dependências.
