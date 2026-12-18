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

O IPA de teste usa o executável do próprio Órbita. O workflow **Orbita iOS native** gera o destino iPhoneOS em Xcode, compila `assets/orbita.icon` com o catálogo de recursos e publica `apple-native` sem o código JavaScript. Um segundo destino para o simulador testa a abertura e a reabertura. O empacotamento do IPA acontece no Windows.

Use o GitHub CLI, Python 3.11 ou posterior e as dependências do projeto. Escolha uma execução do workflow que tenha concluído os dois destinos com sucesso, com o mesmo arquivo de versões e a mesma configuração nativa. Exemplo para 1.0.1 (2) em PowerShell.

```powershell
gh run download 50218518653 -n apple-native -D .cache/apple
python scripts/build-local.py --revision 160055d1a447f14183226544bb02e4e436eb057f
```

Para repetir o build com o mesmo arquivo nativo, use `npm run ipa:local`. Para conferir somente o destino, use `python scripts/build-local.py --check-base`. Rode o workflow novamente após mudar os arquivos nativos ou se o artefato tiver expirado. Para atualizar a arte, edite `assets/orbita.icon/Assets/symbol.svg`, rode `npm run brand` e inclua as variantes geradas antes da compilação nativa.

O empacotador confere a identidade, a plataforma do executável arm64, o ícone, o catálogo, a tela de abertura e os hashes de entrada. Executa o TypeScript, os testes, o Metro e o Hermes locais. Verifica o manifesto, as permissões de execução e o conteúdo de cada arquivo após fechar o ZIP.

A saída fica em `.output/Orbita-1.0.1-mock-unsigned.ipa`. O JSON ao lado contém a versão nativa, o hash do IPA e o hash de `main.jsbundle`. O mock é local e as atualizações remotas ficam desligadas. O IPA é entregue sem assinatura para instalar via Sideloadly.

## Verificação da abertura

O workflow de iOS salva a primeira abertura e a reabertura com a aparência escura. Verifica que o processo continua aberto e que o mapa e o painel têm conteúdo. Confira também as imagens do artefato `simulator`. Para comparar o IPA com o app que produziu essas imagens, baixe o runtime da mesma execução.

```powershell
gh run download 50218518653 -n simulator-runtime -D .cache/sim-build
python -B tests/verify_simulator.py
```

A verificação compara os arquivos de mídia e o código Hermes, valida os caminhos dos frameworks e confere o recibo do IPA. A comparação do formato Hermes 98 desconsidera apenas o caminho do arquivo de depuração específico de cada máquina, os tamanhos correspondentes e a soma de verificação que é recalculada para cada arquivo. Se mudar o formato, o teste falha. A assinatura e a abertura em iPhone físico exigem um teste separado.

Na versão 1.0.1 (2), o [teste do pacote do Windows](https://github.com/ompo-dev/Orbita/actions/runs/50283118784) usou o simulador de iPhone 17 Pro da [compilação nativa](https://github.com/ompo-dev/Orbita/actions/runs/50218518653). O teste instalou uma cópia do app do simulador com o bytecode Hermes e o manifesto extraídos do IPA, conferiu os 55 recursos por SHA-256 e verificou a presença de `orbita.v1` após cada execução.

O workflow manual `iOS replay` recebe o ID da execução nativa e o SHA-256 do bytecode. Ele precisa do artefato `simulator-runtime` e de uma referência temporária `verify/hermes-<sha256>` com três arquivos em `.verify/`. Os arquivos são `main.jsbundle`, `app.manifest` e `assets.sha256` (formato shasum com caminhos relativos à raiz do app). Essa referência é pública durante o teste. Use somente conteúdo de demonstração revisado para publicação. A referência do teste acima foi removida após a validação. A comparação local em Python dispensa essa publicação.

## Estrutura

| Pasta | Responsabilidade |
| --- | --- |
| `src/app` | Rotas do Expo Router, hidratação e abertura |
| `src/components` | Átomos, moléculas, organismos, templates, telas, mapa e modais nativos |
| `src/core` e `src/constants` | Fontes, logs locais, cores, espaçamento e dimensões |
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
