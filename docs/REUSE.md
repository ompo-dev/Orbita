# Origem dos componentes

O projeto usa o Expo SDK 57, o React Native 0.86.3 e a separação de responsabilidades dos apps [GymNotes](https://github.com/ompo-dev/Gym/tree/dc0191f), [Openfy](https://github.com/ompo-dev/openfy/tree/3b23f61) e [TNDev](https://github.com/ompo-dev/TNDev/tree/2434c70). A base nativa do empacotador local vem do TNDev em `762ffb8`.

As somas abaixo identificam as fontes antes da formatação.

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

## Adaptações

- O catálogo de ícones segue a separação entre SF Symbols e Lucide do GymNotes. Os símbolos de exercícios foram substituídos por símbolos de localização, percursos e contatos.
- O vidro usa a implementação nativa do GymNotes com uma alternativa em BlurView. As abas do iOS usam NativeTabs. A prévia do navegador tem navegação própria.
- O rodapé usa a mesma interpolação de transparência do Openfy. O painel sobre o mapa tem três alturas, controle da área visível e ações que dependem do participante.
- Os formulários compartilham uma apresentação modal com navegação interna. O armazenamento usa uma chave de demonstração isolada no SQLite. Cada alteração é validada antes da gravação.
- A base nativa é conferida por hash. O pacote recebe nome, identificador, esquema de URL, ícone, configuração Expo, manifesto, bytecode e mapas do Órbita. O arquivo base original permanece intacto e não faz parte deste repositório.
- A inspeção visual web cobre 320 × 568, 393 × 852 e 430 × 932. Para a validação no iPhone ainda é preciso verificar a abertura após assinatura, o comportamento do teclado, a persistência em SQLite, os gestos, a barra nativa e o material Liquid Glass.
