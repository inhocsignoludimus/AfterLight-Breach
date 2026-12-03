<p align="center">
  <img src="docs/capa.png" alt="After Light: Breach" width="100%">
</p>

<p align="center">
  <a href="https://inhocsigno.itch.io/afterlight-breach"><img src="https://img.shields.io/badge/Play%20on-itch.io-fa5c5c?style=for-the-badge&logo=itchdotio&logoColor=white" alt="Play on itch.io"></a>
  <a href="https://inhocsignoludimus.github.io/AfterLight-Breach/"><img src="https://img.shields.io/badge/Play%20in-browser-f0b040?style=for-the-badge&logo=html5&logoColor=white" alt="Play in browser"></a>
  <img src="https://img.shields.io/badge/version-0.6.1-0c1014?style=for-the-badge" alt="v0.6.1">
  <img src="https://img.shields.io/badge/license-All%20rights%20reserved-555?style=for-the-badge" alt="All rights reserved">
</p>

**Português** · [English](#english)

# After Light: Breach

Tiro tático 6×6 em pixel art, visto de cima, que roda direto no navegador. CT contra TR, com bots nos dois times, quatro dificuldades e multiplayer P2P por código de sala. É um spin-off de **After Light**, feito no mesmo motor.

**Jogar agora:** [itch.io](https://inhocsigno.itch.io/afterlight-breach) · [navegador (GitHub Pages)](https://inhocsignoludimus.github.io/AfterLight-Breach/)

Funciona no PC (mouse e teclado) e no celular (controles de toque, em paisagem). Idiomas: português e inglês. Sem instalação, sem engine, sem login.

## Recursos

- **Partidas 6×6** com bots nos dois times e 4 dificuldades: fácil, normal, difícil e expert.
- **Modos clássicos:** plantar a bomba, resgatar reféns, proteger o VIP e eliminação (nos mapas "fun").
- **Fortaleza:** captura de bandeira com 9 classes (Batedor, Soldado, Incendiário, Demolidor, Pesado, Engenheiro, Médico, Atirador e Espião) no mapa `ctf_ravina`.
- **10 mapas** com layout e nomes originais, decorados com carros, móveis e árvores: `de_ashfall`, `de_saltmarsh`, `cs_mercy`, `as_highcrest`, `cs_rio` (favela no morro, com rádios tocando um funk original), `fy_piscina`, `fy_geleira`, `awp_ponte`, `scout_patio` e `ctf_ravina`.
- **Bots com personalidade:** atiradores de luneta campeiam; quem usa fuzil, SMG ou escopeta parte para cima.
- **Multiplayer P2P:** um jogador cria a sala no navegador, os amigos entram com um código de 5 letras. Até 12 pessoas; os bots completam as vagas.
- **Progressão só visual:** XP, níveis e caixas com acabamentos de arma e roupas. Nada dá vantagem.
- **JavaScript puro, Canvas 2D e som sintetizado em WebAudio.** Sem arquivos de áudio.

## Prints

| | | |
|---|---|---|
| ![Menu](docs/screenshots/01_menu_pt.png) | ![Fortaleza: classes](docs/screenshots/03_fortaleza_classes.png) | ![de_ashfall](docs/screenshots/05_de_ashfall_bomba.png) |
| Menu | Fortaleza: escolha de classe | `de_ashfall`: bomba |
| ![cs_rio](docs/screenshots/06_cs_rio_refens.png) | ![as_highcrest](docs/screenshots/08_as_highcrest_vip.png) | ![Lobby multiplayer](docs/screenshots/04_multiplayer_lobby.png) |
| `cs_rio`: reféns | `as_highcrest`: VIP | Lobby multiplayer |

Mais prints em [`docs/screenshots/`](docs/screenshots/).

## Controles

### PC

| Tecla / botão | Ação |
|---|---|
| `W` `A` `S` `D` | Mover |
| `Shift` | Andar em silêncio |
| Mouse | Mirar |
| Botão esquerdo | Atirar |
| Botão direito | Luneta (e manter a minigun girando) |
| Roda do mouse | Trocar de arma |
| `R` | Recarregar |
| `E` | Usar: plantar, desarmar, pegar reféns e armas; na Fortaleza, sentinela e disfarce |
| `B` | Loja |
| `G` | Largar arma |
| `1` a `5` | Armas (primária, secundária, faca, granada, bomba) |
| `Q` | Última arma |
| `Tab` | Placar |
| `M` | Trocar de classe (Fortaleza) |
| `Esc` | Pausa |

Todas as teclas podem ser mudadas em **Opções**.

### Celular

Analógico esquerdo para mover (empurrar pouco anda em silêncio), analógico direito para mirar (empurrar até o fim atira) e botões na tela: recarregar, trocar arma, granada, usar, loja, largar, placar e pausa.

## Multiplayer

1. Em **Multiplayer**, um jogador escolhe **Criar sala** e passa o código de 5 letras.
2. Os amigos escolhem **Entrar numa sala** e digitam o código.
3. O anfitrião inicia a partida. As vagas vazias viram bots.

A partida inteira (regras, bots, acertos) roda no navegador do anfitrião. A conexão é direta entre os navegadores (WebRTC, via PeerJS). Para os jogadores se encontrarem, o PeerJS usa o servidor público de sinalização do projeto e servidores STUN públicos (Google e Twilio). Não há servidor próprio nem dedicado.

## Rodar localmente

Abrir o `index.html` direto (`file://`) **não funciona**. Use qualquer servidor estático:

```bash
git clone https://github.com/inhocsignoludimus/AfterLight-Breach.git
cd AfterLight-Breach
python3 -m http.server
# abra http://localhost:8000
```

## Estrutura de arquivos

```
index.html              página, estilos e carregamento dos scripts
assets/fonts/           fonte Pixelify Sans (woff2)
assets/logo-seal.png    selo do estúdio (tela de abertura)
docs/                   capa e prints usados neste README
js/engine.js            desenho de personagens e armas (extraído do After Light)
js/sfx.js               som sintetizado em WebAudio, com posição e abafamento
js/map.js               mapas: salas e ruas escavadas em blocos de 16 px
js/props.js             props: móveis, carros, árvores e objetos de rua
js/deco.js              decoração dos mapas por tema
js/logic.js             regras: armas, dinheiro, rodadas, dano, granadas, bomba, reféns, VIP
js/cosmetics.js         XP, níveis, caixas e acabamentos (só visuais)
js/bots.js              bots: planos por modo, caminhos A* e combate
js/view.js              desenho, HUD, entrada (teclado, mouse e toque) e loop principal
js/menu.js              abertura, menu, seleção de mapa, opções, arsenal e caixas
js/fortress.js          modo Fortaleza: captura de bandeira, 9 classes, ctf_ravina
js/net.js               multiplayer P2P (PeerJS / WebRTC)
js/lib/peerjs.min.js    PeerJS 1.5.4
js/lib/PEERJS-LICENSE.txt  licença MIT do PeerJS
```

## Créditos

- **Feito por Rodrigo Torquato Mazzoli — In Hoc Signo Ludimus.**
- [PeerJS](https://peerjs.com) 1.5.4, licença MIT: [`js/lib/PEERJS-LICENSE.txt`](js/lib/PEERJS-LICENSE.txt).
- Fonte [Pixelify Sans](https://fonts.google.com/specimen/Pixelify+Sans), licença SIL Open Font License 1.1.
- Arte, código e som são originais do estúdio (o som, incluindo o funk do `cs_rio`, é sintetizado pelo próprio jogo). Os mapas têm layout e nomes originais.

## Licença

**Todos os direitos reservados** © 2026 Rodrigo Torquato Mazzoli — In Hoc Signo Ludimus.

O código e os recursos deste repositório estão disponíveis para consulta e para jogar online, mas **não** podem ser copiados, modificados ou redistribuídos sem autorização por escrito. Todos os jogos do estúdio In Hoc Signo Ludimus são de propriedade exclusiva de Rodrigo Torquato Mazzoli, sem licença de código aberto. O PeerJS e a fonte Pixelify Sans mantêm as licenças próprias citadas acima.

---

<a id="english"></a>

[Português](#after-light-breach) · **English**

# After Light: Breach

A top-down 6v6 tactical shooter in pixel art that runs right in the browser. CT versus TR, with bots on both teams, four difficulty levels and peer-to-peer multiplayer with a room code. It's a spin-off of **After Light**, built on the same engine.

**Play now:** [itch.io](https://inhocsigno.itch.io/afterlight-breach) · [in the browser (GitHub Pages)](https://inhocsignoludimus.github.io/AfterLight-Breach/)

Works on PC (mouse and keyboard) and on phones (touch controls, landscape). Languages: Portuguese and English. No install, no engine, no login.

## Features

- **6v6 matches** with bots on both teams and 4 difficulty levels: easy, normal, hard and expert.
- **Classic modes:** plant the bomb, rescue hostages, protect the VIP, and elimination (on the "fun" maps).
- **Fortress:** capture the flag with 9 classes (Scout, Soldier, Pyro, Demoman, Heavy, Engineer, Medic, Sniper and Spy) on the `ctf_ravina` map.
- **10 maps** with original layouts and names, dressed with cars, furniture and trees: `de_ashfall`, `de_saltmarsh`, `cs_mercy`, `as_highcrest`, `cs_rio` (a hillside favela with radios playing an original funk track), `fy_piscina`, `fy_geleira`, `awp_ponte`, `scout_patio` and `ctf_ravina`.
- **Bots with personalities:** sniper-rifle users camp; rifle, SMG and shotgun users push.
- **P2P multiplayer:** one player creates a room in the browser, friends join with a 5-letter code. Up to 12 people; bots fill the empty slots.
- **Visual-only progression:** XP, levels and crates with weapon finishes and outfits. Nothing gives an advantage.
- **Plain JavaScript, Canvas 2D and synthesized WebAudio sound.** No audio files.

## Screenshots

| | | |
|---|---|---|
| ![Menu](docs/screenshots/01_menu_en.png) | ![Fortress: classes](docs/screenshots/03_fortaleza_classes.png) | ![de_ashfall](docs/screenshots/05_de_ashfall_bomba.png) |
| Menu | Fortress: class select | `de_ashfall`: bomb |
| ![cs_rio](docs/screenshots/06_cs_rio_refens.png) | ![as_highcrest](docs/screenshots/08_as_highcrest_vip.png) | ![Multiplayer lobby](docs/screenshots/04_multiplayer_lobby.png) |
| `cs_rio`: hostages | `as_highcrest`: VIP | Multiplayer lobby |

More in [`docs/screenshots/`](docs/screenshots/).

## Controls

### PC

| Key / button | Action |
|---|---|
| `W` `A` `S` `D` | Move |
| `Shift` | Walk quietly |
| Mouse | Aim |
| Left button | Fire |
| Right button | Scope (and keep the minigun spinning) |
| Mouse wheel | Switch weapon |
| `R` | Reload |
| `E` | Use: plant, defuse, pick up hostages and weapons; in Fortress, sentry and disguise |
| `B` | Buy menu |
| `G` | Drop weapon |
| `1` to `5` | Weapons (primary, secondary, knife, grenade, bomb) |
| `Q` | Last weapon |
| `Tab` | Scoreboard |
| `M` | Change class (Fortress) |
| `Esc` | Pause |

Every key can be rebound in **Options**.

### Mobile

Left stick to move (a small push walks quietly), right stick to aim (push all the way to fire), plus on-screen buttons: reload, swap weapon, grenade, use, buy, drop, scoreboard and pause.

## Multiplayer

1. In **Multiplayer**, one player picks **Create room** and shares the 5-letter code.
2. Friends pick **Join a room** and type the code.
3. The host starts the match. Empty slots become bots.

The whole match (rules, bots, hits) runs in the host's browser. Players connect directly browser to browser (WebRTC, through PeerJS). To let players find each other, PeerJS uses the project's public signaling server and public STUN servers (Google and Twilio). There is no dedicated or self-hosted server.

## Running locally

Opening `index.html` directly (`file://`) **does not work**. Use any static server:

```bash
git clone https://github.com/inhocsignoludimus/AfterLight-Breach.git
cd AfterLight-Breach
python3 -m http.server
# open http://localhost:8000
```

## File structure

```
index.html              page, styles and script loading
assets/fonts/           Pixelify Sans font (woff2)
assets/logo-seal.png    studio seal (splash screen)
docs/                   cover and screenshots used in this README
js/engine.js            character and weapon drawing (extracted from After Light)
js/sfx.js               synthesized WebAudio sound, positional and muffled
js/map.js               maps: rooms and streets carved out of 16 px blocks
js/props.js             props: furniture, cars, trees and street clutter
js/deco.js              map dressing by theme
js/logic.js             rules: weapons, money, rounds, damage, grenades, bomb, hostages, VIP
js/cosmetics.js         XP, levels, crates and finishes (visual only)
js/bots.js              bots: per-mode plans, A* pathing and combat
js/view.js              drawing, HUD, input (keyboard, mouse and touch) and main loop
js/menu.js              splash, menu, map select, options, arsenal and crates
js/fortress.js          Fortress mode: capture the flag, 9 classes, ctf_ravina
js/net.js               P2P multiplayer (PeerJS / WebRTC)
js/lib/peerjs.min.js    PeerJS 1.5.4
js/lib/PEERJS-LICENSE.txt  PeerJS MIT license
```

## Credits

- **Made by Rodrigo Torquato Mazzoli — In Hoc Signo Ludimus.**
- [PeerJS](https://peerjs.com) 1.5.4, MIT license: [`js/lib/PEERJS-LICENSE.txt`](js/lib/PEERJS-LICENSE.txt).
- [Pixelify Sans](https://fonts.google.com/specimen/Pixelify+Sans) font, SIL Open Font License 1.1.
- Art, code and sound are original to the studio (sound, including the `cs_rio` funk beat, is synthesized by the game at runtime). Map layouts and names are original.

## License

**All rights reserved** © 2026 Rodrigo Torquato Mazzoli — In Hoc Signo Ludimus.

The code and assets in this repository are available to read and to play online, but may **not** be copied, modified or redistributed without written permission. All games by the In Hoc Signo Ludimus studio are the exclusive property of Rodrigo Torquato Mazzoli, with no open-source license. PeerJS and the Pixelify Sans font keep their own licenses, cited above.
