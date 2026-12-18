# Origem dos componentes

O projeto usa o Expo SDK 57, o React Native 0.86.3 e a separação de responsabilidades dos apps [GymNotes](https://github.com/ompo-dev/Gym/tree/dc0191f), [Openfy](https://github.com/ompo-dev/openfy/tree/3b23f61) e [TNDev](https://github.com/ompo-dev/TNDev/tree/2434c70). O Xcode compila um destino próprio do Órbita.

As somas abaixo identificam as fontes antes da adaptação e da formatação.

| Fonte | Destino | SHA-256 da fonte |
| --- | --- | --- |
| `Gym/src/components/atoms/AppText.tsx` | `src/components/atoms/AppText.tsx` | `a6c28acd4a7bc87a3039c71ede273201e7f2157d5d65722ced9b829b8aff0041` |
| `Gym/src/components/atoms/GlassSurface.tsx` | `src/components/atoms/GlassSurface.tsx` | `3a4df7cbf5a63ecce8d7ca16edf8ad5bb32426cc67387fdfd538d6a4d2519dc0` |
| `Gym/src/components/atoms/GlassSurface.ios.tsx` | `src/components/atoms/GlassSurface.ios.tsx` | `80f658cf2f47e9c2abf8e87226c7efc159351be713293245f56257246ac99270` |
| `Gym/src/components/atoms/GlassSurfaceFallback.tsx` | `src/components/atoms/GlassSurfaceFallback.tsx` | `7c593883b54f6e451d15ac5e6881775230536730d9acad7c04ae367d7c1d4640` |
| `TNDev/tsconfig.json` | `tsconfig.json` | `5bace71b128e6475e01cfc6269c78bb8342016d51027a01c353de912456d23f7` |
| `TNDev/metro.config.js` | `metro.config.js` | `b415f119195dce6b9d3ca7627504278f70ce225f0a96969d08d155d89b829837` |
| `Gym/LICENSE` | `LICENSE` | `b73819c20d04c6a048933ff72a703eb616f23f8d7a72e0ca4852d25d2d556316` |
| `openfy/components/common/HorizontalFadeScrollView.tsx`, linhas 14 a 28 | `src/components/edges.ts` | `9cc59f1ff7192fa7cb60693bd46d49861b37b50c36eabe5f7bb75bcddb4b5845` |
| `Gym/assets/gym.icon/icon.json` | `assets/orbita.icon/icon.json` | `00787a0227befb50eeb03bb3267c36ca1627d7ff42b656703d49af190f775af8` |
| `TNDev/scripts/generate-brand.mjs` | `scripts/generate-brand.mjs` | `420b2faf4d4b058db099b2f3fbe54ce83694e08a509e6315e5977d2281410b41` |
| `TNDev/scripts/cdp.mjs` | `scripts/cdp.mjs` | `df5b1b415d3204e3a2780389301526f9bb8c19830c244f1158e24f8c481828fe` |
| `Gym/src/core/fonts.ts` | `src/core/fonts.ts` | `351729c9dec5da9c8ed37fa8e02138bdf0dd56d31ebac8592e42b546c098d176` |
| `TNDev/src/components/organisms/AppUpdateScreen.tsx` | `src/components/organisms/AppUpdateScreen.tsx` | `0278e9c5c37dd6c8dafbe98f02b70b71bd793beb1d324f28dd201509a76c93b8` |
| `TNDev/src/components/native/SheetFrame.tsx` | `src/components/native/SheetFrame.tsx` | `461ea9d118fdfb081ffc62d034bbe15a10ca934bb8bfeed4f034fcae0478b6c3` |
| `TNDev/src/components/native/OpenfySheetFrameBase.tsx` | `src/components/native/OpenfySheetFrameBase.tsx` | `0f2b43c3165f9cd4ef6a48d7f7288897b25ae8e4da4b37255bc326be82b867c3` |
| `TNDev/src/components/common/ProgressiveList.tsx` | `src/components/common/ProgressiveList.tsx` | `5a1c0def1c097024c92363f4b809aa61a8b12cb1ad9fb0bc7391aec6bc542ba7` |
| `TNDev/src/components/common/ScreenEdgeFade.tsx` | `src/components/common/ScreenEdgeFade.tsx` | `5a91c21cd4ca6ffa3e257f2ddec4274a674c1639fb1980e1a99037253a208277` |
| `TNDev/src/components/atoms/Logged.tsx` | `src/components/atoms/Logged.tsx` | `8e89817a6a7d9939c4a12f594fe0377adb3eb0491873a43103b6111f6d46c70f` |
| `TNDev/src/core/log.ts` | `src/core/log.ts` | `700a818a4c9fe2a9d335e4c02a9ead3d7f7d4fa1baba350a63e3a33f6a227066` |
| `TNDev/src/components/atoms/AppIcon.ios.tsx` | `src/components/atoms/AppIcon.ios.tsx` | `7e0f8e291ebe6c8346b6067f2712b3b74e1c4704ea1baf027286881f73eb2dda` |
| `TNDev/src/components/atoms/AppIcon.tsx` | `src/components/atoms/AppIcon.tsx` | `598db337d3132a5c4d755d53aa379f022b06d6f9adfc422a0ed0dc4982696242` |

## Adaptações

- O catálogo de ícones segue a separação entre SF Symbols e Lucide do GymNotes. Os símbolos de exercícios foram substituídos por símbolos de localização, percursos e contatos.
- O vidro usa a implementação nativa do GymNotes com uma alternativa em BlurView. As abas do iOS usam NativeTabs. A prévia do navegador tem navegação própria.
- O rodapé usa a mesma interpolação de transparência do Openfy. O painel sobre o mapa tem três alturas, controle da área visível e ações que dependem do participante.
- Os formulários compartilham uma apresentação modal com navegação interna. O armazenamento usa uma chave de demonstração isolada no SQLite. Cada alteração é validada antes da gravação.
- O ícone usa o documento do Icon Composer do GymNotes, o SVG do Órbita e o gerador de variantes do TNDev. O mesmo símbolo aparece no catálogo nativo, na abertura e em Ajustes.
- O layout inicial usa GestureHandlerRootView, SafeAreaProvider, ThemeProvider e a remoção do splash no primeiro layout. A fonte do iPhone é a do sistema. A inicialização trata erros de leitura sem apagar a chave orbita.v1.
- O fluxo de painéis usa SettingsModalHost, SheetFrame, OpenfySheetFrameBase e ScreenEdgeFade. O botão de voltar preserva a pilha de navegação.
- O empacotador mantém os arquivos que o Xcode gerou, incluindo Info.plist, Assets.car e o storyboard. Somente o código Hermes, o manifesto e os arquivos de mídia do Metro são adicionados no Windows.
- A inspeção visual web cobre 320 × 568, 393 × 852 e 430 × 932. Para a validação no iPhone ainda é preciso verificar a abertura após assinatura, o comportamento do teclado, a persistência em SQLite, os gestos, a barra nativa e o material Liquid Glass.

## Mapa do iPhone na versão 1.1.0

- `modules/orbita-map` usa o padrão de módulo Expo local do TNDev, registrado por `expo-module.config.json` e compilado pelo CocoaPods. A implementação é específica do Órbita.
- `src/domains/mapScene.ts` prepara os participantes do círculo atual, locais, trajetos e regras de privacidade. `Atlas.ios.tsx` traduz os eventos para as ações da store. A câmera, os marcadores e as setas da borda são atualizados junto com o MapKit sem passar pelo React a cada quadro.
- `MemberPin.swift` exibe os retratos do pacote Metro. `EarthView.swift` projeta as coordenadas sobre o globo. `LocalAtlas.tsx` preserva a região offline e compensa o zoom na largura da linha SVG.
- `Reactions.tsx` reutiliza o vidro, LoggedPressable e a ação de envio do chat. A resposta háptica respeita a configuração do círculo. O painel usa Gesture Handler e Reanimated. Os efeitos respeitam Reduzir Movimento.
