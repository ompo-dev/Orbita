# Órbita

Demonstração para iPhone com círculos, lugares, missões e trajetos na região de Porto Alegre. A versão 1.1.0 (3) abre em Família. O mapa de ruas e as imagens de satélite vêm do Apple Maps. As pessoas, atividades e mensagens são fictícias e ficam no aparelho.

## Experimentar no iPhone

1. Arraste o mapa. Quando alguém sair da área visível, toque na miniatura com seta para trazer essa pessoa ao centro e abrir seu perfil. A alça do painel aceita toque e arraste para três alturas.
2. No perfil de outro participante, deslize a fileira de oito reações. Toque em **Te amo!** para ver os corações e confira a conversa. Com a vibração do círculo ativada, o iPhone solicita confirmação tátil após a gravação. Com Reduzir Movimento, aparece um único emoji.
3. Abra o último percurso. Amplie com os dedos e reproduza a viagem para acompanhar a seta no trajeto tracejado. Na tela Família, a linha contínua indica o caminho para a missão.
4. Afaste bastante a câmera em Ruas ou Satélite e solte os dedos para abrir o globo em 3D. Também há um atalho de globo abaixo de DEMO em telas com altura suficiente. Arraste para girar a Terra. Dê dois toques para voltar ao mapa ou toque em Centralizar para encontrar o círculo.
5. Em Camadas, experimente Ruas, Satélite ou Área offline e alterne entre Dia, Noite e a aparência do sistema. Em Pessoas, Pets, Itens, Locais e Agenda, acompanhe os dados do círculo. Use o código local `PRAIA7` para experimentar um grupo temporário.
6. Abra Direção e reproduza um percurso. Em Proteção, escolha um contato fictício para testar a contagem regressiva. Em Assinatura, altere o plano de demonstração.
7. Em Ajustes, Restaurar demonstração apaga apenas as alterações locais do mock e recupera os exemplos.

## Limites da demonstração

- As posições e as atividades são fictícias. O app não solicita GPS, não sincroniza contas e não rastreia dispositivos. Os botões de ligação e os alertas mostram simulações locais.
- SOS e acidente são testes de interface. Não há monitoramento de segurança, chamada de emergência, detecção por sensores ou envio externo.
- Ruas e Satélite usam o MapKit e precisam de conexão para carregar áreas novas. O globo usa uma malha local com contornos simplificados dos continentes. A opção Área offline e a prévia web usam um mapa regional incluído no app, com quatro recortes detalhados.
- Os seis trajetos seguem coordenadas de vias calculadas previamente pelo OSRM. A linha pode divergir das imagens do Apple Maps por diferenças entre as bases. A reprodução em ambos os sentidos é ilustrativa e não serve como orientação para dirigir.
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

O IPA de teste usa o executável do próprio Órbita. O workflow **Orbita iOS native** gera o destino iPhoneOS em Xcode, compila `assets/orbita.icon` com o catálogo de recursos e publica `apple-native` sem o código JavaScript. Um segundo destino para o simulador testa a abertura e a reabertura. O empacotamento do IPA acontece no Windows.

Use o GitHub CLI, Python 3.11 ou posterior e as dependências do projeto. Escolha uma execução do workflow que tenha concluído os dois destinos com sucesso, com o mesmo arquivo de versões e a mesma configuração nativa. Os comandos abaixo selecionam a última execução bem-sucedida. Confira se ela tem os dois destinos e se corresponde ao código no PC.

```powershell
$run = gh run list -w ios-native.yml -s success -L 1 --json databaseId,headSha | ConvertFrom-Json
gh run download $run.databaseId -n apple-native -D .cache/apple-110
python -B scripts/build-local.py --check-base --revision $run.headSha
python -B scripts/build-local.py --revision $run.headSha
```

Para repetir o build com o mesmo arquivo nativo, use `npm run ipa:local`. Para conferir somente o destino, use `python scripts/build-local.py --check-base`. Rode o workflow novamente após mudar os arquivos nativos ou se o artefato tiver expirado. Para atualizar a arte, edite `assets/orbita.icon/Assets/symbol.svg`, rode `npm run brand` e inclua as variantes geradas antes da compilação nativa.

O empacotador verifica os fontes Swift e o módulo OrbitaMap no binário. Confere a identidade, a plataforma do executável arm64, o ícone, o catálogo, a tela de abertura e os hashes de entrada. Executa o TypeScript, os testes, o Metro e o Hermes locais. Verifica o manifesto, as permissões de execução e o conteúdo de cada arquivo após fechar o ZIP.

A saída fica em `.output/Orbita-1.1.0-mock-unsigned.ipa`. O JSON ao lado contém a versão nativa, o hash do IPA e o hash de `main.jsbundle`. O mock é local e as atualizações remotas ficam desligadas. O IPA é entregue sem assinatura para instalar via Sideloadly.

## Verificação da abertura

O workflow de iOS salva a primeira abertura e a reabertura com a aparência escura. Verifica que o processo continua aberto e que o mapa e o painel têm conteúdo. Confira também o perfil, a viagem e o globo no artefato `simulator`. Para comparar o IPA com o app que produziu essas imagens, baixe o runtime da mesma execução.

```powershell
gh run download $run.databaseId -n simulator-runtime -D .cache/sim-build-110
gh run download $run.databaseId -n simulator -D .cache/sim-110
python -B tests/verify_simulator.py
```

A verificação compara os arquivos de mídia e o código Hermes, valida os caminhos dos frameworks e confere o recibo do IPA. A comparação do formato Hermes 98 desconsidera apenas o caminho do arquivo de depuração específico de cada máquina, os tamanhos correspondentes e a soma de verificação que é recalculada para cada arquivo. Se mudar o formato, o teste falha. A assinatura e a abertura em iPhone físico exigem um teste separado.

Na versão 1.0.1 (2), o [teste do pacote do Windows](https://github.com/ompo-dev/Orbita/actions/runs/50283118784) usou o simulador de iPhone 17 Pro da [compilação nativa](https://github.com/ompo-dev/Orbita/actions/runs/50218518653). O teste instalou uma cópia do app do simulador com o bytecode Hermes e o manifesto extraídos do IPA, conferiu os 55 recursos por SHA-256 e verificou a presença de `orbita.v1` após cada execução.

O workflow manual `iOS replay` recebe o ID da execução nativa e o SHA-256 do bytecode. Ele precisa do artefato `simulator-runtime` e de uma referência temporária `verify/hermes-<sha256>` com três arquivos em `.verify/`. Os arquivos são `main.jsbundle`, `app.manifest` e `assets.sha256` (formato shasum com caminhos relativos à raiz do app). Essa referência é pública durante o teste. Use somente conteúdo de demonstração revisado para publicação. A referência do teste acima foi removida após a validação. A comparação local em Python dispensa essa publicação.

## Teste isolado do mapa

O workflow `MapKit Swift checks` compila as views de produção em um app de teste com os dados de `tests/scenes.mjs`. O teste troca apenas a ponte do Expo por um coletor de eventos. Ele confere a área de toque e o identificador do avatar que saiu da tela, o traçado em duas escalas, a projeção do centro do globo e a volta à região. A integração com o Expo é verificada separadamente pelo workflow do app completo.

## Estrutura

| Pasta | Responsabilidade |
| --- | --- |
| `src/app` | Rotas do Expo Router, hidratação e abertura |
| `src/components` | Átomos, moléculas, organismos, templates, telas, mapa e modais nativos |
| `src/core` e `src/constants` | Fontes, logs locais, cores, espaçamento e dimensões |
| `src/domains` | Regras de círculo, histórico, mensagens, privacidade e projeção geográfica |
| `src/data` | SQLite no iOS, armazenamento do navegador na web e rotas locais |
| `src/store` | Estado do Zustand e persistência antes de publicar alterações |
| `modules/orbita-map` | Módulo Expo local, câmera MapKit, controles UIKit e globo SceneKit |
| `scripts` | Geração dos mapas, identidade visual, testes web e IPA local |

Use `npm run earth` para recriar as classes de terreno do globo a partir dos polígonos do Natural Earth. Para atualizar os recortes, use `npm run atlas` com conexão e cURL. O processo lê a área fixa de demonstração, guarda as respostas em `.cache` e desenha as duas paletas. Não envie coordenadas privadas para os serviços de demonstração.

## Créditos

- Cartografia de ruas e imagens de satélite pelo Apple Maps. Globo com dados de domínio público do [Natural Earth](https://www.naturalearthdata.com/).
- [OpenFreeMap](https://openfreemap.org/) e [OpenMapTiles](https://openmaptiles.org/). Dados © [colaboradores do OpenStreetMap](https://www.openstreetmap.org/copyright), [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Percursos calculados com [OSRM](https://project-osrm.org/). [Corrigir o mapa](https://www.openstreetmap.org/fixthemap).
- Fotos de perfis de demonstração do [Random User Generator](https://randomuser.me/photos/), identificadores women/44, women/68, men/32 e men/75. Os nomes, trajetos e eventos de demonstração não descrevem as pessoas das fotos.
- Poppins por Indian Type Foundry, distribuída pelo pacote Expo Google Fonts. Ícones SF Symbols no iOS e Lucide na web.
- [Componentes, versões e origem do código](docs/REUSE.md). A licença do código não substitui as licenças de dados, mapas, retratos ou dependências.
